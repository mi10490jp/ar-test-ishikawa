/* eslint-disable max-lines -- TODO: refactor */
import { useCallback, useRef } from 'react';
import { Vector3 } from 'three';
import { ContentType } from '@/API';
import {
  type ArMapContent,
  type ThreeObject,
  type ContentEventAction,
  UserEvent,
  ContentAction,
  type ContentBehavior,
  type LoginUser,
  type ActionFunc,
  type ChatParams,
  type ModelObject,
  type DistanceActionFunc,
  type ThreeContentsOptionFunctions,
} from '@/typesWebapp';
import { isLoginUserEligible } from '@/utils/compareWebapp';
import { getPosition } from '@/utils/contentUtilWebapp';

export interface ContentsBehaviorHook {
  getEventActions: (
    actions: Record<string, ContentEventAction>,
  ) => ContentBehavior;
  showContent: (object: ThreeObject) => Promise<void>;
  hideContent: (object: ThreeObject) => void;
  objectLoginAction: (object: ThreeObject) => Promise<void>;
  objectFaceAction: (object: ThreeObject) => Promise<void>;
  objectAvertAction: (object: ThreeObject) => Promise<void>;
  objectApproachLeaveAction: (
    object: ThreeObject,
    cameraPosition: Vector3,
    scale?: number,
  ) => Promise<void>;
  objectTouchAction: (object: ThreeObject) => Promise<void>;
}

