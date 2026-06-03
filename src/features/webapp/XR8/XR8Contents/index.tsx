'use client';
import {
  type JSX,
  useEffect,
  useState,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import { I18n } from 'aws-amplify/utils';
import type { Group, PerspectiveCamera, WebGLRenderer, Object3D } from 'three';
import type { MapType } from '@/API';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { MapVideoDisplay } from '@/components/MapVideoDisplay';
import { MuteToggleButton } from '@/components/MuteToggleButton';
import { WebappDebugMessage } from '@/components/WebappDebugMessage';
import { ChatbotDialog } from '@/features/webapp/ChatbotDialog';
import { MenuMain } from '@/features/webapp/MenuMain';
import { DEBUG_MODE } from '@/consts/webapp';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useErrorDialog } from '@/contexts/errorDialogContext';
import { useUser } from '@/contexts/userContext';
import { useWebapp } from '@/contexts/webAppContext';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';
import { useThreeContentsWebapp } from '@/hooks/useThreeContentsWebapp';
import type { ArMapContent, ChatParams } from '@/typesWebapp';
import { sameList } from '@/utils/compareWebapp';
import { CameraControl } from '@/utils/webappCameraControl';

type XR8ContentsProps = {
  mapRoot: Group; // マップ座標系のグループ
  mapType: MapType;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  isCastShadow?: boolean;
  isGetContents?: boolean;
};

