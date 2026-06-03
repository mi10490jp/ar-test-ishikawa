import { useCallback, useState, useMemo, useRef } from 'react';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Group,
  AxesHelper,
  DirectionalLight,
  AmbientLight,
  ShadowMaterial,
  PlaneGeometry,
  type Quaternion,
  type Vector3,
  PCFSoftShadowMap,
  Mesh,
} from 'three';

import type {
  PipelineModule,
  OnStartParams,
  ProcessCpuResult,
} from '@/interfaces/XR8';
import { DEBUG_MODE } from '@/consts/webapp';

interface ThreeSeenePipelineModuleHook {
  initThreeScenePipelineModule: () => PipelineModule;
  lodedThree: boolean;
  scene: Scene;
  mapRoot: Group;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer | undefined;
}

export function useThreeScenePipelineModule(
  isCastShadow = false,
): ThreeSeenePipelineModuleHook {
  const scene = useMemo(() => new Scene(), []);
  const mapRoot = useMemo(() => new Group(), []);
  const camera = useMemo(() => new PerspectiveCamera(75, 2, 0.1, 50000), []);
  const rendererRef = useRef<WebGLRenderer | undefined>(undefined);
  const [lodedThree, setLoadedThree] = useState(false);

  // 影を受ける平面を生成
  const createShadedPlane = useCallback(() => {
    const planeGeometry = new PlaneGeometry(2000, 2000);
    planeGeometry.rotateX(-Math.PI / 2);

    const planeMaterial = new ShadowMaterial();
    planeMaterial.opacity = 0.75;
    const plane = new Mesh(planeGeometry, planeMaterial);
    plane.receiveShadow = true;
    // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
    plane.raycast = () => {}; // raycastメソッドを無効化

    return plane;
  }, []);

  const init = useCallback(
    ({ canvas, canvasWidth, canvasHeight, GLctx }: OnStartParams) => {
      if (canvas == null || GLctx == null) return;
      if (canvasWidth == null || canvasHeight == null) return;

      // カメラの設定
      camera.aspect = canvasWidth / canvasHeight;
      camera.position.set(0, 3, -3);
      camera.rotation.y += Math.PI;

      // レンダラーの設定
      rendererRef.current = new WebGLRenderer({
        canvas,
        context: GLctx,
        antialias: true,
      });
      rendererRef.current.autoClear = false;
      rendererRef.current.shadowMap.enabled = true;
      rendererRef.current.shadowMap.type = PCFSoftShadowMap; // ソフトシャドウ

      rendererRef.current.setSize(canvasWidth, canvasHeight);

      // マップ座標系のGroup
      scene.add(mapRoot);

      // 影を受ける平面
      if (isCastShadow) {
        const plane = createShadedPlane();
        scene.add(plane);
      }

      // Axes Helper
      if (DEBUG_MODE) {
        const worldAxesHelper = new AxesHelper(1);
        scene.add(worldAxesHelper);
        const mapAxesHelper = new AxesHelper(1);
        mapRoot.add(mapAxesHelper);
        // AxesHelperのraycastメソッドを無効化
        // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
        worldAxesHelper.raycast = () => {};
        // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
        mapAxesHelper.raycast = () => {};
      }

      const directionalLight = new DirectionalLight('#ffffff', 1.25);
      if (isCastShadow) {
        directionalLight.position.set(0, 500, 0);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048; // 影の品質向上
        directionalLight.shadow.mapSize.height = 2048; // 影の品質向上
        // 影のカメラ設定を調整
        directionalLight.shadow.camera.left = -50;
        directionalLight.shadow.camera.right = 50;
        directionalLight.shadow.camera.top = 50;
        directionalLight.shadow.camera.bottom = -50;
        directionalLight.shadow.camera.near = 0.01;
        directionalLight.shadow.camera.far = 500;
        directionalLight.shadow.bias = -0.0001; // 影のちらつき防止
        directionalLight.shadow.camera.updateProjectionMatrix();
      } else {
        directionalLight.position.set(5, 10, -7);
      }
      scene.add(directionalLight);

      const ambientLight = new AmbientLight('#ffffff', 0.4);
      scene.add(ambientLight);

      const xrSceneData = {};
      if (window.XR8 != null) {
        window.XR8.Threejs.xrScene = () => xrSceneData;
      }

      // Prevent scroll/pinch
      canvas.addEventListener('touchmove', (event) => {
        event.preventDefault();
      });

      // Three 準備完了
      setLoadedThree(true);

      // Sync the xr controller's 6DoF position and camera paremeters with our scene.
      XR8.XrController.updateCameraProjectionMatrix({
        origin: camera.position,
        facing: camera.quaternion,
      });
    },

    [camera, createShadedPlane, isCastShadow, mapRoot, scene],
  );

  const onUpdate = useCallback(
    ({ processCpuResult }: { processCpuResult: ProcessCpuResult }) => {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- TODO: add type
      const realitySource =
        processCpuResult.reality ?? processCpuResult.facecontroller;
      if (realitySource == null) return;

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- TODO: add type
      const {
        rotation,
        position,
        intrinsics,
      }: { rotation: Quaternion; position: Vector3; intrinsics: number[] } =
        realitySource;

      for (let i = 0; i < 16; i++) {
        camera.projectionMatrix.elements[i] = intrinsics[i];
      }

      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.setRotationFromQuaternion(rotation);
      camera.position.set(position.x, position.y, position.z);
    },
    [camera],
  );

  const onCanvasSizeChange = useCallback(
    ({
      canvasWidth,
      canvasHeight,
    }: {
      canvasWidth: number;
      canvasHeight: number;
    }) => {
      rendererRef.current?.setSize(canvasWidth, canvasHeight);
    },
    [],
  );

  const onRender = useCallback(() => {
    if (rendererRef.current == null) return;
    rendererRef.current.clearDepth();
    rendererRef.current.render(scene, camera);
  }, [camera, scene]);

  const initThreeScenePipelineModule = () => ({
    name: 'threejs-scene',
    onStart: init,
    onUpdate,
    onCanvasSizeChange,
    onRender,
  });

  return {
    initThreeScenePipelineModule,
    lodedThree,
    scene,
    mapRoot,
    camera,
    renderer: rendererRef.current,
  };
}
