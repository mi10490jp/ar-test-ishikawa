import { ContentType, MapType } from '@/API';
import {
  NO_ANIMATION_VALUE,
  SOUND_MAX_DISTANCE_DEFAULT,
  SOUND_VOLUME_DEFAULT,
} from '@/consts/webapp';
import type { MapContentDataJson, ArMapContent } from '@/typesWebapp';

/* DB のデータから Content を作成 */
// eslint-disable-next-line complexity -- TODO: refactor
export function ArMapContentFromContentDataJson(
  content: MapContentDataJson,
): ArMapContent {
  const { parameters } = content;
  const tags = content.tags.flatMap((tag) => (tag == null ? [] : [tag]));

  return {
    id: content.id,
    name: content.name,
    fileName: content.content_name,
    tags,
    s3Key: content.content_s3_key,
    type: content.content_type,
    visible: content.visible,
    permitted: content.permitted,
    isSwitchTarget: content.is_switch_target,
    transform: content.transform,
    coordinates: content.coordinates ?? undefined,
    fileId: content.content_id,
    parameters: {
      // アニメーション無しの場合は NO_ANIMATION_VALUE を設定
      animation:
        content.content_type === ContentType.MODEL
          ? parameters?.animation === null
            ? NO_ANIMATION_VALUE
            : parameters?.animation
          : undefined,
      autoplay: [ContentType.VIDEO, ContentType.AUDIO].includes(
        content.content_type,
      )
        ? (parameters?.autoplay ?? true)
        : undefined,
      audibleRange: [ContentType.VIDEO, ContentType.AUDIO].includes(
        content.content_type,
      )
        ? (parameters?.audibleRange ?? SOUND_MAX_DISTANCE_DEFAULT)
        : undefined,
      soundVolume: [ContentType.VIDEO, ContentType.AUDIO].includes(
        content.content_type,
      )
        ? (parameters?.soundVolume ?? SOUND_VOLUME_DEFAULT)
        : undefined,
      lookAtCamera: [ContentType.IMAGE, ContentType.VIDEO].includes(
        content.content_type,
      )
        ? (parameters?.lookAtCamera ?? false)
        : undefined,
      hasLeg: [ContentType.IMAGE, ContentType.VIDEO].includes(
        content.content_type,
      )
        ? (parameters?.hasLeg ?? false)
        : undefined,
    },
    actions: content.actions,
    // Video, Audio であれば一旦 Mute を設定
    mute: [ContentType.VIDEO, ContentType.AUDIO].includes(content.content_type)
      ? true
      : undefined,
    // ミュート解除時に再生を再開するために設定
    willPlay: [ContentType.VIDEO, ContentType.AUDIO].includes(
      content.content_type,
    )
      ? (parameters?.autoplay ?? true)
      : undefined,
  };
}

/* 拡張子を取得 */
export function getExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex >= 0) {
    const extension = fileName.substring(dotIndex + 1);

    // パラメータ部分を削除
    const paramIndex = extension.indexOf('?');
    if (paramIndex >= 0) {
      return extension.substring(0, paramIndex);
    }

    return extension;
  }

  return '';
}
export function mapTypeString(mapType: MapType): string {
  switch (mapType) {
    case MapType.IMMERSAL:
      return 'Indoor';
    case MapType.GEOSPATIAL:
      return 'Outdoor';
    case MapType.IMAGE:
      return 'Image';
    case MapType.PLANE:
      return 'Plane';
  }
}

export function toRadians(angle: number): GLfloat {
  return angle * (Math.PI / 180);
}
