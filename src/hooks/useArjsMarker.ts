import { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import {
  ArToolkitContext,
  ArMarkerControls,
  ArSmoothedControls,
  ArToolkitSource,
} from '@ma2yama/ar.js/three.js/build/ar-threex';
import {
  Group,
  Vector3,
  Quaternion,
  Euler,
  type Scene,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import type { Map } from '@/API';

const INCHI_TO_MM = 25.4;

type ArjsMarkerHook = {
  initArjs: (divRef: HTMLDivElement) => void;
  renderArjs: () => void;
  domElement: HTMLVideoElement | HTMLImageElement | undefined | null;
  contentsRoot: Group;
  markerLoaded: boolean;
  markerFound: boolean;
  transform: {
    position: Vector3;
    rotation: Euler;
  };
  scale: number;
};

interface ArjsNftInitData {
  width: number;
  height: number;
  dpi: number;
}

function isArjsNftInitData(data: unknown): data is ArjsNftInitData {
  return (
    typeof data === 'object' &&
    data !== null &&
    'width' in data &&
    'height' in data &&
    'dpi' in data &&
    typeof (data as ArjsNftInitData).width === 'number' &&
    typeof (data as ArjsNftInitData).height === 'number' &&
    typeof (data as ArjsNftInitData).dpi === 'number'
  );
}

function isArjsNftInitEvent(
  event: Event,
): event is CustomEvent<ArjsNftInitData> {
  return (
    event.type === 'arjs-nft-init-data' &&
    isArjsNftInitData((event as CustomEvent<unknown>).detail)
  );
}

export const useArjsMarker = (
  map: Map,
  scene: Scene,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
  getMarkerUrl: (map: Map) => Promise<string>,
  // eslint-disable-next-line @typescript-eslint/max-params -- TODO: refactor
): ArjsMarkerHook => {
  const [markerLoaded, setMarkerLoaded] = useState(false);
  const [markerFound, setMarkerFound] = useState(false);
  const arToolkitSource = useRef<ArToolkitSource | undefined>(undefined);
  const markerControls = useRef<ArMarkerControls | undefined>(undefined);
  const scaleRef = useRef(1);
  const lastUpdate = useRef(performance.now());

  const arToolkitContext = useMemo(
    () =>
      new ArToolkitContext({
        detectionMode: 'mono',
      }),
    [],
  );

  const contentsRoot = useMemo(() => new Group(), []);
  const markerRoot = useMemo(() => new Group(), []);
  const smoothedRoot = useMemo(() => new Group(), []);

  const [transform, setTransform] = useState({
    position: smoothedRoot.position.clone(),
    rotation: smoothedRoot.rotation.clone(),
  });

  const smoothedControls = useMemo(
    () =>
      new ArSmoothedControls(smoothedRoot, {
        lerpPosition: 0.2,
        lerpQuaternion: 0.1,
        lerpScale: 0.1,
      }),
    [smoothedRoot],
  );

  const onResize = useCallback(() => {
    arToolkitSource.current?.onResizeElement();

    arToolkitSource.current?.copyElementSizeTo(renderer.domElement);

    if (arToolkitContext.arController != null) {
      arToolkitSource.current?.copyElementSizeTo(
        arToolkitContext.arController.canvas,
      );
    }
  }, [renderer.domElement, arToolkitContext]);

  const addMarker = useCallback(
    async (map: Map) => {
      const url = await getMarkerUrl(map);

      const descriptorsUrl = url.replace(/\.[^/.]+$/, '');

      markerControls.current = new ArMarkerControls(
        arToolkitContext,
        markerRoot,
        {
          type: 'nft',

          descriptorsUrl,
        },
      );
    },
    [getMarkerUrl, arToolkitContext, markerRoot],
  );

  const initArjs = useCallback(
    (divRef: HTMLDivElement) => {
      arToolkitSource.current = new ArToolkitSource({
        sourceType: 'webcam',
        sourceWidth: window.innerWidth > window.innerHeight ? 640 : 480,
        sourceHeight: window.innerWidth > window.innerHeight ? 480 : 640,

        parent: divRef,
      });

      arToolkitSource.current.init(() => {
        // use a resize to fullscreen mobile devices

        arToolkitSource.current?.domElement?.addEventListener('canplay', () => {
          onResize();
        });
      });

      arToolkitContext.init(() => {
        // copy projection matrix to camera

        camera.projectionMatrix.copy(arToolkitContext.getProjectionMatrix());

        addMarker(map).catch((error: unknown) => {
          console.error(error);
        });
      });

      scene.add(markerRoot);

      scene.add(smoothedRoot);
      smoothedRoot.add(contentsRoot);
    },
    [
      arToolkitContext,
      scene,
      markerRoot,
      smoothedRoot,
      contentsRoot,
      onResize,

      camera.projectionMatrix,
      addMarker,
      map,
    ],
  );

  const renderArjs = useCallback(() => {
    if (
      arToolkitSource.current == null ||
      !arToolkitSource.current.ready ||
      arToolkitSource.current.domElement == null
    ) {
      return;
    }

    arToolkitContext.update(arToolkitSource.current.domElement);

    smoothedControls.update(markerRoot);

    // Maximum update depth exceeded を避けるため 100ms ごとに実施
    const now = performance.now();
    if (now - lastUpdate.current > 100) {
      setMarkerFound((prev) => {
        if (smoothedRoot.visible === prev) {
          return prev;
        } else {
          return smoothedRoot.visible;
        }
      });

      const worldPosition = new Vector3();
      smoothedRoot.getWorldPosition(worldPosition);

      const worldQuaternion = new Quaternion();
      smoothedRoot.getWorldQuaternion(worldQuaternion);

      setTransform({
        position: worldPosition.negate(),
        rotation: new Euler().setFromQuaternion(worldQuaternion.invert()),
      });

      lastUpdate.current = now;
    }
  }, [arToolkitContext, smoothedControls, markerRoot, smoothedRoot]);

  const onArjsNftInitData = useCallback(
    (nft: Event) => {
      if (!isArjsNftInitEvent(nft)) {
        return;
      }

      const msg = nft.detail;

      contentsRoot.position.x = ((msg.width / msg.dpi) * INCHI_TO_MM) / 2.0; // x axis?

      contentsRoot.position.z = -((msg.height / msg.dpi) * INCHI_TO_MM) / 2.0; // z axis?

      const width = map.imageWidth ?? 1;

      const scale = ((msg.width / msg.dpi) * INCHI_TO_MM) / width;
      scaleRef.current = scale;

      contentsRoot.scale.set(scale, scale, scale);
      contentsRoot.rotation.reorder('YXZ');
      contentsRoot.rotation.y = Math.PI;

      setMarkerLoaded(true);
    },
    [
      contentsRoot.position,
      contentsRoot.rotation,
      contentsRoot.scale,

      map.imageWidth,
    ],
  );

  useEffect(() => {
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
    };
  }, [onResize]);

  useEffect(() => {
    window.addEventListener('arjs-nft-init-data', onArjsNftInitData);

    return () => {
      window.removeEventListener('arjs-nft-init-data', onArjsNftInitData);
    };
  }, [onArjsNftInitData]);

  return {
    initArjs,
    renderArjs,

    domElement: arToolkitSource.current?.domElement,
    markerLoaded,
    markerFound,
    contentsRoot,
    transform,
    scale: scaleRef.current,
  };
};
