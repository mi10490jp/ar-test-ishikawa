'use client';
import { type JSX, useEffect, useRef } from 'react';
import { MapType } from '@/API';
import { XR8Contents } from '@/features/webapp/XR8/XR8Contents';
import styles from './index.module.css';
import { useThreeSceneSimlator } from '@/hooks/useThreeSceneSimlator';

export function XR8ActionSimulator(): JSX.Element | null {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isCastShadowRef = useRef(true);

  // canvasの用意ができたあと Scene 初期設定を実行する
  const { lodedThree, mapRoot, camera, renderer, setReady } =
    useThreeSceneSimlator(canvasRef.current, isCastShadowRef.current);

  useEffect(() => {
    if (canvasRef.current != null) {
      setReady(true);
    }
  }, [setReady]);

  return (
    <>
      <canvas
        className={styles.canvas}
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
      ></canvas>
      {lodedThree}
      {lodedThree && renderer != null && (
        <XR8Contents
          mapRoot={mapRoot}
          mapType={MapType.PLANE}
          camera={camera}
          renderer={renderer}
          isCastShadow={isCastShadowRef.current}
        />
      )}
    </>
  );
}
