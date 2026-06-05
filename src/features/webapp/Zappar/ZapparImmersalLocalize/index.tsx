'use client';
import { type JSX, useCallback, useEffect, useRef, useState } from 'react';
import { I18n } from 'aws-amplify/utils';
import * as THREE from 'three';
import { BackDrop } from '@/components/BackDrop';
import type { CameraIntrinsics } from '@/interfaces/XR8';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useErrorDialog } from '@/contexts/errorDialogContext';
import { useWebapp } from '@/contexts/webAppContext';
import {
  type CloudSpaceData,
  getCloudSpace,
  sendLocalizeRequest,
} from '@/utils/immersalUtil';

const LOCALIZE_INTERVAL_TIME = 1000;

type Props = {
  immersalToken: string;
  immersalMapId: number;
  mapRoot: THREE.Group;
  camera: THREE.Camera;
  renderer: THREE.WebGLRenderer;
};

async function canvasToArrayBuffer(
  canvas: HTMLCanvasElement,
): Promise<ArrayBuffer> {
  const dataUrl = canvas.toDataURL('image/png');
  const blob = await (await fetch(dataUrl)).blob();

  return await blob.arrayBuffer();
}

function getIntrinsicsFromProjection(
  camera: THREE.Camera,
  renderer: THREE.WebGLRenderer,
): CameraIntrinsics {
  const { width, height } = renderer.domElement;
  const { elements } = camera.projectionMatrix;

  return {
    fx: 0.5 * elements[0] * width,
    fy: 0.5 * elements[5] * height,
    ox: 0.5 * (elements[8] + 1.0) * width,
    oy: 0.5 * (elements[9] + 1.0) * height,
  };
}

export function ZapparImmersalLocalize({
  immersalToken,
  immersalMapId,
  mapRoot,
  camera,
  renderer,
}: Props): JSX.Element {
  const { showErrorDialog } = useErrorDialog();
  const { getAllContents } = useWebapp();
  const { setIndoorNotifier } = useArUseNotifier();
  const getContentsDone = useRef(false);
  const inFlight = useRef(false);

  const [isLocalizing, setIsLocalizing] = useState(false);
  const [localizeError, setLocalizeError] = useState<string>();
  const localizeCount = useRef(0);
  const localizeSuccessCount = useRef(0);

  const onLocalizeSuccess = useCallback(
    (response: CloudSpaceData) => {
      if (!response.success) return;

      const cloudSpace = getCloudSpace(response);
      const trackerSpace = camera.matrixWorld.clone();
      const resultMatrix = new THREE.Matrix4().multiplyMatrices(
        trackerSpace,
        cloudSpace.invert(),
      );

      resultMatrix.decompose(
        mapRoot.position,
        mapRoot.quaternion,
        mapRoot.scale,
      );
      localizeSuccessCount.current += 1;
    },
    [camera.matrixWorld, mapRoot.position, mapRoot.quaternion, mapRoot.scale],
  );

  const localize = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;

    setIsLocalizing(true);
    localizeCount.current += 1;

    try {
      const encodedImage = await canvasToArrayBuffer(renderer.domElement);
      const intrinsics = getIntrinsicsFromProjection(camera, renderer);
      const response = await sendLocalizeRequest(
        immersalToken,
        immersalMapId,
        intrinsics,
        encodedImage,
      );

      if (!response.ok) {
        const json = (await response.json()) as CloudSpaceData;
        const message = `Status ${response.status}\n\nFailed: ${json.error}`;
        setLocalizeError(message);
      } else {
        const data = (await response.json()) as CloudSpaceData;
        onLocalizeSuccess(data);
        setLocalizeError(undefined);
      }
    } catch (error) {
      if (error instanceof Error) {
        setLocalizeError(error.message);
      } else {
        setLocalizeError('Unknown localize error');
      }
    } finally {
      setIndoorNotifier(
        localizeSuccessCount.current > 0,
        localizeCount.current,
        localizeSuccessCount.current,
      );
      setIsLocalizing(false);
      inFlight.current = false;
    }
  }, [
    camera,
    immersalMapId,
    immersalToken,
    onLocalizeSuccess,
    renderer,
    setIndoorNotifier,
  ]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      localize().catch((error: unknown) => {
        console.error(error);
      });
    }, LOCALIZE_INTERVAL_TIME);

    return () => {
      clearInterval(intervalId);
    };
  }, [localize]);

  useEffect(() => {
    if (localizeSuccessCount.current === 0 || getContentsDone.current) return;

    getAllContents().catch((error: unknown) => {
      if (error instanceof Error) {
        showErrorDialog('ListContentsError', error.message);
      }
    });

    getContentsDone.current = true;
  }, [getAllContents, showErrorDialog, isLocalizing]);

  return (
    <>
      {localizeSuccessCount.current === 0 && (
        <BackDrop message={I18n.get('LookAround') as string} />
      )}
      <div
        style={{
          position: 'fixed',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10,
          width: '240px',
          textAlign: 'center',
        }}
      >
        <div>
          localized: {localizeSuccessCount.current} / {localizeCount.current}
        </div>
        {localizeError != null && <div>{localizeError}</div>}
      </div>
    </>
  );
}
