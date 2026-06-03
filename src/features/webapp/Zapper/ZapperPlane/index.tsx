'use client';
import { type JSX, useEffect, useMemo, useRef, useState } from 'react';
import * as ZapparThree from '@zappar/zappar-threejs';
import * as THREE from 'three';
import styles from './index.module.css';

export function ZapperPlane(): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(undefined);
  const [isPlaced, setIsPlaced] = useState(false);

  const onTapMessage = useMemo(
    () =>
      isPlaced ? 'Placed. Tap again to re-place.' : 'Tap to place object.',
    [isPlaced],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas == null) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new ZapparThree.Camera();
    scene.add(camera);

    const tracker = new ZapparThree.InstantWorldTracker();
    const anchorGroup = new ZapparThree.InstantWorldAnchorGroup(
      camera,
      tracker,
    );
    scene.add(anchorGroup);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333333, 1.2);
    scene.add(hemiLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 2, -2);
    scene.add(directionalLight);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.2),
      new THREE.MeshStandardMaterial({ color: '#13b5ea' }),
    );
    box.position.set(0, 0.1, 0);
    anchorGroup.add(box);

    const placeAnchor = () => {
      tracker.setAnchorPoseFromCameraOffset(0, 0, -2);
      setIsPlaced(true);
    };

    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    const onPointerDown = () => {
      placeAnchor();
    };

    ZapparThree.glContextSet(renderer.getContext());
    camera.start();
    placeAnchor();

    const render = () => {
      camera.updateFrame(renderer);
      renderer.render(scene, camera);
      frameRef.current = requestAnimationFrame(render);
    };
    frameRef.current = requestAnimationFrame(render);

    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointerdown', onPointerDown);

    return () => {
      if (frameRef.current != null) {
        cancelAnimationFrame(frameRef.current);
      }
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      camera.stop();
      renderer.dispose();
    };
  }, []);

  return (
    <>
      <canvas
        className={styles.canvas}
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
      />
      <div className={styles.overlay}>{onTapMessage}</div>
    </>
  );
}
