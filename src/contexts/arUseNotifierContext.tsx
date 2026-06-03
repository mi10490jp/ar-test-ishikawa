'use client';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useEffect,
  useState,
} from 'react';
import type { JSX } from 'react';
import { type Subproject, type Map, MapType } from '@/API';
import { useUser } from '@/contexts/userContext';
import { useArMapNotifier } from '@/hooks/useArMapNotifier';
import { useTimeStream } from '@/hooks/useTimeStream';
import type {
  LoginUser,
  ArMapContent,
  ContentEventAction,
  EventActionNotifier,
  TrackingStatus,
  LocationServiceStatus,
} from '@/typesWebapp';

type ArUseNotifierContextValue = {
  onLogin: (loginUser: LoginUser) => void;
  onLogout: () => void;
  onUserConfigChange: (loginUser: LoginUser) => void;
  onApplicationPauseStart: () => void;
  onApplicationPauseEnd: () => void;
  onSubprojectSelected: (subProject: Subproject) => void;
  onMapSelected: (map: Map) => void;
  onVisibleContentChanged: (
    lastContent: ArMapContent,
    currentContent: ArMapContent,
  ) => void;
  setVisibleContent: (content: ArMapContent) => void;
  setIsNotify: (isNotify: boolean) => void;
  setOutdoorNotifier: (locationServiceStatus: LocationServiceStatus) => void;
  setIndoorNotifier: (
    localizationSuccess: boolean,
    localizationAttemptCount: number,
    localizationSuccessCount: number,
  ) => void;
  setImageNotifier: (trackingStatus: TrackingStatus) => void;
  setPlaneNotifier: (trackingStatus: TrackingStatus) => void;
  setEventActionNotifier: (
    contentId: string,
    actionIndex: string,
    eventAction: ContentEventAction,
  ) => void;
};
const DEFAULT_INTERVAL = 5.0;
export const ArUseNotifierContext = createContext<
  ArUseNotifierContextValue | undefined
>(undefined);

