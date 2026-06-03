import { UPNG } from '@/lib/XR8/js/UPNG';

interface UpngEncodeInput {
  pixelBuffer: Uint8Array;
  videoWidth: number;
  videoHeight: number;
}

export interface UpngWorkerOutput {
  success: boolean;
  buffer?: ArrayBuffer;
  error?: string;
}

addEventListener('message', (event: MessageEvent<UpngEncodeInput>) => {
  const { pixelBuffer, videoWidth, videoHeight } = event.data;

  try {
    const buffer = UPNG.encodeLL(
      [pixelBuffer],
      videoWidth,
      videoHeight,
      1,
      0,
      8,
      0,
    );

    // メインスレッドへ送信
    postMessage({ success: true, buffer });
  } catch (error) {
    postMessage({ success: false, error: (error as Error).message });
  }
});
