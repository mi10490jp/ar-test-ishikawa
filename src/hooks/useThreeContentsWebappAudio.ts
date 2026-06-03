import { useRef, useCallback, useMemo } from 'react';
import {
  AudioListener,
  PositionalAudio,
  AudioLoader,
  type PerspectiveCamera,
  type Mesh,
} from 'three';
import type { Content } from '@/API';
import {
  SOUND_MAX_DISTANCE_DEFAULT,
  SOUND_VOLUME_DEFAULT,
} from '@/consts/webapp';
import type { ThreeObject, ArMapContent } from '@/typesWebapp';
import { setAudioConfig } from '@/utils/threeApiWebapp';

type ThreeHook = {
  getAudio: (content: ArMapContent) => PositionalAudio | undefined;
  deleteAudio: (content: ArMapContent) => void;
  playSilence1s: () => void;
  playAudio: (content: ArMapContent, object: ThreeObject) => Promise<void>;
  pauseAudio: (content: ArMapContent) => void;
  resetAudio: (content: ArMapContent, object: ThreeObject) => Promise<void>;
  setVideoMute: (
    content: ArMapContent,
    object: ThreeObject,
    video: HTMLVideoElement,
    mute: boolean,
  ) => void;
  setAudioMute: (
    content: ArMapContent,
    object: ThreeObject,
    mute: boolean,
  ) => Promise<void>;
  updateSoundVolume: (content: ArMapContent) => void;
  updateAudibleRange: (content: ArMapContent) => void;
};

