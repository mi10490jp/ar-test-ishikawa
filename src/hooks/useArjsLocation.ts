import { useRef, useMemo, useCallback, useState } from 'react';
import {
  LocationBased,
  WebcamRenderer,
  DeviceOrientationControls,
} from '@ma2yama/ar.js/three.js/build/ar-threex-location-only';
import {
  type Scene,
  type PerspectiveCamera,
  type WebGLRenderer,
  Group,
} from 'three';
import type { Map } from '@/API';
import type { LocationServiceStatus } from '@/typesWebapp';

export interface LatLon {
  latitude: number;
  longitude: number;
}

export interface Coords {
  longitude: number;
  latitude: number;
  altitude?: number | null;
  accuracy?: number;
  altitudeAccuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

interface ArjsLocationHook {
  initArjs: () => Promise<void>;
  startArjs: () => void;
  renderArjs: () => void;
  contentsRoot: Group;
  gpsStatus: LocationServiceStatus;
  gpsErrorCode: number | undefined;
  position?: { coords: Coords };
  compassAccuracy?: number;
}

export const useArjsLocation = (
  map: Map,
  scene: Scene,
  camera: PerspectiveCamera,
  renderer: WebGLRenderer,
  getGeoidHeight: (
    latitude: number,
    longitude: number,
  ) => Promise<number | null | undefined>,
  // eslint-disable-next-line @typescript-eslint/max-params -- TODO: refactor
): ArjsLocationHook => {
  const geoidHeight = useRef<number>(undefined);
  const [position, setPosition] = useState<{ coords: Coords }>();
  const [gpsStatus, setGpsStatus] =
    useState<LocationServiceStatus>('Initializing');
  const [gpsErrorCode, setGpsErrorCode] = useState<number>();

  const isIos =
    navigator.userAgent.includes('iPhone') ||
    navigator.userAgent.includes('iPad') ||
    (navigator.userAgent.includes('Macintosh') && 'ontouchstart' in window);

  const contentsRoot = useMemo(() => new Group(), []);
  const arjs = useRef<LocationBased>(undefined);
  const webcam = useRef<WebcamRenderer>(undefined);
  const orientationControls = useRef<DeviceOrientationControls>(undefined);

  const onGpuUpdate = useCallback((pos: { coords: Coords }) => {
    setPosition(pos);
    setGpsStatus('Running');
  }, []);

  const initArjs = useCallback(async () => {
    if (map.origin == null) return;

    const latLon = JSON.parse(map.origin) as LatLon;
    if (isIos) {
      geoidHeight.current =
        (await getGeoidHeight(latLon.latitude, latLon.longitude)) ?? undefined;
    }
    const altitudeOffset = geoidHeight.current ?? 0;

    arjs.current = new LocationBased(scene, camera, {
      initialPosition: latLon,
      useAltitude: true,
      altitudeOffset,
    });
    arjs.current.on('gpsupdate', onGpuUpdate);
    arjs.current.on('gpserror', (code: number) => {
      setGpsStatus('Failed');
      setGpsErrorCode(code);
    });
    arjs.current.startGps();

    contentsRoot.rotation.reorder('YXZ');
    contentsRoot.rotation.y = Math.PI / 2;
    scene.add(contentsRoot);

    webcam.current = new WebcamRenderer(renderer);
  }, [
    camera,
    contentsRoot,
    getGeoidHeight,
    isIos,
    map.origin,
    onGpuUpdate,
    renderer,
    scene,
  ]);

  const renderArjs = useCallback(() => {
    if (orientationControls.current != null) {
      orientationControls.current.update();
    }
    if (webcam.current != null) {
      webcam.current.update();
    }
  }, []);

  // orientationControls 設定
  const startArjs = useCallback(() => {
    if (orientationControls.current != null) return;

    const deviceOrientationControls = new DeviceOrientationControls(camera);
    orientationControls.current = deviceOrientationControls;
  }, [camera]);

  return {
    initArjs,
    startArjs,
    renderArjs,
    contentsRoot,
    gpsStatus,
    gpsErrorCode,
    position,
    compassAccuracy:
      orientationControls.current?.deviceOrientation?.webkitCompassAccuracy,
  };
};
