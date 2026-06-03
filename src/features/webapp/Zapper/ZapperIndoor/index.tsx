'use client';
import { type JSX, useEffect, useMemo, useRef, useState } from 'react';
import * as ZapparThree from '@zappar/zappar-threejs';
import * as THREE from 'three';
import type { Map } from '@/API';
import { XR8Contents } from '@/features/webapp/XR8/XR8Contents';
import { ZapperImmersalLocalize } from '@/features/webapp/Zapper/ZapperImmersalLocalize';
import styles from './index.module.css';
import { useErrorDialog } from '@/contexts/errorDialogContext';

type Props = {
  map: Map;
};

export function ZapperIndoor({ map }: Props): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(undefined);
  const cameraRef = useRef<ZapparThree.Camera>(undefined);
  const rendererRef = useRef<THREE.WebGLRenderer>(undefined);
  const mapRootRef = useRef<THREE.Group>(undefined);
  const [isReady, setIsReady] = useState(false);
  const { showErrorDialog } = useErrorDialog();

  const note = useMemo(
    () =>
      'Zapper indoor mode: Immersal localization is running from renderer frame capture.',
    [],
  );

  useEffect(() => {
    if (map.immersalToken == null || map.immersalMapId == null) {
      showErrorDialog('ImmersalTokenOrMapIdInvalid', '');
    }
  }, [map.immersalMapId, map.immersalToken, showErrorDialog]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas == null) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const camera = new ZapparThree.Camera();
    scene.background = camera.backgroundTexture;
    scene.add(camera);
    cameraRef.current = camera;

    const instantTracker = new ZapparThree.InstantWorldTracker();
    const mapRoot = new ZapparThree.InstantWorldAnchorGroup(
      camera,
      instantTracker,
    );
    mapRoot.setAnchorPoseFromCameraOffset(0, 0, -2);
    scene.add(mapRoot);
    mapRootRef.current = mapRoot;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333333, 1.1);
    scene.add(hemiLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 2, -2);
    scene.add(directionalLight);

    ZapparThree.glContextSet(renderer.getContext());
    camera.start();

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const render = () => {
      camera.updateFrame(renderer);
      renderer.render(scene, camera);
      frameRef.current = requestAnimationFrame(render);
    };
    frameRef.current = requestAnimationFrame(render);
    setIsReady(true);

    window.addEventListener('resize', onResize);

    return () => {
      if (frameRef.current != null) {
        cancelAnimationFrame(frameRef.current);
      }
      window.removeEventListener('resize', onResize);
      camera.stop();
      camera.dispose();
      renderer.dispose();
      setIsReady(false);
    };
  }, []);

  return (
    <>
      <canvas
        className={styles.canvas}
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
      />
      <div className={styles.overlay}>{note}</div>
      {isReady &&
        mapRootRef.current != null &&
        cameraRef.current != null &&
        rendererRef.current != null && (
          <>
            <XR8Contents
              mapRoot={mapRootRef.current}
              mapType={map.type}
              camera={cameraRef.current as unknown as THREE.PerspectiveCamera}
              renderer={rendererRef.current}
              isGetContents={false}
            />
            {map.immersalToken != null && map.immersalMapId != null && (
              <ZapperImmersalLocalize
                immersalToken={map.immersalToken}
                immersalMapId={map.immersalMapId}
                mapRoot={mapRootRef.current}
                camera={cameraRef.current}
                renderer={rendererRef.current}
              />
            )}
          </>
        )}
    </>
  );
}
