'use client';
import { type JSX, useEffect, useCallback, useRef } from 'react';
import * as THREE from 'three';
import type { Map } from '@/API';
import { XR8Contents } from '@/features/webapp/XR8/XR8Contents';
import { XR8ImmersalLocalize } from '@/features/webapp/XR8/XR8ImmersalLocalize';
import styles from './index.module.css';
import { useErrorDialog } from '@/contexts/errorDialogContext';
import { useImmersalPipelineModule } from '@/hooks/useImmersalPipelineModule';
import { useThreeScenePipelineModule } from '@/hooks/useThreeScenePipelineModule';
import { FullWindowCanvasFactory } from '@/lib/XR8/xrextras/fullwindowcanvasmodule/full-window-canvas-module';

type Props = {
  map: Map;
};

export function XR8Indoor({ map }: Props): JSX.Element | null {
  const {
    initThreeScenePipelineModule,
    lodedThree,
    mapRoot,
    camera,
    renderer,
  } = useThreeScenePipelineModule();

  const { initImmersalPipelineModule } = useImmersalPipelineModule();
  const { showErrorDialog } = useErrorDialog();

  const isMounted = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const onxrloaded = useCallback(() => {
    if (canvasRef.current == null) return;

    window.THREE = THREE;

    XR8.XrController.configure({ scale: 'absolute' }); // See: https://www.8thwall.com/docs/web/#xr8xrcontroller

    XR8.addCameraPipelineModules([
      XR8.GlTextureRenderer.pipelineModule(), // Draws the camera feed.
      XR8.CameraPixelArray.pipelineModule({ luminance: true }),

      initThreeScenePipelineModule(), // Create custom Three.js scene and camera.
      initImmersalPipelineModule(), // Immersal AR setup

      XR8.XrController.pipelineModule(), // Enables SLAM tracking.

      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access -- TODO: add type
      FullWindowCanvasFactory().pipelineModule(),
    ]);

    XR8.run({ canvas: canvasRef.current });
  }, [initImmersalPipelineModule, initThreeScenePipelineModule]);

  useEffect(() => {
    if (isMounted.current) return;

    if (window.XR8 != null) {
      onxrloaded();
    } else {
      window.addEventListener('xrloaded', onxrloaded);
    }

    isMounted.current = true;
  }, [onxrloaded]);

  // Immersal情報チェック
  useEffect(() => {
    if (map.immersalToken == null || map.immersalMapId == null) {
      showErrorDialog('ImmersalTokenOrMapIdInvalid', '');
    }
  }, [map.immersalToken, map.immersalMapId, showErrorDialog]);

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
      {lodedThree &&
        renderer != null &&
        map.immersalToken != null &&
        map.immersalMapId != null && (
          <>
            <XR8Contents
              mapRoot={mapRoot}
              mapType={map.type}
              camera={camera}
              renderer={renderer}
              isGetContents={false}
            />
            <XR8ImmersalLocalize
              immersalToken={map.immersalToken}
              immersalMapId={map.immersalMapId}
              mapRoot={mapRoot}
              camera={camera}
            />
          </>
        )}
    </>
  );
}