export function XR8Contents({
  mapRoot,
  mapType,
  camera,
  renderer,
  isCastShadow = false,
  isGetContents = true,
}: XR8ContentsProps): JSX.Element {
  const { showErrorDialog } = useErrorDialog();
  const { getContentUrlByOidc, getGoogleMapSpotUrl, getGoogleMapRouteUrl } =
    useLazyOidcApi();

  const isMounted = useRef(false);
  const prevAllContents = useRef<ArMapContent[]>(undefined);
  const lastUpdate = useRef(performance.now());
  const [clickedContent, setClickedContent] = useState<ArMapContent>();
  const [isRenderComplete, setIsRenderComplete] = useState<boolean>(false);
  const [muteToggle, setMuteToggle] = useState<boolean>();
  const [cameraPosition, setCameraPosition] = useState(camera.position.clone());
  const [chatParams, setChatParams] = useState<
    ChatParams & { contentId: string }
  >();
  const { allContents, videos, getAllContents } = useWebapp();
  const { confirmOpenBrowser, onDisagree, onAgree, isDialogOpen, onClose } =
    useConfirmDialog();

  const [isChatOpen, setChatOpen] = useState(false);

  const { loginUser } = useUser();
  const { setEventActionNotifier, setVisibleContent, setIsNotify } =
    useArUseNotifier();

  const {
    updateContents,
    setVideoRef,
    animateContents,
    playSilence1s,
    setMute,
    processTouchEvent,
    processApproachEvent,
    processContentsInCameraView,
  } = useThreeContentsWebapp(
    mapRoot,
    camera,
    mapType,
    getContentUrlByOidc,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    {
      loginUser,
      isCastShadow,
    },
    {
      openBrowser: confirmOpenBrowser,
      openChat: (contentId: string, chatParams?: ChatParams) => {
        setChatParams({ ...chatParams, contentId });
        setChatOpen(true);
      },
      setVisibleContent,
      setEventActionNotifier,
    },
  );

  // カメラ操作
  const cameraControl = useMemo(
    () => new CameraControl(mapRoot, camera, renderer.domElement),
    [camera, renderer.domElement, mapRoot],
  );

  const render = useCallback(() => {
    animateContents();
    // camera 単体 を useEffect の hook [] に設定しても
    // 位置変化を検知しないため別途位置変化検知用の変数を用いる
    // Maximum update depth exceeded を避けるため 100ms ごとに実施
    const now = performance.now();
    if (now - lastUpdate.current > 100) {
      setCameraPosition((prev) =>
        camera.position.equals(prev) ? prev : camera.position.clone(),
      );
      lastUpdate.current = now;
    }

    requestAnimationFrame(render);
  }, [animateContents, camera.position]);

  /* クリックされたコンテンツを設定 */
  const setClicked = useCallback(
    (object: Object3D) => {
      if (allContents == null) return;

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

      if (content != null) {
        setClickedContent(content);
      }
    },
    [allContents],
  );

  useEffect(() => {
    if (isMounted.current) return;

    if (isGetContents) {
      // コンテンツ一覧取得
      getAllContents().catch((error: unknown) => {
        if (error instanceof Error) {
          showErrorDialog('ListContentsError', error.message);
        }
      });
    }

    render();
    isMounted.current = true;
  }, [getAllContents, isGetContents, render, showErrorDialog]);

  // コンテンツ一覧の更新
  useEffect(() => {
    if (allContents == null || sameList(prevAllContents.current, allContents)) {
      return;
    }

    updateContents(prevAllContents.current, allContents, {
      showAudioImage: DEBUG_MODE,
    })
      .then((_result) => {
        if (allContents.length === 0) {
          setIsRenderComplete(false);
          setMuteToggle(undefined);
        } else {
          setIsRenderComplete(true);
        }
      })
      .catch((error: unknown) => {
        console.error(error);
      });
  }, [allContents, updateContents]);

  /* 前のコンテンツ一覧を保持 */
  useEffect(() => {
    prevAllContents.current = allContents;
  }, [allContents]);

  useEffect(() => {
    cameraControl.addEventListener();

    return () => {
      cameraControl.removeEventListener();
    };
  }, [cameraControl]);

  /* クリックイベントを設定 */
  useEffect(() => {
    cameraControl.setSingleTouchEvent(setClicked);
  }, [cameraControl, setClicked]);

  // タップコンテンツアクション実行
  useEffect(() => {
    if (clickedContent == null) return;

    processTouchEvent(clickedContent).catch((error: unknown) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });

    setClickedContent(undefined);
  }, [clickedContent, processTouchEvent, showErrorDialog]);

  useEffect(() => {
    if (allContents == null || !isRenderComplete || muteToggle != null) return;

    setMuteToggle(true);
  }, [allContents, isRenderComplete, muteToggle]);

  useEffect(() => {
    if (allContents == null || !isRenderComplete || muteToggle == null) return;

    // ダミーを再生することで準備する
    if (!muteToggle) {
      playSilence1s();
    }

    allContents.forEach((content: ArMapContent) => {
      setMute(content, true, muteToggle).catch((error: unknown) => {
        console.error(error);
      });
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps -- muteToggle を切り替えた時のみ動かしたいので allContents を外す
  }, [muteToggle, isRenderComplete, setMute, playSilence1s]);

  useEffect(() => {
    if (allContents == null || !isRenderComplete) return;

    processApproachEvent(allContents, camera).catch((error: unknown) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });
    processContentsInCameraView(allContents, camera).catch((error: unknown) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });
  }, [
    allContents,
    camera,
    cameraPosition,
    isRenderComplete,
    processApproachEvent,
    processContentsInCameraView,
    showErrorDialog,
  ]);

  // Three.js のクリーンアップ
  const cleanupThree = useCallback(async () => {
    // Threejs のシーン内のコンテンツオブジェクトをすべて削除
    await updateContents(allContents, []);

    // XR8 セッションを停止
    if (typeof window !== 'undefined' && window.XR8 !== undefined) {
      window.XR8.stop();
    }
    // レンダラーの破棄
    renderer.dispose();
    const scene = mapRoot.parent;
    if (scene != null) {
      scene.remove(mapRoot);
      scene.clear();
    }
  }, [allContents, mapRoot, renderer, updateContents]);

  useEffect(() => {
    setIsNotify(true);
  }, [setIsNotify]);

  return (
    <>
      <MenuMain cleanupThree={cleanupThree} />
      {DEBUG_MODE && (
        <WebappDebugMessage
          position={camera.position}
          rotation={camera.rotation}
        />
      )}
      <MuteToggleButton
        mute={muteToggle}
        onClick={() => {
          setMuteToggle((prev) => (prev == null ? true : !prev));
        }}
      />
      {videos.map((content) => (
        <MapVideoDisplay
          key={content.id}
          ref={(node) => {
            setVideoRef(content, node).catch((error: unknown) => {
              console.error(error);
            });
          }}
        />
      ))}

      <ConfirmDialog
        id="alert-dialog"
        description={I18n.get('ConfirmBrowser') as string}
        disagreeLabel={I18n.get('Cancel') as string}
        onDisagree={onDisagree}
        agreeLabel={I18n.get('OK') as string}
        onAgree={onAgree}
        open={isDialogOpen}
        onClose={onClose}
      />
      {isChatOpen && (
        <ChatbotDialog
          onChatClose={() => {
            setChatOpen(false);
          }}
          contentId={chatParams?.contentId}
          chatParams={chatParams}
        />
      )}
    </>
  );
}