export function ArUseNotifierProvider({
  children,
  getUsageNotificationInterval,
  writeTimeStreamData,
}: {
  children: React.ReactNode;
  getUsageNotificationInterval: () => Promise<string | null | undefined>;
  writeTimeStreamData: (records: string) => Promise<number | null | undefined>;
}): JSX.Element {
  const {
    clearRecords,
    addRecord,
    addDeviceDimension,
    addApplicationDimension,
    addUserDimension,
    addPFManagementDimension,
    addTargetMapDimension,
    addGeospatialRecords,
    addImmersalRecords,
    addImageRecords,
    addPlaneRecords,
    addActionRecords,
    addContentRecords,
    toJsonTimeStreamData,
  } = useTimeStream();

  const {
    outdoorNotifier,
    indoorNotifier,
    imageNotifier,
    planeNotifier,
    eventActionNotifier,
    setOutdoorNotifier,
    setIndoorNotifier,
    setImageNotifier,
    setPlaneNotifier,
    setEventActionNotifier,
    unsetEventActionNotifier,
  } = useArMapNotifier();

  const interval = useRef<number>(DEFAULT_INTERVAL);
  const mapSelected = useRef<boolean>(false);
  const mapType = useRef<MapType>(undefined);
  const state = useRef<string>('init');
  const lastVisibleContent = useRef<ArMapContent>(undefined);
  const currentVisibleContent = useRef<ArMapContent>(undefined);

  const [isNotify, setIsNotify] = useState<boolean>(false);

  const { loginUser } = useUser();

  const allRecords = useCallback(
    (
      name: string,
      content: ArMapContent | null = null,
      action: EventActionNotifier | null = null,
    ): string => {
      clearRecords();
      addRecord('state', state.current, 'VARCHAR');

      if (mapSelected.current) {
        switch (mapType.current) {
          case MapType.GEOSPATIAL:
            addGeospatialRecords(outdoorNotifier.current);
            break;
          case MapType.IMMERSAL:
            addImmersalRecords(indoorNotifier.current);
            break;
          case MapType.IMAGE:
            addImageRecords(imageNotifier.current);
            break;
          case MapType.PLANE:
            addPlaneRecords(planeNotifier.current);
            break;
          default:
            break;
        }
      }

      // コンテンツデータ（コンテンツ視聴時）
      if (content != null) {
        addContentRecords(content);
      }

      // イベント／アクションデータ（イベント発生時）
      if (action != null) {
        addActionRecords(action);
        unsetEventActionNotifier();
      }

      return toJsonTimeStreamData(name);
    },
    [
      addActionRecords,
      addContentRecords,
      addGeospatialRecords,
      addImageRecords,
      addImmersalRecords,
      addPlaneRecords,
      addRecord,
      clearRecords,
      imageNotifier,
      indoorNotifier,
      outdoorNotifier,
      planeNotifier,
      toJsonTimeStreamData,
      unsetEventActionNotifier,
    ],
  );

  const onActionInvoke = useCallback(
    async (
      contentId: string,
      actionIndex: string,
      action: ContentEventAction,
    ) => {
      const { current } = state;
      state.current = 'actionInvoke';

      const records = allRecords(
        'actionInvoke',
        currentVisibleContent.current,
        {
          contentId,
          actionIndex,
          eventAction: action,
        },
      );
      await writeTimeStreamData(records);
      state.current = current;
    },
    [allRecords, writeTimeStreamData],
  );

  const setAndWriteEventActionNotifier = useCallback(
    async (
      contentId: string,
      actionIndex: string,
      eventAction: ContentEventAction,
    ) => {
      setEventActionNotifier({ contentId, actionIndex, eventAction });
      await onActionInvoke(contentId, actionIndex, eventAction);
    },
    [onActionInvoke, setEventActionNotifier],
  );

  /* データ通知処理 */
  useEffect(() => {
    // ログイン前、ログイン後、アプリケーション停止後は通知しない
    if (!isNotify || interval.current < 0) return;

    const intervalId = setInterval(() => {
      const records = allRecords(
        'periodic',
        currentVisibleContent.current,
        eventActionNotifier.current,
      );
      // 通知処理
      writeTimeStreamData(records).catch((error: unknown) => {
        console.error(error);
      });
    }, interval.current * 1000);

    return () => {
      clearInterval(intervalId);
    };
  }, [
    interval,
    isNotify,
    allRecords,
    writeTimeStreamData,
    eventActionNotifier,
  ]);

  const onLogin = useCallback(
    async (loginUser: LoginUser) => {
      const intervalString = await getUsageNotificationInterval();
      if (intervalString != null) {
        interval.current = Number(intervalString);
      }
      addUserDimension(loginUser);
      state.current = 'login';
      setIsNotify(true);
    },
    [addUserDimension, getUsageNotificationInterval],
  );

  const onLogout = useCallback(() => {
    state.current = 'logout';
    setIsNotify(false);
  }, []);

  const onUserConfigChange = useCallback(
    (loginUser: LoginUser) => {
      addUserDimension(loginUser);
    },
    [addUserDimension],
  );

  const onSubprojectSelected = useCallback(
    (subProject: Subproject) => {
      addPFManagementDimension(subProject);
    },
    [addPFManagementDimension],
  );

  const onApplicationPauseStart = useCallback(() => {
    state.current = 'applicationPaused';
    setIsNotify(false);
  }, []);

  const onApplicationPauseEnd = useCallback(() => {
    state.current = 'applicationPauseEnd';
    setIsNotify(true);
  }, []);

  const onMapSelected = useCallback(
    (map: Map) => {
      addTargetMapDimension(map);
      mapSelected.current = true;
      const { type } = map;
      mapType.current = type;
      state.current = 'mapSelected';
    },
    [addTargetMapDimension],
  );

  const onVisibleContentChanged = useCallback(
    async (lastContent: ArMapContent, currentContent: ArMapContent) => {
      let records = '';
      state.current = 'endWatchContent';
      records = allRecords('endWatchContent', lastContent);
      await writeTimeStreamData(records);
      state.current = 'startWatchContent';
      records = allRecords('startWatchContent', currentContent);
      await writeTimeStreamData(records);
      state.current = 'watchingContent';
    },
    [allRecords, writeTimeStreamData],
  );

  const setVisibleContent = useCallback(
    async (content: ArMapContent) => {
      if (currentVisibleContent.current === content) return;

      content.viewStartTime = new Date().getTime();
      currentVisibleContent.current = content;

      if (lastVisibleContent.current != null) {
        await onVisibleContentChanged(
          lastVisibleContent.current,
          currentVisibleContent.current,
        );
        const { current } = currentVisibleContent;
        lastVisibleContent.current = current;
      }
    },
    [onVisibleContentChanged],
  );

  useEffect(() => {
    addDeviceDimension();
    addApplicationDimension();
  }, [addApplicationDimension, addDeviceDimension]);

  useEffect(() => {
    if (loginUser != null) {
      onUserConfigChange(loginUser);
    }
  }, [onUserConfigChange, loginUser]);

  // アプリケーションの一時停止や再開監視
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        onApplicationPauseStart();
      } else {
        onApplicationPauseEnd();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [onApplicationPauseEnd, onApplicationPauseStart]);

  return (
    <ArUseNotifierContext.Provider
      value={{
        onLogin,
        onLogout,
        onUserConfigChange,
        onApplicationPauseStart,
        onApplicationPauseEnd,
        onSubprojectSelected,
        onMapSelected,
        onVisibleContentChanged,
        setVisibleContent,
        setIsNotify,
        setOutdoorNotifier,
        setIndoorNotifier,
        setImageNotifier,
        setPlaneNotifier,
        setEventActionNotifier: setAndWriteEventActionNotifier,
      }}
    >
      {children}
    </ArUseNotifierContext.Provider>
  );
}

export const useArUseNotifier = (): ArUseNotifierContextValue => {
  const context = useContext(ArUseNotifierContext);
  if (context == null) {
    throw new Error(
      'useArUseNotifier must be used within a ArUseNotifierProvider',
    );
  }

  return context;
};
