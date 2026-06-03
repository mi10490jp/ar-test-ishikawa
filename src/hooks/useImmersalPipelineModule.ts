'use client';
import { useCallback } from 'react';
import type {
  PipelineModule,
  ProcessCpuResult,
  ProcessGpuResult,
  FrameStartResult,
} from '@/interfaces/XR8';
interface ImmersalPipelineModuleHook {
  initImmersalPipelineModule: () => PipelineModule;
}

export function useImmersalPipelineModule(): ImmersalPipelineModuleHook {
  const onProcessCpu = useCallback(
    ({ processGpuResult }: { processGpuResult: ProcessGpuResult }) => {
      const { camerapixelarray } = processGpuResult;
      const { rows, cols, rowBytes, pixels } = camerapixelarray;

      return { rows, cols, rowBytes, pixels };
    },
    [],
  );

  const onUpdate = useCallback(
    ({
      frameStartResult,
      processCpuResult,
    }: {
      frameStartResult: FrameStartResult;
      processCpuResult: ProcessCpuResult;
    }) => {
      if (processCpuResult.reality == null) return;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- TODO: add type
      const intrinsics: number[] = processCpuResult.reality.intrinsics;
      const { textureWidth, textureHeight } = frameStartResult;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- TODO: add type
      const {
        rows,
        cols,
        pixels,
      }: { rows: number; cols: number; pixels: Uint8Array } =
        processCpuResult.immersal;

      const fy = 0.5 * intrinsics[5] * textureHeight;
      const cx = 0.5 * (intrinsics[8] + 1.0) * textureWidth;
      const cy = 0.5 * (intrinsics[9] + 1.0) * textureHeight;

      const intr = { fx: fy, fy, ox: cx, oy: cy };

      const xrScene = XR8.Threejs.xrScene();
      xrScene.videoWidth = cols;
      xrScene.videoHeight = rows;
      xrScene.pixelBuffer = pixels;
      xrScene.cameraIntrinsics = intr;
    },
    [],
  );

  const initImmersalPipelineModule = () => ({
    name: 'immersal',
    onProcessCpu, // https://www.8thwall.com/docs/web/#onprocesscpu
    onUpdate, // https://www.8thwall.com/docs/web/#onupdate
  });

  return {
    initImmersalPipelineModule,
  };
}
