/* eslint-disable max-lines -- TODO: refactor */
import { useRef, useCallback } from 'react';
import { I18n } from 'aws-amplify/utils';
import type { Scene, PerspectiveCamera, Group } from 'three';
import { type Content, ContentType, MapType } from '@/API';
import { useThreeContentsWebappAnimation } from './useThreeContentsWebappAnimation';
import { IMAGE_SOUND_ON } from '@/consts/webapp';
import { useErrorDialog } from '@/contexts/errorDialogContext';
import { useThreeContentsWebappAudio } from '@/hooks//useThreeContentsWebappAudio';
import { useThreeContentsWebappBehavior } from '@/hooks/useThreeContentsWebappBehavior';
import {
  type ThreeObject,
  type ArMapContent,
  UserEvent,
  type ThreeContentsOptionFunctions,
  type ThreeContentsOptions,
} from '@/typesWebapp';
import { sameObject, sameList, waitForKey } from '@/utils/compareWebapp';
import { contentIsNew, pointVisibleCheck } from '@/utils/contentUtilWebapp';
import {
  deleteObject,
  loadImage,
  loadModel,
  loadVideo,
  setTransform,
  loadInvisiblePlane,
  applyBillboard,
  addLegLine,
} from '@/utils/threeApiWebapp';

export interface AddContentParams {
  enableEventAction?: boolean;
  hasVideo?: boolean;
  showAudioImage?: boolean;
}

export interface UpdateContentsParams {
  enableEventAction?: boolean;
  showAudioImage?: boolean;
}

type ThreeHook = {
  getObject: (id: string) => ThreeObject | undefined;
  deleteContent: (content: ArMapContent) => void;
  addContent: (
    content: ArMapContent,
    params?: AddContentParams,
  ) => Promise<void>;
  updateContents: (
    prevAllContents: ArMapContent[] | undefined,
    nextAllContents: ArMapContent[] | undefined,
    params?: UpdateContentsParams,
  ) => Promise<void>;
  setVideoRef: (
    content: ArMapContent,
    video: HTMLVideoElement | null,
    enableEventAction?: boolean,
  ) => Promise<void>;
  playSilence1s: () => void;
  setMute: (
    content: ArMapContent,
    useParameter: boolean,
    mute?: boolean,
  ) => Promise<void>;
  getMute: (content: ArMapContent) => boolean | undefined;
  updateModelAnimation: (content: ArMapContent) => void;
  updateSoundVolume: (content: ArMapContent) => void;
  updateAudibleRange: (content: ArMapContent) => void;
  animateContents: () => void;
  processTouchEvent: (content: ArMapContent) => Promise<void>;
  processApproachEvent: (
    contents: ArMapContent[],
    camera: PerspectiveCamera,
    scale?: number,
  ) => Promise<void>;
  processContentsInCameraView: (
    contents: ArMapContent[],
    camera: PerspectiveCamera,
  ) => Promise<void>;
  showContent: (contentId: string) => Promise<void>;
  hideContent: (contentId: string) => void;
};

