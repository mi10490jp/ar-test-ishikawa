'use client';
import { type JSX, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import { MapType } from '@/API';
import { XR8Contents } from '@/features/webapp/XR8/XR8Contents';
import styles from './index.module.css';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useThreeScenePipelineModule } from '@/hooks/useThreeScenePipelineModule';
import { FullWindowCanvasFactory } from '@/lib/XR8/xrextras/fullwindowcanvasmodule/full-window-canvas-module';

export function XR8Plane(): JSX.Element | null {
  const isCastShadowRef = useRef(true);
  const {
    initThreeScenePipelineModule,
    lodedThree,
    mapRoot,
    camera,
    renderer,
  } = useThreeScenePipelineModule(isCastShadowRef.current);
  const isMounted = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { setPlaneNotifier } = useArUseNotifier();

  const onxrloaded = useCallback(() => {
    if (canvasRef.current == null) return;

    window.THREE = THREE;

    XR8.addCameraPipelineModules([
      XR8.GlTextureRenderer.pipelineModule(), // Draws the camera feed.

      initThreeScenePipelineModule(), // Create custom Three.js scene and camera.

      XR8.XrController.pipelineModule(), // Enables SLAM tracking.

      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access -- TODO: add type
      FullWindowCanvasFactory().pipelineModule(),
    ]);

    XR8.run({ canvas: canvasRef.current });

    // 通知設定 8thwall でのトラッキング状態取得不可のためシーン構築時に平面検知成功扱いとする
    setPlaneNotifier('Tracking');
  }, [initThreeScenePipelineModule, setPlaneNotifier]);

  useEffect(() => {
    if (isMounted.current) return;

    if (window.XR8 != null) {
      onxrloaded();
    } else {
      window.addEventListener('xrloaded', onxrloaded);
    }

    isMounted.current = true;
  }, [onxrloaded]);

  return (
    <>
      <div>
        <canvas
          className={styles.canvas}
          ref={canvasRef}
          width={window.innerWidth}
          height={window.innerHeight}
        ></canvas>
      </div>
      {lodedThree && renderer != null && (
        <XR8Contents
          mapRoot={mapRoot}
          mapType={MapType.PLANE}
          camera={camera}
          renderer={renderer}
          isCastShadow={isCastShadowRef.current}
        />
      )}
    </>
  );
}