// eslint-disable-next-line @typescript-eslint/max-params -- TODO: refactor
export function useThreeContentsWebappBehavior(
  playModelAnimation: (
    content: ArMapContent,
    model: ModelObject,
    animationName: string | undefined,
  ) => void,
  playVideo: (content: ArMapContent) => Promise<void>,
  pauseVideo: (content: ArMapContent) => void,
  playAudio: (content: ArMapContent, object: ThreeObject) => void,
  pauseAudio: (content: ArMapContent) => void,
  getObject: (id: string) => ThreeObject | undefined,
  getGoogleMapSpotUrl: (spotId: string) => Promise<string | null | undefined>,
  getGoogleMapRouteUrl: (
    origin: string,
    destination: string,
  ) => Promise<string | null | undefined>,
  setContentsToSwitch: (contentId: string) => void,
  optionFunctions: ThreeContentsOptionFunctions,
  loginUser?: LoginUser,
): ContentsBehaviorHook {
  // 実行中のイベント／アクション管理
  const activeApproachActions = useRef<Set<string>>(new Set()); // 近づくアクション実行中のアクションを管理
  const activeLeaveActions = useRef<Set<string>>(new Set()); // 離れるアクション実行中のアクションを管理
  const switchingContents = useRef<Set<string>>(new Set()); // 切り替え中のコンテンツを管理

  // ----------------------------------------------
  // 各アクション実行処理
  // ----------------------------------------------
  // コンテンツを再生
  const playContent = useCallback(
    async (object: ThreeObject, animationName?: string): Promise<void> => {
      if (object.content.type === ContentType.MODEL) {
        if (!('group' in object)) return;
        playModelAnimation(object.content, object, animationName);
      } else if (object.content.type === ContentType.VIDEO) {
        await playVideo(object.content);
      } else if (object.content.type === ContentType.AUDIO) {
        if (object.content.mute === false) {
          playAudio(object.content, object);
        } else {
          // mute が外れた時に向けて willPlay を true にしておく
          object.content.willPlay = true;
        }
      }
    },
    [playModelAnimation, playVideo, playAudio],
  );

  // コンテンツを表示
  const showContent = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    async (object: ThreeObject): Promise<void> => {
      if (object.content.type === ContentType.MODEL) {
        if (!('group' in object)) return;

        // すでに表示済みなら何もしない
        if (object.group.visible) return;
        // 表示
        object.group.traverse((child) => {
          child.visible = true;
          // タッチ判定を有効化
          child.userData.isTouchable = true;
        });

        // 再生
        if (object.content.parameters?.animation != null) {
          playModelAnimation(
            object.content,
            object,
            object.content.parameters.animation,
          );
        }
      } else {
        if ('mesh' in object && !object.mesh.visible) {
          // 表示
          object.mesh.visible = true;
          // タッチ判定を有効化
          object.mesh.userData.isTouchable = true;
        }

        // 再生
        if (object.content.parameters?.autoplay === true) {
          object.content.willPlay = true;
          if (object.content.type === ContentType.VIDEO) {
            await playVideo(object.content);
          } else if (object.content.type === ContentType.AUDIO) {
            playAudio(object.content, object);
          }
        }
      }
    },
    [playAudio, playModelAnimation, playVideo],
  );

  // コンテンツを非表示 + 再生停止
  const hideContent = useCallback(
    (object: ThreeObject): void => {
      if (object.content.type === ContentType.MODEL) {
        if (!('group' in object)) return;

        if (object.group.visible) {
          object.group.traverse((child) => {
            child.visible = false;
            // タッチ判定を無効化
            child.userData.isTouchable = false;
          });

          // 再生停止
          playModelAnimation(object.content, object, undefined);
        }
      } else {
        if (!('mesh' in object)) return;

        if (object.mesh.visible) {
          object.mesh.visible = false;
          // タッチ判定を無効化
          object.mesh.userData.isTouchable = false;

          // 再生停止
          if (object.content.type === ContentType.VIDEO) {
            pauseVideo(object.content);

            // mute ボタンが解除されても mute のままにするようにする
            object.content.willPlay = false;
          } else if (object.content.type === ContentType.AUDIO) {
            pauseAudio(object.content);

            // mute ボタンが解除されても mute のままにするようにする
            object.content.willPlay = false;
          }
        }
      }
    },
    [pauseAudio, pauseVideo, playModelAnimation],
  );

  // コンテンツを切り替える
  const switchContent = useCallback(
    async (object: ThreeObject, contentId: string) => {
      // すでにアクション中ならスキップ
      if (switchingContents.current.has(object.content.id)) return;
      switchingContents.current.add(object.content.id);

      // 既存のコンテンツを非表示
      hideContent(object);

      // 切り替えコンテンツを表示
      const switchObject = getObject(contentId);
      if (switchObject == null) {
        setContentsToSwitch(contentId);

        return;
      }
      await showContent(switchObject);

      switchingContents.current.delete(object.content.id);
    },
    [hideContent, getObject, showContent, setContentsToSwitch],
  );

  // ブラウザでリンクを開く
  const launchBrowser = useCallback(
    (url: string): void => {
      if (optionFunctions.openBrowser == null) return;

      // ブラウザを開く確認ダイアログを表示
      optionFunctions.openBrowser(url);
    },
    [optionFunctions],
  );

  // スポット検索
  const searchSpots = useCallback(
    async (spotId: string): Promise<void> => {
      if (optionFunctions.openBrowser == null) return;

      const url = await getGoogleMapSpotUrl(spotId);
      if (url == null) return;
      // ブラウザを開く確認ダイアログを表示
      optionFunctions.openBrowser(url);
    },
    [optionFunctions, getGoogleMapSpotUrl],
  );

  // ルート検索
  const searchRoutes = useCallback(
    async (destination: string): Promise<void> => {
      if (optionFunctions.openBrowser == null) return;

      // 現在位置を取得
      const position = await getPosition();

      const origin = `${position.latitude},${position.longitude}`;
      const url = await getGoogleMapRouteUrl(origin, destination);
      if (url == null) return;

      // ブラウザを開く確認ダイアログを表示
      optionFunctions.openBrowser(url);
    },
    [optionFunctions, getGoogleMapRouteUrl],
  );

  const chatWithBot = useCallback(
    (contentId: string, chatParams?: ChatParams): void => {
      optionFunctions.openChat?.(contentId, chatParams);
    },
    [optionFunctions],
  );

  // ----------------------------------------------
  // アクション設定処理
  // ----------------------------------------------

  const getBaseActionFunc = useCallback(
    (action: ContentEventAction): ActionFunc | null => {
      switch (action.contentAction) {
        case ContentAction.Show:
          return showContent;
        case ContentAction.Hide:
          return hideContent;
        case ContentAction.Play:
          return async (object: ThreeObject) => {
            await playContent(object, action.actionParam);
          };
        case ContentAction.Switch:
          return async (object: ThreeObject) => {
            if (action.actionParam == null) return;
            await switchContent(object, action.actionParam);
          };
        default:
          return null;
      }
    },
    [showContent, hideContent, playContent, switchContent],
  );

  const getTapActionFunc = useCallback(
    (action: ContentEventAction): ActionFunc | null => {
      switch (action.contentAction) {
        case ContentAction.Show:
          return showContent;
        case ContentAction.Hide:
          return hideContent;
        case ContentAction.Play:
          return async (object: ThreeObject) => {
            await playContent(object, action.actionParam);
          };
        case ContentAction.Switch:
          return async (object: ThreeObject) => {
            if (action.actionParam == null) return;
            await switchContent(object, action.actionParam);
          };
        case ContentAction.LaunchBrowser:
          return () => {
            if (action.actionParam == null) return;
            launchBrowser(action.actionParam);
          };
        case ContentAction.SearchSpots:
          return async () => {
            if (action.actionParam == null) return;
            await searchSpots(action.actionParam);
          };
        case ContentAction.SearchRoutes:
          return async () => {
            if (action.actionParam == null) return;
            await searchRoutes(action.actionParam);
          };
        case ContentAction.ChatWithBot:
          return (object: ThreeObject) => {
            if (action.actionParam != null) {
              const chatParams = JSON.parse(action.actionParam) as ChatParams;
              chatWithBot(object.content.id, chatParams);
            } else {
              chatWithBot(object.content.id);
            }
          };
      }
    },
    [
      showContent,
      hideContent,
      playContent,
      switchContent,
      launchBrowser,
      searchSpots,
      searchRoutes,
      chatWithBot,
    ],
  );

  const getLoginActionFunc = useCallback(
    (action: ContentEventAction): ActionFunc | null => {
      if (action.eventParam == null || loginUser == null) return null;

      if (!isLoginUserEligible(action.eventParam, loginUser)) {
        return null;
      }

      return getBaseActionFunc(action);
    },
    [loginUser, getBaseActionFunc],
  );

  const getApproachActionFunc = useCallback(
    (
      action: ContentEventAction,
      actionIndex: string,
    ): DistanceActionFunc | null => {
      const actionFunc = getBaseActionFunc(action);
      if (actionFunc == null) {
        return null;
      }

      const minDistance = Number(action.eventParam);

      const approachActionFunc = async (
        object: ThreeObject,
        distance: number,
      ) => {
        const actionId = object.content.id + actionIndex;
        // 通知条件をみたさない 指定パラメタ距離より離れた
        if (distance >= minDistance) {
          if (activeApproachActions.current.has(actionId)) {
            activeApproachActions.current.delete(actionId);
          }

          return;
        }
        // すでに同一イベントアクションが実行中ならスキップ
        if (activeApproachActions.current.has(actionId)) return;
        activeApproachActions.current.add(actionId);

        // 通知処理
        optionFunctions.setEventActionNotifier?.(
          object.content.id,
          actionIndex,
          action,
        );

        await actionFunc(object);
      };

      return approachActionFunc;
    },
    [getBaseActionFunc, optionFunctions],
  );

  const getLeaveActionFunc = useCallback(
    (
      action: ContentEventAction,
      actionIndex: string,
    ): DistanceActionFunc | null => {
      const actionFunc = getBaseActionFunc(action);
      if (actionFunc == null) {
        return null;
      }

      const maxDistance = Number(action.eventParam);

      const leaveActionFunc = async (object: ThreeObject, distance: number) => {
        const actionId = object.content.id + actionIndex;
        // 通知条件をみたさない 指定パラメタ距離より近づいた
        if (distance <= maxDistance) {
          if (activeLeaveActions.current.has(actionId)) {
            activeLeaveActions.current.delete(actionId);
          }

          return;
        }
        // すでに同一イベントアクションが実行中ならスキップ
        if (activeLeaveActions.current.has(actionId)) return;
        activeLeaveActions.current.add(actionId);

        // 通知処理
        optionFunctions.setEventActionNotifier?.(
          object.content.id,
          actionIndex,
          action,
        );

        await actionFunc(object);
      };

      return leaveActionFunc;
    },
    [getBaseActionFunc, optionFunctions],
  );

  const getEventActions = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    (actions: Record<string, ContentEventAction>) => {
      const behavior: ContentBehavior = {
        userLoginActions: [],
        userApproachActions: [],
        userLeaveActions: [],
        userFaceActions: [],
        userAvertActions: [],
        userTapActions: [],
      };

      for (const [actionIndex, eventAction] of Object.entries(actions)) {
        switch (eventAction.userEvent) {
          case UserEvent.Login: {
            const loginActionFunc = getLoginActionFunc(eventAction);
            if (loginActionFunc != null) {
              behavior.userLoginActions?.push({
                actionFunc: loginActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
          case UserEvent.Approach: {
            const approachActionFunc = getApproachActionFunc(
              eventAction,
              actionIndex,
            );
            if (approachActionFunc != null) {
              behavior.userApproachActions?.push({
                actionFunc: approachActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
          case UserEvent.Leave: {
            const leaveActionFunc = getLeaveActionFunc(
              eventAction,
              actionIndex,
            );
            if (leaveActionFunc != null) {
              behavior.userLeaveActions?.push({
                actionFunc: leaveActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
          case UserEvent.Tap: {
            const tapActionFunc = getTapActionFunc(eventAction);
            if (tapActionFunc != null) {
              behavior.userTapActions?.push({
                actionFunc: tapActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
          case UserEvent.Face: {
            const faceActionFunc = getBaseActionFunc(eventAction);
            if (faceActionFunc != null) {
              behavior.userFaceActions?.push({
                actionFunc: faceActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
          case UserEvent.Avert: {
            const avertActionFunc = getBaseActionFunc(eventAction);
            if (avertActionFunc != null) {
              behavior.userAvertActions?.push({
                actionFunc: avertActionFunc,
                eventAction,
                actionIndex,
              });
            }
            break;
          }
        }
      }

      return behavior;
    },
    [
      getLoginActionFunc,
      getApproachActionFunc,
      getLeaveActionFunc,
      getTapActionFunc,
      getBaseActionFunc,
    ],
  );

  // ----------------------------------------------
  // 各アクション呼び出し処理
  // ----------------------------------------------

  const objectLoginAction = useCallback(
    async (object: ThreeObject) => {
      if (object.behavior?.userLoginActions == null) return;
      for (const userLoginAction of object.behavior.userLoginActions) {
        if (userLoginAction.eventAction != null) {
          // 通知処理
          optionFunctions.setEventActionNotifier?.(
            object.content.id,
            userLoginAction.actionIndex,
            userLoginAction.eventAction,
          );
        }

        await userLoginAction.actionFunc(object);
      }
    },
    [optionFunctions],
  );

  const objectApproachLeaveAction = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    async (object: ThreeObject, cameraPosition: Vector3, scale = 1) => {
      if (
        object.behavior == null ||
        (object.behavior.userApproachActions?.length === 0 &&
          object.behavior.userLeaveActions?.length === 0)
      ) {
        return;
      }

      const worldPosition = new Vector3();
      const targetContent = 'group' in object ? object.group : object.mesh;

      targetContent.getWorldPosition(worldPosition);
      const newDistance = cameraPosition.distanceTo(worldPosition) / scale;

      object.cameraDistance ??= newDistance;

      if (newDistance < object.cameraDistance) {
        if (object.behavior.userApproachActions != null) {
          for (const userApproachAction of object.behavior
            .userApproachActions) {
            await userApproachAction.actionFunc(object, newDistance);
          }
        }
      } else if (newDistance > object.cameraDistance) {
        if (object.behavior.userLeaveActions != null) {
          for (const userLeaveAction of object.behavior.userLeaveActions) {
            await userLeaveAction.actionFunc(object, newDistance);
          }
        }
      }
      object.cameraDistance = newDistance;
    },
    [],
  );

  const objectTouchAction = useCallback(
    async (object: ThreeObject) => {
      // コンテンツが非表示ならばスキップ
      if ('group' in object && !object.group.visible) return;
      if ('mesh' in object && !object.mesh.visible) return;

      if (object.behavior?.userTapActions == null) return;
      for (const userTapAction of object.behavior.userTapActions) {
        if (userTapAction.eventAction != null) {
          // 通知処理
          optionFunctions.setEventActionNotifier?.(
            object.content.id,
            userTapAction.actionIndex,
            userTapAction.eventAction,
          );
        }

        await userTapAction.actionFunc(object);
      }
    },
    [optionFunctions],
  );

  const objectFaceAction = useCallback(
    async (object: ThreeObject) => {
      if (object.behavior?.userFaceActions == null) return;
      for (const userFaceAction of object.behavior.userFaceActions) {
        if (userFaceAction.eventAction != null) {
          // 通知処理
          optionFunctions.setEventActionNotifier?.(
            object.content.id,
            userFaceAction.actionIndex,
            userFaceAction.eventAction,
          );
        }

        await userFaceAction.actionFunc(object);
      }
    },
    [optionFunctions],
  );

  const objectAvertAction = useCallback(
    async (object: ThreeObject) => {
      if (object.behavior?.userAvertActions == null) return;
      for (const userAvertAction of object.behavior.userAvertActions) {
        if (userAvertAction.eventAction != null) {
          // 通知処理
          optionFunctions.setEventActionNotifier?.(
            object.content.id,
            userAvertAction.actionIndex,
            userAvertAction.eventAction,
          );
        }

        await userAvertAction.actionFunc(object);
      }
    },
    [optionFunctions],
  );

  return {
    getEventActions,
    showContent,
    hideContent,
    objectLoginAction,
    objectFaceAction,
    objectAvertAction,
    objectApproachLeaveAction,
    objectTouchAction,
  };
}
