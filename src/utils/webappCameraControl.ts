import {
  type PerspectiveCamera,
  type Scene,
  type Group,
  type Object3D,
  Vector3,
} from 'three';
import { DEBUG_MODE } from '@/consts/webapp';
import { toRadians } from '@/utils/convertWebapp';
import { doNothing } from '@/utils/event';
import { getTouchedIntersect } from '@/utils/threeApiWebapp';

export class CameraControl {
  scene: Scene | Group;
  camera: PerspectiveCamera;
  domElement: HTMLElement;
  isDragging: boolean;
  previousMousePosition: { x: number; y: number };

  singleTouchEvent: ((object: Object3D) => void) | undefined;
  doubleTouchEvent: ((object: Object3D) => void) | undefined;

  constructor(
    scene: Scene | Group,
    camera: PerspectiveCamera,
    domElement: HTMLElement,
  ) {
    this.scene = scene;
    this.camera = camera;
    this.domElement = domElement;
    this.domElement.style.touchAction = 'none'; // disable touch scroll
    this.isDragging = false;
    this.previousMousePosition = { x: 0, y: 0 };
  }

  /* イベントを追加 */
  addEventListener = (): void => {
    this.domElement.addEventListener('contextmenu', doNothing);

    if (DEBUG_MODE) {
      this.domElement.addEventListener('touchstart', this.onTouchStart, {
        passive: false,
      });
      this.domElement.addEventListener('wheel', this.onMouseWheel, {
        passive: false,
      });
      this.domElement.addEventListener('mouseup', this.onMouseUp);
      this.domElement.addEventListener('mousemove', this.onMouseMove);
      this.domElement.addEventListener('mousedown', this.onMouseDown);
    } else {
      this.domElement.addEventListener('touchstart', this.onTouchStart);
    }
  };

  /* イベントを削除 */
  removeEventListener = (): void => {
    this.domElement.removeEventListener('contextmenu', doNothing);
    this.domElement.removeEventListener('touchstart', this.onTouchStart);

    if (DEBUG_MODE) {
      this.domElement.removeEventListener('wheel', this.onMouseWheel);
      this.domElement.addEventListener('mouseup', this.onMouseUp);
      this.domElement.addEventListener('mousemove', this.onMouseMove);
      this.domElement.addEventListener('mousedown', this.onMouseDown);
    }
  };

  /* タッチイベントを設定 */
  setSingleTouchEvent = (event?: (object: Object3D) => void): void => {
    this.singleTouchEvent = event;
  };

  // 右クリックイベントを設定
  setDoubleTouchEvent = (event?: (object: Object3D) => void): void => {
    this.doubleTouchEvent = event;
  };

  /* クリックを処理 */
  handleSingleTouch = (event: TouchEvent): void => {
    const { touches } = event;
    const intersect = getTouchedIntersect(
      this.camera,
      this.scene.children,
      touches[0].clientX,
      touches[0].clientY,
      this.domElement,
    );
    const object = intersect?.object;
    if (object?.parent == null || this.singleTouchEvent == null) return;

    // クリックされたオブジェクトを引数にクリックイベントを実行
    this.singleTouchEvent(object);
  };

  /* 右クリックを処理 */
  handleDoubleTouch = (event: TouchEvent): void => {
    const { touches } = event;
    const x = (touches[0].clientX + touches[1].clientX) / 2;
    const y = (touches[0].clientY + touches[1].clientY) / 2;
    const intersect = getTouchedIntersect(
      this.camera,
      this.scene.children,
      x,
      y,
      this.domElement,
    );
    const object = intersect?.object;

    if (object?.parent == null || this.doubleTouchEvent == null) return;

    // クリックされたオブジェクトを引数にクリックイベントを実行
    this.doubleTouchEvent(object);
  };

  /* マウスが押された時の処理 */
  onTouchStart = (event: TouchEvent): void => {
    event.preventDefault();
    const { touches } = event;
    switch (touches.length) {
      case 1:
        this.handleSingleTouch(event);
        break;
      case 2:
        this.handleDoubleTouch(event);
        break;
    }
  };

  /* マウスホイール */
  onMouseWheel = (event: WheelEvent): void => {
    event.preventDefault();
    this.camera.position.z += event.deltaY * 0.001;
  };

  onMouseDown = (event: MouseEvent): void => {
    this.isDragging = true;
    this.previousMousePosition = { x: event.clientX, y: event.clientY };
  };

  /* マウス移動 */
  onMouseMove = (event: MouseEvent): void => {
    if (this.isDragging) {
      const deltaMove = {
        x: event.clientX - this.previousMousePosition.x,
        y: event.clientY - this.previousMousePosition.y,
      };
      // マウスの移動に応じてカメラの回転角度を計算
      const theta = toRadians(deltaMove.x * 0.5);
      // カメラの位置をシーンの中心に移動
      this.camera.position.sub(this.scene.position);
      // カメラをY軸周りに回転
      this.camera.position.applyAxisAngle(new Vector3(0, 1, 0), theta);
      // カメラの位置を元に戻す
      this.camera.position.add(this.scene.position);
      // マウスの位置を更新
      this.previousMousePosition = { x: event.clientX, y: event.clientY };
    }
  };

  onMouseUp = (): void => {
    this.isDragging = false;
  };
}
