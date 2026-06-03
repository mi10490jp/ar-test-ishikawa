import {
  MathUtils,
  TextureLoader,
  PlaneGeometry,
  Mesh,
  VideoTexture,
  MeshBasicMaterial,
  DoubleSide,
  type Object3D,
  Material,
  type Group,
  type Scene,
  type Camera,
  type Intersection,
  Vector2,
  Raycaster,
  type PositionalAudio,
  EdgesGeometry,
  LineBasicMaterial,
  LineSegments,
  SRGBColorSpace,
  Vector3,
  type PerspectiveCamera,
} from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { SOUND_DISTANCE_MODE, SOUND_REF_DISTANCE } from '@/consts/webapp';
import type {
  ArMapContent,
  ThreeObject,
  ModelObject,
  ImageObject,
  AudioObject,
} from '@/typesWebapp';
import { getExtension } from '@/utils/convertWebapp';

type ObjectWithUserDataCategory = {
  userData: { category: string };
} & Object3D;

type ObjectWithUserDataIsTouchable = {
  userData: { isTouchable: boolean };
} & Object3D;

export function setAudioConfig(sound: PositionalAudio): void {
  sound.setRefDistance(SOUND_REF_DISTANCE);
  sound.setDistanceModel(SOUND_DISTANCE_MODE);
}

export function loadInvisiblePlane(isCastShadow = false): ImageObject {
  const geometry = new PlaneGeometry();
  const material = new MeshBasicMaterial({ transparent: true, opacity: 0 });
  const mesh = new Mesh(geometry, material);
  if (isCastShadow) {
    mesh.castShadow = true; // メッシュが影を投げる
  }
  // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
  mesh.raycast = () => {}; // レイキャストを無効化

  return {
    mesh,
    geometry,
    material,
  };
}

/* 画像を読み込み */
export async function loadImage(
  url: string,
  isCastShadow = false,
  hasWireframe = false,
): Promise<ImageObject> {
  const textureLoader = new TextureLoader();
  const texture = await textureLoader.loadAsync(url);
  texture.colorSpace = SRGBColorSpace;
  const geometry = new PlaneGeometry();
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
  });
  const mesh = new Mesh(geometry, material);
  if (isCastShadow) {
    mesh.castShadow = true; // メッシュが影を投げる
  }

  if (hasWireframe) {
    // 真横から見ても分かるように輪郭線を設置
    const edges = new EdgesGeometry(geometry);
    const edgeMaterial = new LineBasicMaterial({ color: 0xffffff });
    const wireframe = new LineSegments(edges, edgeMaterial);
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
    wireframe.raycast = () => {};
    mesh.add(wireframe);
  }

  return {
    mesh,
    geometry,
    material,
    texture,
  };
}

/* ビデオを読み込み */
export function loadVideo(
  video: HTMLVideoElement,
  isCastShadow = false,
  hasWireframe = false,
): ImageObject {
  const texture = new VideoTexture(video);
  texture.colorSpace = SRGBColorSpace;
  const geometry = new PlaneGeometry();
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
  });
  const mesh = new Mesh(geometry, material);
  if (isCastShadow) {
    mesh.castShadow = true; // メッシュが影を投げる
  }

  if (hasWireframe) {
    // 真横から見ても分かるように輪郭線を設置
    const edges = new EdgesGeometry(geometry);
    const edgeMaterial = new LineBasicMaterial({ color: 0xffffff });
    const wireframe = new LineSegments(edges, edgeMaterial);
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
    wireframe.raycast = () => {};
    mesh.add(wireframe);
  }

  return {
    mesh,
    geometry,
    material,
    texture,
  };
}

/* オブジェクトを両面描画する */
export function setDoubleSide(object: Object3D): void {
  if (object instanceof Mesh) {
    // material が Array の場合が存在する
    if (object.material instanceof Array) {
      object.material.forEach((object: Material) => {
        object.side = DoubleSide;
      });
    } else if (object.material instanceof Material) {
      object.material.side = DoubleSide;
    }
  }
}

