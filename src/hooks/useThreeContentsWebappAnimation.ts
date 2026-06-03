import { useRef, useCallback, useMemo } from 'react';
import { AnimationMixer, Clock } from 'three';
import type { ArMapContent, ModelObject } from '@/typesWebapp';

type ThreeHook = {
  setModelAnimation: (content: ArMapContent, model: ModelObject) => void;
  deleteMixer: (content: ArMapContent) => void;
  playModelAnimation: (
    content: ArMapContent,
    model: ModelObject,
    animationName: string | undefined,
  ) => void;
  stopModelAnimation: (content: ArMapContent, model: ModelObject) => void;
  animateContents: () => void;
};

export function useThreeContentsWebappAnimation(): ThreeHook {
  const mixers = useRef(new Map<string, AnimationMixer>()); // 音声一覧
  const clock = useMemo<Clock>(() => new Clock(), []); // アニメーションで使用

  const deleteMixer = useCallback((content: ArMapContent) => {
    const mixer = mixers.current.get(content.id);
    if (mixer !== undefined) {
      mixer.stopAllAction();
      mixers.current.delete(content.id);
    }
  }, []);

  /* アニメーションを設定 */
  const setModelAnimation = useCallback(
    (content: ArMapContent, model: ModelObject) => {
      // アニメーションなしまたは存在しない場合はスキップ
      if (
        content.parameters?.animation != null &&
        model.animations.length > 0
      ) {
        const mixer = new AnimationMixer(model.group);
        // アニメーションの選択
        const animation = model.animations.find(
          (a) => a.name === content.parameters?.animation,
        );
        if (animation !== undefined) {
          // アニメーションが存在すれば再生する。
          mixer.clipAction(animation).play();
        }
        mixers.current.set(content.id, mixer);
      }
    },
    [],
  );

  /* アニメーションを停止 */
  const stopModelAnimation = useCallback(
    (content: ArMapContent, model: ModelObject) => {
      const mixer = mixers.current.get(content.id);
      // アニメーションなしまたは存在しない場合はスキップ
      if (mixer != null && model.animations.length > 0) {
        // アニメーションを停止
        mixer.stopAllAction();
      }
    },
    [],
  );

  /* アニメーションを再生 */
  const playModelAnimation = useCallback(
    (
      content: ArMapContent,
      model: ModelObject,
      animationName: string | undefined,
    ) => {
      const mixer = mixers.current.get(content.id);

      // アニメーションなしまたは存在しない場合はスキップ
      if (mixer != null && model.animations.length > 0) {
        // アニメーションの選択
        const newAnimation = model.animations.find(
          (a) => a.name === animationName,
        );

        if (newAnimation == null) {
          // アニメーションを停止
          mixer.stopAllAction();

          return;
        }

        if (!mixer.clipAction(newAnimation).isRunning()) {
          // アニメーションが存在すれば再生する。
          mixer.clipAction(newAnimation).play();

          // 新たなアニメーション以外を停止
          for (const animation of model.animations) {
            if (animation !== newAnimation) {
              const action = mixer.existingAction(animation);
              if (action?.isRunning() === true) {
                action.stop();
              }
            }
          }
        }
      }
    },
    [],
  );

  const animateContents = useCallback(() => {
    // 3DCGのアニメーション処理
    const delta = clock.getDelta();
    mixers.current.forEach((mixer) => mixer.update(delta));
  }, [clock]);

  return {
    setModelAnimation,
    deleteMixer,
    playModelAnimation,
    stopModelAnimation,
    animateContents,
  };
}
