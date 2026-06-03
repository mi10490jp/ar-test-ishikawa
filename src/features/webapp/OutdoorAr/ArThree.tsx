/* eslint-disable max-lines -- TODO: refactor */
'use client';
import {
  type JSX,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useState,
} from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
} from '@mui/material';
import { I18n } from 'aws-amplify/utils';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Color,
  AmbientLight,
  DirectionalLight,
  type Object3D,
  MathUtils,
} from 'three';
import type { Map } from '@/API';
import { AccuracyLevel } from '@/components/AccuracyLevel';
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
import { useArjsLocation } from '@/hooks/useArjsLocation';
import { useConfirmDialog } from '@/hooks/useConfirmDialog';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';
import { useThreeContentsWebapp } from '@/hooks/useThreeContentsWebapp';
import type { ArMapContent, ChatParams } from '@/typesWebapp';
import { sameList } from '@/utils/compareWebapp';
import { CameraControl } from '@/utils/webappCameraControl';

const accuracyHighThreshold = 5;
const accuracyLowThreshold = 15;
const compassAccuracyHighThreshold = 5;
const compassAccuracyLowThreshold = 15;

// eslint-disable-next-line complexity -- TODO: refactor
const getAccuracyLevel = (
  accuracy: number | undefined,
  compassAccuracy: number | undefined,
): 'High' | 'Medium' | 'Low' | undefined => {
  if (accuracy == null) {
    return undefined;
  }

  if (
    (accuracy > accuracyLowThreshold && compassAccuracy == null) ||
    (accuracy > accuracyLowThreshold &&
      compassAccuracy != null &&
      compassAccuracy > compassAccuracyLowThreshold)
  ) {
    return 'Low';
  }

  if (
    (accuracy < accuracyHighThreshold && compassAccuracy == null) ||
    (accuracy < accuracyHighThreshold &&
      compassAccuracy != null &&
      compassAccuracy < compassAccuracyHighThreshold)
  ) {
    return 'High';
  }

  return 'Medium';
};

interface Props {
  map: Map;
}