/* FBX モデルを読み込む */
export async function loadFBXModel(
  filePath: string,
  isDoubleSide = false,
  isCastShadow = false,
): Promise<ModelObject> {
  const loader = new FBXLoader();
  const group = await loader.loadAsync(filePath);
  if (isDoubleSide) {
    group.traverse(function (child) {
      setDoubleSide(child);
    });
  }
  if (isCastShadow) {
    group.traverse(function (child) {
      child.castShadow = true;
    });
  }

  return {
    group,
    animations: group.animations,
  };
}

/* OBJ モデルを読み込む */
export async function loadOBJModel(
  filePath: string,
  isDoubleSide = false,
  isCastShadow = false,
): Promise<ModelObject> {
  const loader = new OBJLoader();
  const group = await loader.loadAsync(filePath);
  if (group.children.length === 0) {
    throw new Error('Failed to load.');
  }
  if (isDoubleSide) {
    group.traverse(function (child) {
      setDoubleSide(child);
    });
  }
  if (isCastShadow) {
    group.traverse(function (child) {
      child.castShadow = true;
    });
  }

  return {
    group,
    animations: [],
  };
}

/* GLTF モデルを読み込む */
export async function loadGLTFModel(
  filePath: string,
  isDoubleSide = false,
  isCastShadow = false,
): Promise<ModelObject> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(filePath);
  const group = gltf.scene;
  if (isDoubleSide) {
    group.traverse(function (child) {
      setDoubleSide(child);
    });
  }
  if (isCastShadow) {
    group.traverse(function (child) {
      child.castShadow = true;
    });
  }

  return {
    group,
    animations: gltf.animations,
  };
}

/* モデルを読み込む */
export async function loadModel(
  filePath: string,
  isDoubleSide: boolean,
  isCastShadow?: boolean,
): Promise<ModelObject> {
  const extension = getExtension(filePath);
  switch (extension) {
    case 'fbx':
      return await loadFBXModel(filePath, isDoubleSide, isCastShadow);
    case 'obj':
      return await loadOBJModel(filePath, isDoubleSide, isCastShadow);
    case 'gltf':
    case 'glb':
      return await loadGLTFModel(filePath, isDoubleSide, isCastShadow);
    default:
      throw new Error(`Unsupported file extension: ${extension}`);
  }
}

/* オブジェクトパラメータ設定 */
export function setTransform(
  content: ArMapContent,
  object: ThreeObject,
): ThreeObject {
  const { scale, position, rotation } = content.transform;
  // 画像・動画・音声
  if ('mesh' in object) {
    object.mesh.position.set(-position.x, position.y, position.z); // three と Unity で x 軸の方向が逆
    object.mesh.rotation.set(
      -MathUtils.degToRad(rotation.x), // three と Unity で x 軸の回転が逆
      Math.PI - MathUtils.degToRad(rotation.y), // three と Unity で y 軸の回転が逆? Plane の正面が逆
      MathUtils.degToRad(rotation.z),
      'YXZ', // three と Unity で回転順序が違う
    );
    object.mesh.name = content.id;
    object.mesh.userData.category = 'Content';
    object.mesh.scale.set(scale.x, scale.y, scale.z);
  }

  // 3DCGモデル
  if ('group' in object) {
    object.group.position.set(-position.x, position.y, position.z); // three と Unity で x 軸の方向が逆
    object.group.rotation.set(
      MathUtils.degToRad(rotation.x),
      -MathUtils.degToRad(rotation.y), // three と Unity で y 軸の回転が逆
      -MathUtils.degToRad(rotation.z), // three と Unity で z 軸の回転が逆
      'YXZ', // three と Unity で回転順序が違う
    );
    object.group.name = content.id;
    object.group.userData.category = 'Content';
    object.group.scale.set(scale.x, scale.y, scale.z);
  }

  return object;
}

export function deleteObject(
  scene: Scene | Group,
  object: ModelObject | ImageObject | AudioObject,
): void {
  if ('mesh' in object) {
    scene.remove(object.mesh);
    object.geometry.dispose();
    object.material.dispose();
    object.texture?.dispose();
  }
  if ('group' in object) {
    object.group.clear();
    scene.remove(object.group);
  }
}