// eslint-disable-next-line @typescript-eslint/max-params -- TODO: refactor
export function useThreeContentsWebapp(
  scene: Scene | Group,
  camera: PerspectiveCamera,
  mapType: MapType | undefined,
  getContentUrl: (content: ArMapContent | Content) => Promise<string>,
  getGoogleMapSpotUrl: (spotId: string) => Promise<string | null | undefined>,
  getGoogleMapRouteUrl: (
    origin: string,
    destination: string,
  ) => Promise<string | null | undefined>,
  options: ThreeContentsOptions,
  optionFunctions: ThreeContentsOptionFunctions,
): ThreeHook {
  const { showErrorDialog } = useErrorDialog();

  const videoRefs = useRef(new Map<string, HTMLVideoElement>());
  const contentObjects = useRef(new Map<string, ThreeObject>()); // 描画したコンテンツ一覧
  const contentsToDelete = useRef(new Set<string>()); // 削除対象のコンテンツセット
  const contentsToSwitch = useRef(new Set<string>()); // 切り替え対象のコンテンツセット

  const {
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
  } = useThreeContentsWebappAudio(camera, getContentUrl, options.scale);

  const {
    setModelAnimation,
    deleteMixer,
    playModelAnimation,
    animateContents,
  } = useThreeContentsWebappAnimation();

  const getObject = useCallback(
    (id: string) => contentObjects.current.get(id),
    [contentObjects],
  );

  const setContentsToSwitch = useCallback((contentId: string) => {
    contentsToSwitch.current.add(contentId);
  }, []);

  const isContentToSwitch = useCallback((contentId: string): boolean => {
    if (contentsToSwitch.current.has(contentId)) {
      contentsToSwitch.current.delete(contentId);

      return true;
    }

    return false;
  }, []);

  // アニメーション処理拡張（ラッパー関数）
  const animateContentsWithBillboard = useCallback(() => {
    // アニメーション処理を実行
    animateContents();

    // ビルボード処理を実行
    contentObjects.current.forEach((object) => {
      if (
        object.content.parameters?.lookAtCamera === true &&
        'mesh' in object
      ) {
        applyBillboard(object.mesh, camera);
      }
    });
  }, [animateContents, camera]);

  const playVideo = useCallback(async (content: ArMapContent) => {
    const video = videoRefs.current.get(content.id);
    if (video == null || (!video.paused && !video.ended)) return;

    try {
      await video.play();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        // play 中に pause が実行された場合
      } else {
        if (error instanceof Error) {
          throw error;
        } else {
          throw new Error("Can't play video: Unknown Error");
        }
      }
    }
  }, []);

  const pauseVideo = useCallback((content: ArMapContent) => {
    const video = videoRefs.current.get(content.id);
    if (video == null || video.paused || video.ended) return;

    video.pause();
  }, []);

  // ----------------------------------------------------------------
  // ここから behavior 設定
  // ----------------------------------------------------------------
  const {
    getEventActions,
    showContent,
    hideContent,
    objectLoginAction,
    objectFaceAction,
    objectAvertAction,
    objectApproachLeaveAction,
    objectTouchAction,
  } = useThreeContentsWebappBehavior(
    playModelAnimation,
    playVideo,
    pauseVideo,
    playAudio,
    pauseAudio,
    getObject,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    setContentsToSwitch,
    optionFunctions,
    options.loginUser,
  );

  const processApproachEvent = useCallback(
    async (contents: ArMapContent[], camera: PerspectiveCamera, scale = 1) => {
      if (options.disableAction === true) return;

      const cameraPosition = camera.position.clone();
      for (const content of contents) {
        const object = contentObjects.current.get(content.id);
        if (object == null) continue;

        await objectApproachLeaveAction(object, cameraPosition, scale);
      }
    },
    [objectApproachLeaveAction, options.disableAction],
  );

  const processTouchEvent = useCallback(
    async (content: ArMapContent) => {
      if (options.disableAction === true) return;

      const object = contentObjects.current.get(content.id);
      if (object == null) return;

      await objectTouchAction(object);
    },
    [objectTouchAction, options.disableAction],
  );

  // ----------------------------------------------------------------
  // ここまで behavior 設定
  // ----------------------------------------------------------------

  /* コンテンツの削除 */
  const deleteContent = useCallback(
    (content: ArMapContent) => {
      const object = contentObjects.current.get(content.id);
      if (object == null) {
        if (!contentIsNew(content)) {
          // まだ表示されていないため、削除対象であることを残す
          contentsToDelete.current.add(content.id);
        }

        return;
      }

      deleteAudio(content);
      deleteMixer(content);

      deleteObject(scene, object);
      contentObjects.current.delete(content.id);
    },
    [deleteAudio, deleteMixer, scene],
  );

  /* コンテンツが削除対象か */
  const isContentToDelete = useCallback((content: ArMapContent): boolean => {
    if (contentsToDelete.current.has(content.id)) {
      contentsToDelete.current.delete(content.id);

      return true;
    }

    return false;
  }, []);

  const calcLineLengthGeospatial = useCallback(
    (object: ThreeObject, content: ArMapContent): number => {
      if (!('mesh' in object) || content.coordinates == null) return 0;

      const geoidHeight = content.coordinates.geoidHeight ?? 0;
      const elevation = content.coordinates.elevation ?? 0;

      return object.mesh.position.y - (geoidHeight + elevation);
    },
    [],
  );

  const setupHasLeg = useCallback(
    (object: ThreeObject, content: ArMapContent): void => {
      if (!('mesh' in object)) return;

      const lineLength = calcLineLengthGeospatial(object, content);
      // 線分を描画
      addLegLine(object.mesh, lineLength);
    },
    [calcLineLengthGeospatial],
  );

  const deleteIfNeed = useCallback(
    (content: ArMapContent, object: ThreeObject) => {
      if (
        contentObjects.current.has(content.id) ||
        isContentToDelete(content)
      ) {
        deleteObject(scene, object);

        return true;
      }

      return false;
    },
    [scene, isContentToDelete],
  );

  const hideIfNeed = useCallback(
    (content: ArMapContent, object: ThreeObject) => {
      if (
        !content.visible ||
        (content.isSwitchTarget && !isContentToSwitch(content.id))
      ) {
        hideContent(object);
      }
    },
    [hideContent, isContentToSwitch],
  );

  /* 画像コンテンツの追加 */
  const addSceneImage = useCallback(
    async (
      content: ArMapContent,
      enableEventAction: boolean,
    ): Promise<ThreeObject | undefined> => {
      const url = await getContentUrl(content);
      const { mesh, geometry, material, texture } = await loadImage(
        url,
        options.isCastShadow,
        options.hasWireframe,
      );
      const object: ThreeObject = {
        content,
        mesh,
        geometry,
        material,
        texture,
      };

      // すでに存在する or 削除対象になっている
      if (deleteIfNeed(content, object)) {
        return;
      }

      setTransform(content, object);
      if ('mesh' in object) {
        scene.add(object.mesh);
        contentObjects.current.set(content.id, object);

        // 画像の中心下部から線分を描画
        if (
          mapType === MapType.GEOSPATIAL &&
          content.parameters?.hasLeg === true
        ) {
          setupHasLeg(object, content);
        }
      }

      // 起動時表示設定
      if (enableEventAction) {
        hideIfNeed(content, object);
      }

      return object;
    },
    [
      getContentUrl,
      options.isCastShadow,
      options.hasWireframe,
      deleteIfNeed,
      scene,
      mapType,
      setupHasLeg,
      hideIfNeed,
    ],
  );

  /* 動画コンテンツの追加 */
  const addSceneVideo = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    async (
      content: ArMapContent,
      enableEventAction: boolean,
    ): Promise<ThreeObject | undefined> => {
      let video: HTMLVideoElement | undefined = undefined;
      try {
        video = await waitForKey<HTMLVideoElement>(
          videoRefs.current,
          content.id,
        );
      } catch (error) {
        console.error(error);

        return;
      }

      const url = await getContentUrl(content);
      const { mesh, geometry, material, texture } = loadVideo(
        video,
        options.isCastShadow,
        options.hasWireframe,
      );
      const object: ThreeObject = {
        content,
        mesh,
        geometry,
        material,
        texture,
      };

      // すでに存在する or 削除対象になっている
      if (deleteIfNeed(content, object)) {
        return;
      }

      setTransform(content, object);
      if ('mesh' in object) {
        scene.add(object.mesh);
        contentObjects.current.set(content.id, object);
        // Audio がすでに存在したら Mesh に追加
        const sound = getAudio(content);
        if (sound !== undefined) {
          object.mesh.add(sound);
        }
      }

      // 動画像の中心下部から線分を描画
      if (
        mapType === MapType.GEOSPATIAL &&
        content.parameters?.hasLeg === true
      ) {
        setupHasLeg(object, content);
      }

      video.src = url;
      video.load();

      // 起動時表示設定
      if (enableEventAction) {
        hideIfNeed(content, object);
      }

      // 起動時・切り替え時自動再生
      if (!enableEventAction || content.willPlay !== false) {
        await playVideo(content);
        if (content.mute != null) {
          setVideoMute(content, object, video, content.mute);
        }
      }

      return object;
    },
    [
      getContentUrl,
      options.isCastShadow,
      options.hasWireframe,
      deleteIfNeed,
      mapType,
      scene,
      getAudio,
      setupHasLeg,
      hideIfNeed,
      playVideo,
      setVideoMute,
    ],
  );

  const waitAddContent = useCallback(
    async (content: ArMapContent): Promise<ThreeObject> =>
      await waitForKey<ThreeObject>(contentObjects.current, content.id),
    [],
  );

  /* Video Element が追加された時の処理 */
  const setVideoRef = useCallback(
    async (
      content: ArMapContent,
      video: HTMLVideoElement | null,
      enableEventAction = true,
    ) => {
      const prevVideo = videoRefs.current.get(content.id);
      if (
        content.type !== ContentType.VIDEO ||
        video == null ||
        prevVideo === video
      ) {
        return;
      }

      videoRefs.current.set(content.id, video);
      // videoRef の追加が addContent の後に来ることがあったので、ここでシーンに追加
      try {
        await addSceneVideo(content, enableEventAction);
      } catch (error) {
        if (error instanceof DOMException) {
          showErrorDialog(
            'AddSceneVideoError',
            `${content.fileName}: ${error.message}`,
          );
        }
      }
    },
    [addSceneVideo, showErrorDialog],
  );

  /* 音声コンテンツの追加 */
  const addSceneAudio = useCallback(
    async (
      content: ArMapContent,
      enableEventAction: boolean,
      showAudioImage: boolean,
    ): Promise<ThreeObject | undefined> => {
      let object: ThreeObject | undefined = undefined;
      if (showAudioImage) {
        const { mesh, geometry, material, texture } = await loadImage(
          IMAGE_SOUND_ON,
          options.isCastShadow,
          options.hasWireframe,
        );
        object = {
          content,
          mesh,
          geometry,
          material,
          texture,
        };
      } else {
        const { mesh, geometry, material } = loadInvisiblePlane();
        object = {
          content,
          mesh,
          geometry,
          material,
        };
      }

      // すでに存在する or 削除対象になっている
      if (deleteIfNeed(content, object)) {
        return;
      }

      setTransform(content, object);
      if ('mesh' in object) {
        scene.add(object.mesh);
        contentObjects.current.set(content.id, object);
        // Audio がすでに存在したら Mesh に追加
        const sound = getAudio(content);
        if (sound !== undefined) {
          object.mesh.add(sound);
          await resetAudio(content, object);
        }
      }

      // 起動時表示設定
      if (enableEventAction) {
        hideIfNeed(content, object);
      }

      return object;
    },
    [
      deleteIfNeed,
      options.isCastShadow,
      options.hasWireframe,
      scene,
      getAudio,
      resetAudio,
      hideIfNeed,
    ],
  );

  /* 3D モデルコンテンツの追加 */
  const addSceneModel = useCallback(
    async (
      content: ArMapContent,
      enableEventAction: boolean,
    ): Promise<ThreeObject | undefined> => {
      const url = await getContentUrl(content);
      const { group, animations } = await loadModel(
        url,
        false,
        options.isCastShadow,
      );

      const object: ThreeObject = {
        content,
        group,
        animations,
      };

      // すでに存在する or 削除対象になっている
      if (deleteIfNeed(content, object)) {
        return;
      }

      // パラメータを設定して、シーンに追加
      setTransform(content, object);

      if ('group' in object) {
        scene.add(object.group);
        setModelAnimation(content, object);
        contentObjects.current.set(content.id, object);
      }
      object.content = content;

      if (enableEventAction) {
        hideIfNeed(content, object);
      }

      return object;
    },
    [
      getContentUrl,
      options.isCastShadow,
      deleteIfNeed,
      scene,
      setModelAnimation,
      hideIfNeed,
    ],
  );

  /* コンテンツの追加 */
  const addContent = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    async (content: ArMapContent, params?: AddContentParams) => {
      const {
        enableEventAction = true,
        hasVideo = false,
        showAudioImage = false,
      } = params ?? {};
      let object: ThreeObject | undefined = undefined;

      switch (content.type) {
        case ContentType.IMAGE:
          try {
            object = await addSceneImage(content, enableEventAction);
          } catch (error) {
            if (error instanceof Event) {
              showErrorDialog(
                'AddSceneImageError',
                `${content.fileName}: ${I18n.get('FailedToDisplay')}`,
              );
            }
          }
          break;
        case ContentType.VIDEO:
          if (!hasVideo) {
            // setVideoRef からコンテンツが作られるため、作成されるのを待つだけ
            object = await waitAddContent(content);
          } else {
            // video Elements ができている場合は、作成する
            try {
              object = await addSceneVideo(content, enableEventAction);
            } catch (error) {
              if (error instanceof DOMException) {
                showErrorDialog(
                  'AddSceneVideoError',
                  `${content.fileName}: ${error.message}`,
                );
              }
            }
          }
          break;
        case ContentType.AUDIO:
          try {
            object = await addSceneAudio(
              content,
              enableEventAction,
              showAudioImage,
            );
          } catch (error) {
            if (error instanceof DOMException) {
              showErrorDialog(
                'AddSceneAudioError',
                `${content.fileName}: ${error.message}`,
              );
            }
          }
          break;
        case ContentType.MODEL:
          try {
            object = await addSceneModel(content, enableEventAction);
          } catch (error) {
            if (error instanceof Error) {
              showErrorDialog(
                'AddSceneModelError',
                `${content.fileName}: ${error.message}`,
              );
            }
          }
          break;
        case undefined:
          break;
      }

      if (object == null) return;

      // アクションの追加
      if (enableEventAction && content.actions != null) {
        const behavior = getEventActions(content.actions);
        object.behavior = behavior;
      }

      // 視界に入っているか初期値設定
      object.isInCameraView ??= false;

      // レンダリング前ログインアクション実行処理
      if (
        enableEventAction &&
        content.actions != null &&
        Object.values(content.actions).some(
          (action) => action.userEvent === UserEvent.Login,
        )
      ) {
        await objectLoginAction(object);
      }
    },
    [
      showErrorDialog,
      addSceneImage,
      waitAddContent,
      addSceneVideo,
      addSceneAudio,
      addSceneModel,
      getEventActions,
      objectLoginAction,
    ],
  );

  /* マップに存在しないコンテンツを全て削除 */
  const deleteOldContents = useCallback(
    (prevAllContents: ArMapContent[], nextAllContents: ArMapContent[]) => {
      const oldContents = prevAllContents.filter(
        (threeContent) =>
          !nextAllContents.some((content) => content.id === threeContent.id),
      );
      for (const content of oldContents) {
        deleteContent(content);
      }
    },
    [deleteContent],
  );

  /* 描画していないコンテンツを全て追加 */
  const createNewContents = useCallback(
    async (
      prevAllContents: ArMapContent[],
      nextAllContents: ArMapContent[],
      enableEventAction: boolean,
      showAudioImage = false,
    ) => {
      const newContents = nextAllContents.filter(
        (content) =>
          !prevAllContents.some(
            (threeContent) => threeContent.id === content.id,
          ),
      );

      const promises: Array<Promise<void>> = [];
      for (const content of newContents) {
        promises.push(
          addContent(content, {
            enableEventAction,
            hasVideo: false,
            showAudioImage,
          }),
        );
      }

      await Promise.all(promises);
    },
    [addContent],
  );

  /* パラメータ変更があったコンテンツを全て更新 */
  const updateOldContents = useCallback(
    async (
      prevAllContents: ArMapContent[],
      nextAllContents: ArMapContent[],
      enableEventAction: boolean,
      showAudioImage = false,
    ) => {
      const targetContents = nextAllContents.filter((content) =>
        prevAllContents.some((threeContent) => threeContent.id === content.id),
      );
      if (targetContents.length === 0) return;

      const oldContents = targetContents.filter(
        (targetContent) =>
          !prevAllContents.some((threeContent) =>
            sameObject<ArMapContent>(targetContent, threeContent),
          ),
      );

      const promises: Array<Promise<void>> = [];
      for (const content of oldContents) {
        const promise = async () => {
          deleteContent(content);
          await addContent(content, {
            enableEventAction,
            hasVideo: true,
            showAudioImage,
          });
        };
        promises.push(promise());
      }
      await Promise.all(promises);
    },
    [addContent, deleteContent],
  );

  /* コンテンツ一覧の変更を反映 */
  const updateContents = useCallback(
    async (
      prevAllContents: ArMapContent[] | undefined = [],
      nextAllContents: ArMapContent[] | undefined = [],
      params?: UpdateContentsParams,
    ) => {
      const { enableEventAction = true, showAudioImage = false } = params ?? {};

      if (sameList<ArMapContent>(prevAllContents, nextAllContents)) return;

      deleteOldContents(prevAllContents, nextAllContents);
      await createNewContents(
        prevAllContents,
        nextAllContents,
        enableEventAction,
        showAudioImage,
      );
      await updateOldContents(
        prevAllContents,
        nextAllContents,
        enableEventAction,
        showAudioImage,
      );
    },
    [deleteOldContents, createNewContents, updateOldContents],
  );

  /* Mute 設定 */
  const setMute = useCallback(
    async (content: ArMapContent, useParameter: boolean, mute?: boolean) => {
      if (mute != null) {
        content.mute = mute;
      }
      if (content.mute === undefined) return;

      const object = contentObjects.current.get(content.id);
      if (object == null) return;

      if (content.type === ContentType.VIDEO) {
        const video = videoRefs.current.get(content.id);
        if (video == null) return;

        setVideoMute(content, object, video, content.mute);
      } else if (content.type === ContentType.AUDIO) {
        let audioMute = content.mute;
        if (useParameter && content.willPlay !== true) {
          audioMute = true;
        }
        await setAudioMute(content, object, audioMute);
      }
    },
    [setAudioMute, setVideoMute],
  );

  const getMute = useCallback(
    (content: ArMapContent): boolean | undefined => {
      if (
        content.type !== ContentType.VIDEO &&
        content.type !== ContentType.AUDIO
      ) {
        return undefined;
      }

      if (content.type === ContentType.VIDEO) {
        const video = videoRefs.current.get(content.id);
        if (video == null) {
          return undefined;
        }

        return video.muted;
      }

      // ContentType.AUDIO
      const sound = getAudio(content);
      if (sound !== undefined) {
        return !sound.isPlaying;
      }

      const object = contentObjects.current.get(content.id);
      if (object != null) {
        return true;
      }

      return undefined;
    },
    [getAudio],
  );

  /* アニメーションを更新 */
  const updateModelAnimation = useCallback(
    (content: ArMapContent) => {
      const object = contentObjects.current.get(content.id);
      if (object == null) return;

      if ('group' in object) {
        setModelAnimation(content, object);
        contentObjects.current.set(content.id, object);
      }
    },
    [contentObjects, setModelAnimation],
  );

  // ----------------------------------------------------------------
  // 通知処理
  // ----------------------------------------------------------------

  // カメラに最も近いコンテンツを取得
  const findClosestContent = useCallback(
    (
      contents: ArMapContent[],
      camera: PerspectiveCamera,
    ): ArMapContent | undefined => {
      let minDistance = Number.MAX_VALUE;
      let closestContent: ArMapContent | undefined = undefined;
      for (const content of contents) {
        const distance = camera.position.distanceTo(content.transform.position);
        if (distance < minDistance) {
          minDistance = distance;
          closestContent = content;
        }
      }

      if (closestContent != null) {
        return closestContent;
      }
    },
    [],
  );

  const findAndSetVisibleContent = useCallback(
    (cameraVisibleContents: ArMapContent[]) => {
      // カメラに映っているコンテンツから最も近いコンテンツを取得
      const closestContent = findClosestContent(cameraVisibleContents, camera);
      if (closestContent != null) {
        optionFunctions.setVisibleContent?.(closestContent);
      }
    },
    [findClosestContent, camera, optionFunctions],
  );

  const processContentsInCameraView = useCallback(
    async (contents: ArMapContent[], camera: PerspectiveCamera) => {
      const cameraVisibleContents: ArMapContent[] = [];

      for (const content of contents) {
        const object = contentObjects.current.get(content.id);
        if (object == null) continue;

        if (pointVisibleCheck(object, camera)) {
          if (content.visible) {
            cameraVisibleContents.push(content);
          }

          if (object.isInCameraView !== true) {
            if (options.disableAction === true) continue;

            // コンテンツの方を向くアクション
            await objectFaceAction(object);
            object.isInCameraView = true;
          }
        } else {
          if (object.isInCameraView !== false) {
            if (options.disableAction === true) continue;

            // コンテンツの方を背くアクション
            await objectAvertAction(object);
            object.isInCameraView = false;
          }
        }
      }

      // カメラに映っているコンテンツから最も近いコンテンツを取得設定
      findAndSetVisibleContent(cameraVisibleContents);
    },
    [
      options.disableAction,
      findAndSetVisibleContent,
      objectAvertAction,
      objectFaceAction,
    ],
  );

  const showContentObject = useCallback(
    async (contentId: string) => {
      const object = contentObjects.current.get(contentId);
      if (object == null) return;
      await showContent(object);
    },
    [showContent],
  );

  const hideContentObject = useCallback(
    (contentId: string) => {
      const object = contentObjects.current.get(contentId);
      if (object == null) return;
      hideContent(object);
    },
    [hideContent],
  );

  return {
    getObject,
    deleteContent,
    addContent,
    updateContents,
    setVideoRef,
    playSilence1s,
    setMute,
    getMute,
    updateModelAnimation,
    updateSoundVolume,
    updateAudibleRange,
    animateContents: animateContentsWithBillboard,
    processTouchEvent,
    processApproachEvent,
    processContentsInCameraView,
    showContent: showContentObject,
    hideContent: hideContentObject,
  };
}