// eslint-disable-next-line complexity -- TODO: refactor
export const LocationArThree = ({ map }: Props): JSX.Element => {
  const { showErrorDialog } = useErrorDialog();
  const {
    getContentUrlByOidc,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    getGeoidHeight,
  } = useLazyOidcApi();

  const isMounted = useRef(false);
  const divRef = useRef<HTMLDivElement>(null);
  const prevAllContents = useRef<ArMapContent[]>(undefined);
  const lastUpdate = useRef(performance.now());
  const [startLocalize, setStartLocalize] = useState(false);
  const [clickedContent, setClickedContent] = useState<ArMapContent>();
  const [isRenderComplete, setIsRenderComplete] = useState(false);
  const [muteToggle, setMuteToggle] = useState<boolean>();
  const [chatParams, setChatParams] = useState<
    ChatParams & { contentId: string }
  >();
  const scene = useMemo(() => new Scene(), []);
  const camera = useMemo(() => new PerspectiveCamera(50, 2, 0.1, 50000), []);
  const renderer = useMemo(
    () => new WebGLRenderer({ antialias: true, alpha: true }),
    [],
  );

  const {
    initArjs,
    startArjs,
    renderArjs,
    contentsRoot,
    gpsStatus,
    gpsErrorCode,
    position,
    compassAccuracy,
  } = useArjsLocation(map, scene, camera, renderer, getGeoidHeight);

  const accuracyLevel = useMemo(
    () => getAccuracyLevel(position?.coords.accuracy, compassAccuracy),
    [position, compassAccuracy],
  );

  // カメラ操作
  const cameraControl = useMemo(
    () => new CameraControl(contentsRoot, camera, renderer.domElement),
    [camera, contentsRoot, renderer.domElement],
  );

  const { allContents, videos, getAllContents, clearAllContents } = useWebapp();
  const { confirmOpenBrowser, onDisagree, onAgree, isDialogOpen, onClose } =
    useConfirmDialog();
  const [cameraPosition, setCameraPosition] = useState(camera.position.clone());
  const [isChatOpen, setChatOpen] = useState(false);

  const { loginUser } = useUser();
  const {
    setEventActionNotifier,
    setVisibleContent,
    setOutdoorNotifier,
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

  const resizeUpdate = useCallback(
    (width: number, height: number) => {
      const canvas = renderer.domElement;
      if (width !== canvas.width || height !== canvas.height) {
        renderer.setSize(width, height, false);
      }
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    [camera, renderer],
  );

  const render = useCallback(() => {
    renderArjs();
    animateContents();

    // Maximum update depth exceeded を避けるため 100ms ごとに実施
    const now = performance.now();
    if (now - lastUpdate.current > 100) {
      setCameraPosition((prev) =>
        camera.position.equals(prev) ? prev : camera.position.clone(),
      );
      lastUpdate.current = now;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }, [renderArjs, animateContents, renderer, scene, camera]);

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

  /* Scene 初期設定 */
  const initScene = useCallback(() => {
    const ambientLight = new AmbientLight(0xffffff);
    scene.add(ambientLight);

    const dirLight = new DirectionalLight(0xffffff);
    dirLight.position.set(-1e5, 1e5, 0);
    scene.add(dirLight);

    contentsRoot.rotation.reorder('YXZ');
    contentsRoot.rotation.y = Math.PI / 2;
    scene.add(contentsRoot);
  }, [contentsRoot, scene]);

  // AR.js 初期化
  useEffect(() => {
    if (isMounted.current) return;

    initScene();
    initArjs().catch((error: unknown) => {
      console.error(error);
    });

    requestAnimationFrame(render);
    isMounted.current = true;
  }, [
    camera,
    getAllContents,
    initScene,
    initArjs,
    map.origin,
    render,
    renderer,
    scene,
    showErrorDialog,
  ]);

  // AR.js 起動
  useEffect(() => {
    if (!startLocalize) return;
    startArjs();
  }, [startArjs, startLocalize]);

  // renderer 初期化
  useEffect(() => {
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setClearColor(new Color('lightgrey'), 0);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }, [renderer]);

  /* renderer の DOM を追加 */
  useEffect(() => {
    const div = divRef.current;

    if (div == null) return;
    div.appendChild(renderer.domElement);

    return () => {
      div.removeChild(renderer.domElement);
    };
  }, [renderer.domElement]);

  /* resize 処理 */
  useEffect(() => {
    const div = divRef.current;
    if (div == null) return;

    const resize = () => {
      const rect = div.getBoundingClientRect();
      const { width, height } = rect;
      resizeUpdate(width, height);
    };
    resize();
    const observer = new ResizeObserver((_entries) => {
      resize();
    });
    observer.observe(div);

    return () => {
      observer.disconnect();
    };
  }, [resizeUpdate]);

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

  useEffect(() => {
    if (gpsStatus === 'Failed') {
      clearAllContents();
      showErrorDialog(
        'GpsError',
        `${I18n.get('ErrorCodeColon')} ${gpsErrorCode}`,
      );
    } else if (gpsStatus === 'Running') {
      // コンテンツ一覧取得
      getAllContents().catch((error: unknown) => {
        if (error instanceof Error) {
          showErrorDialog('ListContentsError', error.message);
        }
      });
    }
  }, [
    clearAllContents,
    getAllContents,
    gpsErrorCode,
    gpsStatus,
    showErrorDialog,
  ]);

  // 通知設定
  useEffect(() => {
    setOutdoorNotifier(gpsStatus);
  }, [gpsStatus, setOutdoorNotifier]);

  useEffect(() => {
    setIsNotify(true);
  }, [setIsNotify]);

  return (
    <>
      <MenuMain cleanupThree={cleanupThree} />

      {accuracyLevel != null && <AccuracyLevel accuracyLevel={accuracyLevel} />}

      <Dialog
        open={!startLocalize}
        onClose={() => {
          setStartLocalize(true);
        }}
      >
        <DialogContent>
          <DialogContentText sx={{ overflowWrap: 'break-word' }}>
            {I18n.get('StartLocalize')}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            variant="contained"
            sx={{ boxShadow: 'none' }}
            onClick={() => {
              setStartLocalize(true);
            }}
          >
            {I18n.get('Ok')}
          </Button>
        </DialogActions>
      </Dialog>

      {DEBUG_MODE ? (
        <WebappDebugMessage
          position={camera.position}
          rotation={camera.rotation}
          coords={position?.coords}
        />
      ) : (
        <div
          style={{
            position: 'fixed',
            zIndex: 10,
            top: '3rem',
            margin: '1rem',
          }}
        >
          {position?.coords != null && (
            <>
              <p>
                {I18n.get('Latitude')}, {I18n.get('Longitude')}:{' '}
                {position.coords.latitude.toFixed(6)},{' '}
                {position.coords.longitude.toFixed(7)}{' '}
                {position.coords.accuracy != null &&
                  `± ${position.coords.accuracy.toFixed(3)} m`}
              </p>
              {position.coords.altitude != null && (
                <p>
                  {I18n.get('Altitude')}: {position.coords.altitude.toFixed(6)}{' '}
                  m{' '}
                  {position.coords.altitudeAccuracy != null &&
                    `± ${position.coords.altitudeAccuracy.toFixed(3)} m`}
                </p>
              )}
              <p>
                {I18n.get('Azimuth')}:{' '}
                {MathUtils.radToDeg(
                  ((-camera.rotation.y % (2 * Math.PI)) + 2 * Math.PI) %
                    (2 * Math.PI),
                ).toFixed(3)}{' '}
                °
                {compassAccuracy != null && `± ${compassAccuracy.toFixed(3)} °`}
              </p>
            </>
          )}
        </div>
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
};

export default LocationArThree;