export function useThreeContentsWebappAudio(
  camera: PerspectiveCamera,
  getContentUrl: (content: ArMapContent | Content) => Promise<string>,
  scale = 1,
): ThreeHook {
  const audioListener = useRef<AudioListener>(undefined);
  const sounds = useRef(new Map<string, PositionalAudio>()); // 音声一覧
  const isAudioUnlocked = useRef(false); // 音声再生がアンロックされたかどうか

  const silence1s = useMemo(
    () => new Audio('/assets/audios/silence1s.mp3'),
    [],
  );

  const getAudio = useCallback(
    (content: ArMapContent) => sounds.current.get(content.id),
    [],
  );

  const deleteAudio = useCallback((content: ArMapContent) => {
    const sound = sounds.current.get(content.id);
    if (sound !== undefined) {
      try {
        sound.disconnect();
      } catch {
        // connect していないものに disconnect するとエラーが出るが
        // connect 判定がないためエラー回避で対応
      }
      sound.clear();
      sounds.current.delete(content.id);
    }
  }, []);

  // カメラに AudioListener を追加
  const getAudioListener = useCallback((): AudioListener => {
    if (audioListener.current !== undefined) {
      return audioListener.current;
    }
    const listener = new AudioListener();
    audioListener.current = listener;
    camera.add(listener);

    return listener;
  }, [audioListener, camera]);

  // iOS での音声再生対策
  const playSilence1s = useCallback(() => {
    if (isAudioUnlocked.current) return;

    getAudioListener();
    silence1s.play().catch((error: unknown) => {
      console.error('Audio playback failed:', error);
    });
    isAudioUnlocked.current = true;
  }, [getAudioListener, silence1s]);

  /* content に PositionalAudio を貼り付け */
  const createPositionalAudio = useCallback(
    (content: ArMapContent, mesh: Mesh): PositionalAudio => {
      const listener = getAudioListener();
      const positionalAudio = new PositionalAudio(listener);
      if (content.fileId != null) {
        positionalAudio.name = content.fileId;
      }
      setAudioConfig(positionalAudio);
      positionalAudio.setVolume(
        content.parameters?.soundVolume ?? SOUND_VOLUME_DEFAULT,
      );
      positionalAudio.setMaxDistance(
        (content.parameters?.audibleRange ?? SOUND_MAX_DISTANCE_DEFAULT) *
          scale,
      );
      mesh.add(positionalAudio);

      return positionalAudio;
    },
    [getAudioListener, scale],
  );

  /* 音声コンテンツを読み込み */
  const setAudioBuffer = useCallback(
    async (
      content: ArMapContent,
      object: ThreeObject,
      audio: PositionalAudio,
    ): Promise<void> => {
      if (object.buffer == null) {
        const url = await getContentUrl(content);
        const audioLoader = new AudioLoader();
        const buffer = await audioLoader.loadAsync(url);
        object.buffer = buffer;
      }
      audio.setBuffer(object.buffer);
    },
    [getContentUrl],
  );

  /* 新規音声バッファを作成 */
  const createAudioBuffer = useCallback(
    async (content: ArMapContent, object: ThreeObject) => {
      if (!('mesh' in object)) return;

      const sound = createPositionalAudio(content, object.mesh);
      sounds.current.set(content.id, sound);
      if (content.fileId != null) {
        sound.name = content.fileId;
      }
      await setAudioBuffer(content, object, sound);
      sound.setLoop(true);

      sounds.current.set(content.id, sound);

      return sound;
    },
    [createPositionalAudio, setAudioBuffer],
  );

  /* 音声バッファを切り替え */
  const updateAudioBuffer = useCallback(
    async (
      content: ArMapContent,
      object: ThreeObject,
      sound: PositionalAudio,
    ) => {
      if (content.fileId != null) {
        sound.name = content.fileId;
      }
      await setAudioBuffer(content, object, sound);
    },
    [setAudioBuffer],
  );

  /* 音声バッファを切り替えて再生 */
  const resetAudio = useCallback(
    async (content: ArMapContent, object: ThreeObject) => {
      const sound = sounds.current.get(content.id);
      if (
        sound !== undefined &&
        sound.sourceType === 'buffer' &&
        sound.name !== content.fileId
      ) {
        await updateAudioBuffer(content, object, sound);
      }
    },
    [updateAudioBuffer],
  );

  /* 新規 PositionalAudio を作成 */
  const createVideoAudio = useCallback(
    (content: ArMapContent, object: ThreeObject, video: HTMLVideoElement) => {
      if (!('mesh' in object)) return;

      const sound = createPositionalAudio(content, object.mesh);
      sound.hasPlaybackControl = false;
      sound.setMediaElementSource(video);
      sounds.current.set(content.id, sound);

      return sound;
    },
    [createPositionalAudio],
  );

  /* 音声を再接続して更新 */
  const updateVideoAudio = useCallback(
    (content: ArMapContent, sound: PositionalAudio) => {
      if (content.fileId != null) {
        sound.name = content.fileId;
      }
      try {
        sound.disconnect();
      } catch {
        // connect していないものに disconnect するとエラーが出るが
        // connect 判定がないためエラー回避で対応
      }
      sound.connect();
    },
    [],
  );

  /* ビデオコンテンツの Mute 設定 */
  const setupVideoAudio = useCallback(
    (content: ArMapContent, object: ThreeObject, video: HTMLVideoElement) => {
      if (content.mute === undefined) return;

      const sound = sounds.current.get(content.id);

      // 新規 Video Audio 作成
      if (sound === undefined || sound.sourceType !== 'mediaNode') {
        return createVideoAudio(content, object, video);
      }

      // 既存の Video Audio を変更
      if (sound.name !== content.fileId) {
        updateVideoAudio(content, sound);
      }

      return sound;
    },
    [createVideoAudio, updateVideoAudio],
  );

  /* ビデオコンテンツの Mute 設定 */
  const setVideoMute = useCallback(
    (
      content: ArMapContent,
      object: ThreeObject,
      video: HTMLVideoElement,
      mute: boolean,
    ) => {
      if (content.mute === undefined) return;

      if (!mute) {
        const sound = setupVideoAudio(content, object, video);
        if (sound != null) {
          video.muted = false;
          sound.setVolume(
            content.parameters?.soundVolume ?? SOUND_VOLUME_DEFAULT,
          );
        }
      } else {
        const sound = sounds.current.get(content.id);
        if (sound != null) {
          sound.setVolume(0);
          video.muted = true;
        }
      }
    },
    [setupVideoAudio],
  );

  /* 音声コンテンツの Mute 設定 */
  const setupAudio = useCallback(
    async (content: ArMapContent, object: ThreeObject) => {
      if (content.mute === undefined) return;

      const sound = sounds.current.get(content.id);

      // 新規 Audio 作成
      if (sound === undefined || sound.sourceType !== 'buffer') {
        return await createAudioBuffer(content, object);
      }

      // Audio 切り替え
      if (sound.name !== content.fileId) {
        await updateAudioBuffer(content, object, sound);
      }

      return sound;
    },
    [createAudioBuffer, updateAudioBuffer],
  );

  const playAudio = useCallback(
    async (content: ArMapContent, object: ThreeObject) => {
      const sound = await setupAudio(content, object);

      // 再生中と読み込み中に mute になった場合は再生しない
      if (sound == null || sound.isPlaying || content.mute === true) return;
      sound.play();
    },
    [setupAudio],
  );

  const pauseAudio = useCallback((content: ArMapContent) => {
    const sound = sounds.current.get(content.id);
    if (sound?.isPlaying !== true) return;

    sound.pause();
  }, []);

  /* 音声コンテンツの Mute 設定 */
  const setAudioMute = useCallback(
    async (content: ArMapContent, object: ThreeObject, mute: boolean) => {
      if (content.mute === undefined) return;

      if (!mute) {
        await playAudio(content, object);
      } else {
        pauseAudio(content);
      }
    },
    [pauseAudio, playAudio],
  );

  /* 音量を更新 */
  const updateSoundVolume = useCallback(
    (content: ArMapContent) => {
      const sound = sounds.current.get(content.id);
      if (sound === undefined || content.parameters?.soundVolume == null) {
        return;
      }

      sound.setVolume(content.parameters.soundVolume);
    },
    [sounds],
  );

  /* 聞こえる範囲を更新 */
  const updateAudibleRange = useCallback(
    (content: ArMapContent) => {
      const sound = sounds.current.get(content.id);
      if (sound === undefined || content.parameters?.audibleRange == null) {
        return;
      }

      sound.setMaxDistance(content.parameters.audibleRange);
    },
    [sounds],
  );

  return {
    getAudio,
    deleteAudio,
    playSilence1s,
    playAudio,
    pauseAudio,
    resetAudio,
    setVideoMute,
    setAudioMute,
    updateSoundVolume,
    updateAudibleRange,
  };
}
