'use client';
import { useCallback, useState, useMemo, useRef, useEffect } from 'react';
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Group,
  AxesHelper,
  DirectionalLight,
  AmbientLight,
  PlaneGeometry,
  ShadowMaterial,
  PCFSoftShadowMap,
  Mesh,
} from 'three';

import { DEBUG_MODE } from '@/consts/webapp';

interface ThreeSceneSimlatorHook {
  lodedThree: boolean;
  scene: Scene;
  mapRoot: Group;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer | undefined;
  setReady: (ready: boolean) => void;
}

export function useThreeSceneSimlator(
  canvas: HTMLCanvasElement | null,
  isCastShadow = false,
): ThreeSceneSimlatorHook {
  const [lodedThree, setLoadedThree] = useState(false);
  const [ready, setReady] = useState(false);

  const scene = useMemo(() => new Scene(), []);
  const mapRoot = useMemo(() => new Group(), []);
  const camera = useMemo(
    () => new PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 50000),
    [],
  );

  /* リサイズ処理 */
  const onResize = useCallback(() => {
    // サイズを取得
    const width = window.innerWidth;
    const height = window.innerHeight;

    // レンダラーのサイズを調整する
    if (rendererRef.current == null) return;
    rendererRef.current.setPixelRatio(window.devicePixelRatio);
    rendererRef.current.setSize(width, height);

    // カメラのアスペクト比を正す
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }, [camera]);

  const rendererRef = useRef<WebGLRenderer | undefined>(undefined);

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

  /* Scene 初期設定 */
  useEffect(() => {
    if (canvas == null) return;

    // 環境光の追加
    const ambientLight = new AmbientLight('#ffffff', 0.4);
    scene.add(ambientLight);
    const worldAxesHelper = new AxesHelper(1);
    scene.add(worldAxesHelper);

    // カメラの設定
    camera.aspect = canvas.width / canvas.height;
    camera.position.set(0, 3, -5);
    camera.rotation.y += Math.PI;

    // レンダラーの設定
    rendererRef.current = new WebGLRenderer({
      canvas,
      antialias: true,
    });
    rendererRef.current.autoClear = false;
    rendererRef.current.shadowMap.enabled = true;
    rendererRef.current.shadowMap.type = PCFSoftShadowMap; // ソフトシャドウ

    rendererRef.current.setSize(canvas.width, canvas.height);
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
      // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
      worldAxesHelper.raycast = () => {};
      // eslint-disable-next-line @typescript-eslint/no-empty-function -- 無効化したいので空関数
      mapAxesHelper.raycast = () => {};
    }

    const directionalLight = new DirectionalLight(0xffffff, 1.25);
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

    // リサイズイベント発生時に実行
    window.addEventListener('resize', onResize);
    // Three 準備完了
    setLoadedThree(true);

    return () => {
      // クリーンアップ処理
      window.removeEventListener('resize', onResize);

      if (rendererRef.current != null) {
        rendererRef.current.dispose();
      }
      scene.clear();
      camera.remove();
    };
  }, [
    camera,
    canvas,
    createShadedPlane,
    isCastShadow,
    mapRoot,
    onResize,
    scene,
    ready,
  ]);

  useEffect(() => {
    // アニメーション
    const tick = () => {
      if (rendererRef.current != null) {
        rendererRef.current.render(scene, camera);
      }
      requestAnimationFrame(tick);
    };
    tick();
  }, [camera, rendererRef, scene]);

  return {
    lodedThree,
    scene,
    mapRoot,
    camera,
    renderer: rendererRef.current,
    setReady,
  };
}
