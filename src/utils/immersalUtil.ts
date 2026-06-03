import { Matrix4 } from 'three';
import type { CameraIntrinsics } from '@/interfaces/XR8';
import { UPNG } from '@/lib/XR8/js/UPNG';

export type CloudSpaceData = {
  error: string;
  success: boolean;
  map: number;
  px: number;
  py: number;
  pz: number;
  r00: number;
  r01: number;
  r02: number;
  r10: number;
  r11: number;
  r12: number;
  r20: number;
  r21: number;
  r22: number;
};

export function getCloudSpace(data: CloudSpaceData): Matrix4 {
  const cloudSpace = new Matrix4();
  cloudSpace.set(
    data.r00,
    -data.r01,
    -data.r02,
    data.px,

    data.r10,
    -data.r11,
    -data.r12,
    data.py,

    data.r20,
    -data.r21,
    -data.r22,
    data.pz,

    0,
    0,
    0,
    1,
  );

  return cloudSpace;
}

export async function sendLocalizeRequest(
  immersalToken: string,
  immersalMapId: number,
  cameraIntrinsics: CameraIntrinsics,
  encodedImage: ArrayBufferLike,
): Promise<Response> {
  const token = immersalToken;
  const mapId = immersalMapId;
  const mapIds = [{ id: Number(mapId) }];

  const json = {
    token,
    mapIds,
    fx: cameraIntrinsics.fx,
    fy: cameraIntrinsics.fy,
    ox: cameraIntrinsics.ox,
    oy: cameraIntrinsics.oy,
    param1: 0,
    param2: 12,
    param3: 0.0,
    param4: 2.0,
  };

  const imageArray = new Uint8Array(encodedImage);
  const payload = new Blob([JSON.stringify(json), '\0', imageArray]);

  const response = await fetch('https://api.immersal.com/localize', {
    mode: 'cors',
    method: 'POST',
    body: payload,
  });

  return response;
}

// Get the camera pixel buffer as an 8-bit grayscale PNG.
export function getImageData(
  videoWidth: number,
  videoHeight: number,
  pixelBuffer: Uint8Array,
): ArrayBuffer {
  const buffer = UPNG.encodeLL(
    [pixelBuffer],
    videoWidth,
    videoHeight,
    1,
    0,
    8,
    0,
  );

  return buffer;
}
