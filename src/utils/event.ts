import { Vector2 } from 'three';

/* Event に対して何もしない */
export function doNothing(event: MouseEvent): void {
  event.preventDefault();
}

/* 両ポイント間の距離計算（ピンチイン/アウト感知用） */
export function getTouchDistance(event: TouchEvent): number {
  const dx = event.touches[0].clientX - event.touches[1].clientX;
  const dy = event.touches[0].clientY - event.touches[1].clientY;

  return Math.sqrt(dx * dx + dy * dy);
}

export function getTouchCenter(event: TouchEvent): Vector2 {
  return new Vector2(
    (event.touches[0].clientX + event.touches[1].clientX) / 2,
    (event.touches[0].clientY + event.touches[1].clientY) / 2,
  );
}