export function getTouchCoordinate(
  clientX: number,
  clientY: number,
  domElement?: HTMLElement,
): Vector2 {
  if (domElement == null) {
    // タッチ座標を取得
    return new Vector2(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1,
    );
  } else {
    const rect = domElement.getBoundingClientRect();

    return new Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      (-(clientY - rect.top) / rect.height) * 2 + 1,
    );
  }
}

function hasUserDataCategory(
  object: Object3D,
): object is ObjectWithUserDataCategory {
  if (object.userData.category == null) return false;
  if (typeof object.userData.category !== 'string') return false;

  return true;
}

function hasUserDataIsTouchable(
  object: Object3D,
): object is ObjectWithUserDataIsTouchable {
  if (object.userData.isTouchable == null) return false;
  if (typeof object.userData.isTouchable !== 'boolean') return false;

  return true;
}

// eslint-disable-next-line @typescript-eslint/max-params -- TODO: refactor
export function getTouchedIntersect(
  camera: Camera,
  objects: Object3D[],
  clientX: number,
  clientY: number,
  domElement?: HTMLElement,
  objectType?: string,
  objectCategories?: string[],
): Intersection | undefined {
  // タッチ座標を取得
  const touch = getTouchCoordinate(clientX, clientY, domElement);

  // update the picking ray with the camera and pointer position
  const raycaster = new Raycaster();
  raycaster.setFromCamera(touch, camera);

  // calculate objects intersecting the picking ray
  let intersects = raycaster.intersectObjects(objects);
  if (objectType != null) {
    intersects = intersects.filter(
      (intersect) => intersect.object.type === objectType,
    );
  }
  if (objectCategories != null) {
    intersects = intersects.filter((intersect) => {
      if (!hasUserDataCategory(intersect.object)) {
        return false;
      }

      return objectCategories.includes(intersect.object.userData.category);
    });
  }

  intersects = intersects.filter((intersect) => {
    if (
      hasUserDataIsTouchable(intersect.object) &&
      !intersect.object.userData.isTouchable
    ) {
      return false;
    }

    return true;
  });

  return intersects[0];
}

// 画像コンテンツのビルボード処理（水平回転のみ）
export function applyBillboard(
  object: Object3D,
  camera: PerspectiveCamera,
): void {
  // オブジェクトの位置を取得
  const objectPos = new Vector3();
  object.getWorldPosition(objectPos);

  // カメラの位置を取得（Y座標をオブジェクトと同じ高さに設定）
  const cameraPos = camera.position.clone();
  cameraPos.y = objectPos.y;

  // オブジェクトをカメラの方向に向ける（Y軸回転のみ）
  object.lookAt(cameraPos);

  // 元の回転を保持しつつ、Y軸回転のみを適用
  const originalRotation = object.rotation.clone();
  object.rotation.x = originalRotation.x;
  object.rotation.z = originalRotation.z;
}

/* 動画像の中心下部から線分を描画 */
export function addLegLine(mesh: Mesh, lineLength: number): void {
  // 線分の始点と終点（ローカル座標系）
  const start = new Vector3(0, -0.5, 0);
  const end = new Vector3(0, -lineLength, 0);

  // LineGeometryに座標をセット
  const positions = [start.x, start.y, start.z, end.x, end.y, end.z];
  const lineGeometry = new LineGeometry();
  lineGeometry.setPositions(positions);

  // LineMaterialで太さと色を指定
  const lineMaterial = new LineMaterial({
    color: 0xffffff,
    linewidth: 2, // スクリーン座標系（ピクセル単位）での太さ
  });
  lineMaterial.resolution.set(window.innerWidth, window.innerHeight);

  // Line2で線分を作成
  const line = new Line2(lineGeometry, lineMaterial);
  line.computeLineDistances();

  line.raycast = () => {
    // 線分のレイキャストを無効化
  };

  // メッシュに追加
  mesh.add(line);
}
