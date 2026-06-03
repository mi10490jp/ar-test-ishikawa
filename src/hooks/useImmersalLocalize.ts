'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import * as THREE from 'three';
import {
  type CloudSpaceData,
  getCloudSpace,
  sendLocalizeRequest,
} from '@/utils/immersalUtil';
// eslint-disable-next-line import/extensions -- worker が拡張子として認識されている
import type { UpngWorkerOutput } from '@/workers/upng.worker';

interface Transform {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
}

interface ImmersalLocalizeHook {
  localize: () => void;
  isLocalizing: boolean;
  localizeError: string | undefined;
  localizeCount: number;
  localizeSuccessCount: number;
}

export function useImmersalLocalize(
  immersalToken: string,
  immersalMapId: number,
  mapRoot: THREE.Group,
  camera: THREE.PerspectiveCamera,
): ImmersalLocalizeHook {
  const [isLocalizing, setIsLocalizing] = useState(false);
  const [localizeError, setLocalizeError] = useState<string>();
  const upngWorkerRef = useRef<Worker>(undefined);
  const previousCamera = useRef<Map<number, Transform>>(new Map()); // 音声一覧
  const localizePositions = useRef<THREE.Vector3[]>([]);
  const localizeScales = useRef<THREE.Vector3[]>([]);
  const localizeQuaternions = useRef<THREE.Quaternion[]>([]);
  const localizeCount = useRef(0);
  const localizeSuccessCount = useRef(0);

  const getCurrentCamera = useCallback((): Transform => {
    const currentCameraPosition = new THREE.Vector3();
    camera.getWorldPosition(currentCameraPosition);

    const currentCameraQuaternion = new THREE.Quaternion();
    camera.getWorldQuaternion(currentCameraQuaternion);

    return {
      position: currentCameraPosition,
      quaternion: currentCameraQuaternion,
    };
  }, [camera]);

  const getPreviousCamera = useCallback(
    (index: number) => {
      const currentCamera = getCurrentCamera();

      previousCamera.current.set(index, {
        position: currentCamera.position.clone(),
        quaternion: currentCamera.quaternion.clone(),
      });
    },
    [getCurrentCamera],
  );

  const setDeltaCamera = useCallback(
    (index: number, object: THREE.Group) => {
      const previous = previousCamera.current.get(index);
      if (previous == null) return;

      const currentCamera = getCurrentCamera();

      // カメラの移動量（差分）を計算
      const deltaPosition = new THREE.Vector3().subVectors(
        currentCamera.position,
        previous.position,
      );

      // カメラの回転の変化（差分）を計算
      const deltaQuaternion = new THREE.Quaternion();
      deltaQuaternion.multiplyQuaternions(
        currentCamera.quaternion,
        previous.quaternion.clone().invert(),
      );

      // オブジェクトに移動の逆変換を適用（カメラが右に動いたらオブジェクトを左に動かす）
      object.position.sub(deltaPosition);

      // オブジェクトに回転の逆変換を適用（カメラの回転と逆方向に回転）
      object.quaternion.premultiply(deltaQuaternion.clone().invert());
    },
    [getCurrentCamera],
  );

  const calcAverageQuaternion = useCallback(
    (quaternions: THREE.Quaternion[]) => {
      if (quaternions.length === 0) return new THREE.Quaternion();

      const avgQuat = quaternions[0].clone();

      for (let i = 1; i < quaternions.length; i++) {
        avgQuat.slerp(quaternions[i], 1 / (i + 1)); // Slerp で補間
      }

      return avgQuat;
    },
    [],
  );

  const calcAverage = useCallback(
    (
      positions: THREE.Vector3[],
      quaternions: THREE.Quaternion[],
      scales: THREE.Vector3[],
    ) => {
      // 平均位置の計算
      const avgPosition = new THREE.Vector3();
      positions.forEach((pos) => avgPosition.add(pos));
      avgPosition.divideScalar(positions.length);

      // 平均クォータニオンの計算（球面線形補間）
      const avgQuaternion = calcAverageQuaternion(quaternions);

      // 平均スケールの計算
      const avgScale = new THREE.Vector3();
      scales.forEach((scale) => avgScale.add(scale));
      avgScale.divideScalar(scales.length);

      return {
        position: avgPosition,
        quaternion: avgQuaternion,
        scale: avgScale,
      };
    },
    [calcAverageQuaternion],
  );

  const setMapRoot = useCallback(
    (index: number, data: CloudSpaceData) => {
      const cloudSpace = getCloudSpace(data);

      const trackerSpace = camera.matrixWorld.clone();
      const resultMatrix = new THREE.Matrix4().multiplyMatrices(
        trackerSpace,
        cloudSpace.invert(),
      );

      const newRoot = new THREE.Group();
      resultMatrix.decompose(
        newRoot.position,
        newRoot.quaternion,
        newRoot.scale,
      );
      setDeltaCamera(index, newRoot);

      localizePositions.current.push(newRoot.position);
      localizeQuaternions.current.push(newRoot.quaternion);
      localizeScales.current.push(newRoot.scale);

      const { position, quaternion, scale } = calcAverage(
        localizePositions.current,
        localizeQuaternions.current,
        localizeScales.current,
      );
      mapRoot.position.copy(position);
      mapRoot.quaternion.copy(quaternion);
      mapRoot.scale.copy(scale);
    },
    [
      calcAverage,
      camera.matrixWorld,
      mapRoot.position,
      mapRoot.quaternion,
      mapRoot.scale,
      setDeltaCamera,
    ],
  );

  const setStartLocalizingState = useCallback(() => {
    setIsLocalizing(true);
    setLocalizeError(undefined);
  }, []);

  const setEndLocalizingState = useCallback((message?: string) => {
    setIsLocalizing(false);
    if (message != null) {
      setLocalizeError(message);
    }
  }, []);

  const onLocalizeError = useCallback(async (response: Response) => {
    const json = (await response.json()) as CloudSpaceData;
    const { error } = json;
    const message = `Status ${response.status}\n\nFailed: ${error}`;

    setLocalizeError(message);
  }, []);

  const onLocalizeSuccess = useCallback(
    async (index: number, response: Response) => {
      const data = (await response.json()) as CloudSpaceData;

      if (data.success) {
        setMapRoot(index, data);
        localizeSuccessCount.current += 1;
      }
    },
    [setMapRoot],
  );

  const localize = useCallback(() => {
    const { videoWidth, videoHeight, pixelBuffer } = XR8.Threejs.xrScene();
    if (videoWidth == null || videoHeight == null || pixelBuffer == null) {
      return;
    }

    upngWorkerRef.current?.postMessage({
      pixelBuffer,
      videoWidth,
      videoHeight,
    });
  }, []);

  const localizeWithImage = useCallback(
    async (encodedImage: ArrayBuffer) => {
      const { videoWidth, videoHeight, pixelBuffer, cameraIntrinsics } =
        XR8.Threejs.xrScene();
      if (
        videoWidth == null ||
        videoHeight == null ||
        pixelBuffer == null ||
        cameraIntrinsics == null
      ) {
        return;
      }

      setStartLocalizingState();
      localizeCount.current += 1;
      const index = localizeCount.current;
      getPreviousCamera(index);

      try {
        const response = await sendLocalizeRequest(
          immersalToken,
          immersalMapId,
          cameraIntrinsics,
          encodedImage,
        );

        const responseState = response.ok ? 'success' : 'error';
        if (responseState === 'success') {
          await onLocalizeSuccess(index, response);
        } else {
          await onLocalizeError(response);
        }
      } catch (error) {
        console.error('localize-error', error);
        if (error instanceof Error) {
          setLocalizeError(`Error: ${error.message}`);
        } else {
          setLocalizeError('An unknown error occurred');
        }
      }

      previousCamera.current.delete(index);
      setEndLocalizingState();
    },
    [
      getPreviousCamera,
      immersalMapId,
      immersalToken,
      onLocalizeError,
      onLocalizeSuccess,
      setEndLocalizingState,
      setStartLocalizingState,
    ],
  );

  useEffect(() => {
    upngWorkerRef.current = new Worker(
      new URL('../workers/upng.worker.ts', import.meta.url),
    );
    upngWorkerRef.current.onmessage = (
      event: MessageEvent<UpngWorkerOutput>,
    ) => {
      if (event.data.success && event.data.buffer != null) {
        localizeWithImage(event.data.buffer).catch((error: unknown) => {
          console.error(error);
        });
      }
    };

    return () => {
      upngWorkerRef.current?.terminate();
    };
  }, [localizeWithImage]);

  return {
    localize,
    isLocalizing,
    localizeError,
    localizeCount: localizeCount.current,
    localizeSuccessCount: localizeSuccessCount.current,
  };
}
