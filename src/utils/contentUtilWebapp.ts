import { type Object3D, type PerspectiveCamera, Vector3 } from 'three';
import { type Content, ContentType } from '@/API';
import type { ArMapContent, ThreeObject } from '@/typesWebapp';

export function contentIsNew(content: ArMapContent): boolean {
  return content.new === true;
}

// カメラの視錐台（Frustum）内にオブジェクトの原点が入っているかを判定
export function pointVisibleCheck(
  object: ThreeObject,
  camera: PerspectiveCamera,
): boolean {
  // オブジェクトのワールド座標を取得
  const worldPosition = new Vector3();
  if ('group' in object) {
    object.group.getWorldPosition(worldPosition);
  } else {
    object.mesh.getWorldPosition(worldPosition);
  }

  // ワールド座標をカメラのNDC（Normalized Device Coordinates）座標に変換
  const viewportPoint = worldPosition.project(camera);
  // NDC座標系では、x, yは[-1, 1]の範囲で、zは正であればカメラの視野内にある
  if (
    viewportPoint.x >= -1 &&
    viewportPoint.x <= 1 &&
    viewportPoint.y >= -1 &&
    viewportPoint.y <= 1 &&
    viewportPoint.z > 0
  ) {
    return true;
  } else {
    return false;
  }
}

export async function getPosition(): Promise<{
  latitude: number;
  longitude: number;
}> {
  // eslint-disable-next-line promise/avoid-new -- util.promisify が使えないため
  return await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        reject(new Error(error.message));
      },
    );
  });
}

export function generateSwitchContent(
  contentData: Content,
  content: ArMapContent,
): ArMapContent {
  // 切り替え前のコンテンツ情報を利用して新しいコンテンツ情報を作成
  const copyContent = JSON.parse(JSON.stringify(content)) as ArMapContent;
  // 下記で指定しないプロパティはコピー元の情報を引き継ぐ
  copyContent.id = `${copyContent.id}_${contentData.id}`; // 元のコンテンツID と切り替え後の コンテンツID を結合
  copyContent.name = contentData.name;
  copyContent.s3Key = contentData.s3Key;
  copyContent.type = contentData.type;
  copyContent.actions = null;
  copyContent.fileId = contentData.id;
  copyContent.fileName = contentData.name;

  if (
    copyContent.type === ContentType.VIDEO ||
    copyContent.type === ContentType.AUDIO
  ) {
    const parameters = {
      autoplay: true,
    };
    copyContent.parameters = parameters;
  } else {
    copyContent.parameters = undefined;
  }

  copyContent.visible = true;

  return copyContent;
}

export function getTouchedContent(
  allContents: ArMapContent[],
  object: Object3D,
): ArMapContent | undefined {
  const content = allContents.find((threeContent) => {
    let currentObject = object;
    // 3D モデルの場合階層的に Object が入っているので parent を探す
    while (currentObject.type !== 'Scene') {
      if (currentObject.name === threeContent.id) {
        return true;
      }
      if (currentObject.parent != null) {
        currentObject = currentObject.parent;
      } else {
        break;
      }
    }

    return false;
  });

  return content;
}
