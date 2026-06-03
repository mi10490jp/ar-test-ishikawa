'use client';
import { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { I18n } from 'aws-amplify/utils';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  AmbientLight,
  DirectionalLight,
} from 'three';
import { BackDrop } from '@/components/BackDrop';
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
import { useArjsMarker } from '@/hooks/useArjsMarker';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';
import { useThreeContentsWebapp } from '@/hooks/useThreeContentsWebapp';
import { sameList } from '@/utils/compareWebapp';
import { CameraControl } from '@/utils/webappCameraControl';

export const ArThree = ({ map }) => {
  const { showErrorDialog } = useErrorDialog();
  const {
    getContentUrlByOidc,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    getMapMarkerUrl,
  } = useLazyOidcApi();

  const isMounted = useRef(false);
  const divRef = useRef(null);
  const prevAllContents = useRef();
  const [clickedContent, setClickedContent] = useState();
  const [isChatOpen, setChatOpen] = useState(false);
  const [isRenderComplete, setIsRenderComplete] = useState(false);
  const [muteToggle, setMuteToggle] = useState();
  const [chatParams, setChatParams] = useState();
  const scene = useMemo(() => new Scene(), []);
  const camera = useMemo(() => new PerspectiveCamera(), []);
  const renderer = useMemo(
    () => new WebGLRenderer({ antialias: true, alpha: true }),
    [],
  );

  const {
    initArjs,
    renderArjs,
    domElement,
    markerLoaded,
    markerFound,
    contentsRoot,
    transform,
    scale,
  } = useArjsMarker(map, scene, camera, renderer, getMapMarkerUrl);

  // カメラ操作
  const cameraControl = useMemo(
    () => new CameraControl(contentsRoot, camera, renderer.domElement),
    [camera, renderer.domElement, contentsRoot],
  );

  const { allContents, videos, getAllContents, clearAllContents } = useWebapp();

  const { confirmOpenBrowser, onDisagree, onAgree, isDialogOpen, onClose } =
    useConfirmDialog();

  const { loginUser } = useUser();
  const {
    setEventActionNotifier,
    setVisibleContent,
    setImageNotifier,
    setIsNotify,
  } = useArUseNotifier();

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
    contentsRoot,
    camera,
    map.type,
    getContentUrlByOidc,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    {
      loginUser,
      scale,
    },
    {
      openBrowser: confirmOpenBrowser,
      openChat: (contentId, chatParams) => {
        setChatParams({ contentId, ...chatParams });
        setChatOpen(true);
      },
      setVisibleContent,
      setEventActionNotifier,
    },
  );

  /* クリックされたコンテンツを設定 */
  const setClicked = useCallback(
    (object) => {
      if (allContents == null) return;

      const content = allContents.find((threeContent) => {
        let currentObject = object;
        // 3D モデルの場合階層的に Object が入っているので parent を探す
        while (currentObject != null && currentObject.type !== 'Scene') {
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

  const initScene = useCallback(() => {
    scene.add(camera);

    const ambientLight = new AmbientLight(0xffffff);
    scene.add(ambientLight);

    const dirLight = new DirectionalLight(0xffffff);
    dirLight.position.set(-1e5, 1e5, 0);
    scene.add(dirLight);
  }, [camera, scene]);

  const render = useCallback(() => {
    requestAnimationFrame(render);

    animateContents();
    renderer.render(scene, camera);

    renderArjs();
  }, [animateContents, renderArjs, renderer, scene, camera]);

  useEffect(() => {
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(new Color('lightgrey'), 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }, [renderer]);

  useEffect(() => {
    const div = divRef.current;
    if (div == null) return;

    div.appendChild(renderer.domElement);

    return () => {
      div.removeChild(renderer.domElement);
    };
  }, [renderer.domElement]);

  useEffect(() => {
    if (isMounted.current) return;

    initScene();
    initArjs(divRef.current);

    render();
    isMounted.current = true;
  }, [initArjs, initScene, render]);

  useEffect(() => {
    if (markerFound) {
      // コンテンツ一覧取得
      getAllContents().catch((error) => {
        if (error instanceof Error) {
          showErrorDialog('ListContentsError', error.message);
        }
      });
    } else {
      clearAllContents();
    }
  }, [clearAllContents, getAllContents, markerFound, showErrorDialog]);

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
      .catch((error) => {
        console.error(error);
      });
  }, [allContents, updateContents]);

  /* イベントリスナーを設定 */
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

  // タップイベントを実施
  useEffect(() => {
    if (clickedContent == null) return;

    processTouchEvent(clickedContent).catch((error) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });
    setClickedContent(undefined);
  }, [clickedContent, processTouchEvent, showErrorDialog]);

  // Mute ボタン初期化
  useEffect(() => {
    if (allContents == null || !isRenderComplete || muteToggle != null) return;

    setMuteToggle(true);
  }, [allContents, isRenderComplete, muteToggle]);

  // Mute ボタン OFF/ON
  useEffect(() => {
    if (allContents == null || !isRenderComplete || muteToggle == null) return;

    // ダミーを再生することで準備する
    if (muteToggle === false) {
      playSilence1s();
    }

    allContents.forEach((content) => {
      setMute(content, true, muteToggle).catch((error) => {
        console.error(error);
      });
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps -- muteToggle を切り替えた時のみ動かしたいので allContents を外す
  }, [muteToggle, isRenderComplete, setMute, playSilence1s]);

  useEffect(() => {
    if (allContents == null || !isRenderComplete) return;

    processApproachEvent(allContents, camera, scale).catch((error) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });
    processContentsInCameraView(allContents, camera).catch((error) => {
      if (error instanceof Error) {
        showErrorDialog('ContentActionError', error.message);
      }
    });
  }, [
    allContents,
    camera,
    transform,
    isRenderComplete,
    processApproachEvent,
    processContentsInCameraView,
    scale,
    showErrorDialog,
  ]);

  /* 前のコンテンツ一覧を保持 */
  useEffect(() => {
    prevAllContents.current = allContents;
  }, [allContents]);

  // Three.js のクリーンアップ
  const cleanupThree = useCallback(async () => {
    // Threejs のシーン内のコンテンツオブジェクトをすべて削除
    await updateContents(allContents, []);
    renderer.dispose();
    scene.clear();
  }, [allContents, renderer, scene, updateContents]);

  /* 通知設定 */
  useEffect(() => {
    if (markerFound) {
      setImageNotifier('Tracking');
    } else {
      setImageNotifier('None');
    }
  }, [markerFound, setImageNotifier]);

  useEffect(() => {
    setIsNotify(true);
  }, [setIsNotify]);

  return (
    <>
      <MenuMain cleanupThree={cleanupThree} />

      {!markerLoaded && <BackDrop message={I18n.get('LoadingMarker')} />}

      {DEBUG_MODE && (
        <WebappDebugMessage
          position={transform.position}
          rotation={transform.rotation}
          width={domElement?.videoWidth}
          height={domElement?.videoHeight}
        />
      )}

      <MuteToggleButton
        mute={muteToggle}
        onClick={() => {
          setMuteToggle((prev) => (prev == null ? true : !prev));
        }}
      />

      <div
        ref={divRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
        }}
      />
      {videos.map((content) => (
        <MapVideoDisplay
          key={content.id}
          ref={(node) => {
            setVideoRef(content, node).catch((error) => {
              console.error(error);
            });
          }}
        />
      ))}

      <ConfirmDialog
        id="alert-dialog"
        description={I18n.get('ConfirmBrowser')}
        disagreeLabel={I18n.get('Cancel')}
        onDisagree={onDisagree}
        agreeLabel={I18n.get('OK')}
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
};

export default ArThree;
