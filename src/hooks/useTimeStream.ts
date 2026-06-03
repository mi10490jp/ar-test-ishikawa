import { useRef, useCallback } from 'react';
import type { Subproject, Map } from '@/API';
import { APP_NAME, APP_VERSION } from '@/consts/webapp';
import type {
  LoginUser,
  ArMapContent,
  OutdoorTargetNotifier,
  IndoorTargetNotifier,
  ImageTargetNotifier,
  PlaneTargetNotifier,
  EventActionNotifier,
} from '@/typesWebapp';
import {
  getDeviceId,
  getDeviceType,
  getBrowserInfo,
  getOperatingSystem,
} from '@/utils/deviceInfoUtil';

type TimeStreamDimension = {
  Name: string;
  Value: string;
};

type TimestreamRecord = {
  Name: string;
  Value: string;
  Type: string;
};

interface TimeStreamHook {
  clearRecords: () => void;
  addRecord: (name: string, value: string, type: string) => void;
  addDeviceDimension: () => void;
  addUserDimension: (loginUser: LoginUser) => void;
  addApplicationDimension: () => void;
  addPFManagementDimension: (subproject: Subproject) => void;
  addTargetMapDimension: (map: Map) => void;
  removeTargetMapDimension: () => void;
  addGeospatialRecords: (
    notifier: OutdoorTargetNotifier | null | undefined,
  ) => void;
  addImmersalRecords: (
    notifier: IndoorTargetNotifier | null | undefined,
  ) => void;
  addImageRecords: (notifier: ImageTargetNotifier | null | undefined) => void;
  addPlaneRecords: (notifier: PlaneTargetNotifier | null | undefined) => void;
  addActionRecords: (notifier: EventActionNotifier) => void;
  addContentRecords: (content: ArMapContent) => void;
  toJsonTimeStreamData: (name: string) => string;
}

export function useTimeStream(): TimeStreamHook {
  const dimensions = useRef<TimeStreamDimension[]>([]);
  const records = useRef<TimestreamRecord[]>([]);

  const addMapDimension = useCallback((name: string, value: string) => {
    const index = dimensions.current.findIndex(
      (dimension) => dimension.Name === name,
    );
    if (index === -1) {
      dimensions.current.push({ Name: name, Value: value });
    } else {
      dimensions.current[index].Value = value;
    }
  }, []);

  // ----------------------------------------------
  //  Dimensions
  // ----------------------------------------------

  // ユーザデータ
  const addUserDimension = useCallback(
    (loginUser: LoginUser) => {
      addMapDimension('userId', loginUser.userId);
      addMapDimension('gender', loginUser.gender);
      addMapDimension('age', loginUser.age);
    },
    [addMapDimension],
  );

  // デバイスデータ
  const addDeviceDimension = useCallback(() => {
    addMapDimension('deviceId', getDeviceId()); // 独自ID
    addMapDimension(
      'deviceType',
      getDeviceType(navigator.userAgent, navigator.maxTouchPoints),
    );
    // addMapDimension('deviceModel', ''); // webapp では取得不可
    // addMapDimension('processorType', ''); // webapp では取得不可
    // addMapDimension('processorCount', ''); // webapp では取得不可
    // addMapDimension('systemMemorySize', ''); // webapp では取得不可
    addMapDimension('operatingSystem', getOperatingSystem(navigator.userAgent));
    addMapDimension('browserType', getBrowserInfo(navigator.userAgent));
  }, [addMapDimension]);

  // アプリデータ
  const addApplicationDimension = useCallback(() => {
    addMapDimension('applicationType', 'web');
    addMapDimension('applicationName', APP_NAME);
    addMapDimension('applicationVersion', APP_VERSION);
  }, [addMapDimension]);

  // PF管理データ
  const addPFManagementDimension = useCallback(
    (subproject: Subproject) => {
      addMapDimension('subprojectId', subproject.id);
      addMapDimension('subprojectName', subproject.name);
    },
    [addMapDimension],
  );

  // ターゲットデータ(マップデータ)
  const addTargetMapDimension = useCallback(
    (map: Map) => {
      addMapDimension('selectedMapId', map.id);
      addMapDimension('selectedMapName', map.name);
      addMapDimension('selectedMapType', map.type);
    },
    [addMapDimension],
  );

  const removeTargetMapDimension = useCallback(() => {
    dimensions.current = dimensions.current.filter(
      (dimension) =>
        !['selectedMapId', 'selectedMapName', 'selectedMapType'].includes(
          dimension.Name,
        ),
    );
  }, []);

  // ----------------------------------------------
  //  Records
  // ----------------------------------------------

  const clearRecords = useCallback(() => {
    records.current = [];
  }, []);

  const addRecord = useCallback((name: string, value: string, type: string) => {
    records.current.push({ Name: name, Value: value, Type: type });
  }, []);

  const addGeospatialRecords = useCallback(
    (notifier: OutdoorTargetNotifier | null | undefined) => {
      // AR.js の イベント（gpsupdate, gpserror）をから情報を取得する
      if (notifier == null) return;
      addRecord(
        'locationServiceStatus',
        notifier.locationServiceStatus,
        'VARCHAR',
      );

      // VPS利用可否  AR.js のでは取得不可
      // addRecord(
      //   'VpsAvailability',
      //   notifier.VpsAvailability.toString(),
      //   'BOOLEAN',
      // );
      // VPSトラッキングステータス  AR.js のでは取得不可
      // addRecord(
      //   'earthTrackingStatus',
      //   notifier.earthTrackingStatus.toString(),
      //   'BOOLEAN',
      // );

      // カメラ情報を個人情報保護の観点から含めないため、現状以下の項目も含めない
      // addRecord('latLonAccuracy', notifier.latLonAccuracy.toString(), 'DOUBLE');
      // addRecord(
      //   'altitudeAccuracy',
      //   notifier.altitudeAccuracy.toString(),
      //   'DOUBLE',
      // );
      // addRecord(
      //   'headingAccuracy',
      //   notifier.headingAccuracy.toString(),
      //   'DOUBLE',
      // );
    },
    [addRecord],
  );

  const addImmersalRecords = useCallback(
    (notifier: IndoorTargetNotifier | null | undefined) => {
      if (notifier == null) return;
      addRecord(
        'localizationSuccess',
        notifier.localizationSuccess.toString(),
        'BOOLEAN',
      );
      addRecord(
        'localizationAttemptCount',
        notifier.localizationAttemptCount.toString(),
        'BIGINT',
      );
      addRecord(
        'localizationSuccessCount',
        notifier.localizationSuccessCount.toString(),
        'BIGINT',
      );
    },
    [addRecord],
  );

  const addImageRecords = useCallback(
    (notifier: ImageTargetNotifier | null | undefined) => {
      if (notifier == null) return;
      // AR.js の イベント (markerFound, markerLost) より算出
      addRecord('imageTrackingStatus', notifier.trackingStatus, 'VARCHAR');
    },
    [addRecord],
  );

  const addPlaneRecords = useCallback(
    (notifier: PlaneTargetNotifier | null | undefined) => {
      if (notifier == null) return;
      addRecord('planeTrackingStatus', notifier.trackingStatus, 'VARCHAR');
    },
    [addRecord],
  );

  const addActionRecords = useCallback(
    (notifier: EventActionNotifier) => {
      // イベントの情報
      addRecord('actionContentId', notifier.contentId, 'VARCHAR');
      addRecord('userEventName', notifier.eventAction.userEvent, 'VARCHAR');

      if (notifier.eventAction.eventParam != null) {
        addRecord('userEventParam', notifier.eventAction.eventParam, 'VARCHAR');
      }

      addRecord('actionIndex', notifier.actionIndex, 'VARCHAR');
      addRecord(
        'contentActionName',
        notifier.eventAction.contentAction.toString(),
        'VARCHAR',
      );

      if (notifier.eventAction.actionParam != null) {
        addRecord(
          'contentActionParam',
          notifier.eventAction.actionParam,
          'VARCHAR',
        );
      }
    },
    [addRecord],
  );

  const addContentRecords = useCallback(
    // eslint-disable-next-line complexity -- TODO: refactor
    (content: ArMapContent) => {
      addRecord('contentId', content.id, 'VARCHAR');
      addRecord('contentName', content.name, 'VARCHAR');

      // 非表示フラグ
      addRecord('contentVisible', content.visible.toString(), 'BOOLEAN');
      // 自動再生フラグ
      if (content.parameters?.autoplay != null) {
        addRecord(
          'contentAutoplay',
          content.parameters.autoplay.toString(),
          'BOOLEAN',
        );
      }

      // タグリスト
      if (content.tags.length > 0) {
        addRecord('contentTaglist', content.tags.join(','), 'VARCHAR');
      }

      // アニメーション名
      if (content.parameters?.animation != null) {
        addRecord('contentAnimation', content.parameters.animation, 'VARCHAR');
      }

      addRecord(
        'contentPositionX',
        content.transform.position.x.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentPositionY',
        content.transform.position.y.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentPositionZ',
        content.transform.position.z.toString(),
        'DOUBLE',
      );

      if (content.coordinates != null) {
        addRecord(
          'contentGeoCoordinateLatitude',
          content.coordinates.latitude.toString(),
          'DOUBLE',
        );
        addRecord(
          'contentGeoCoordinateLongitude',
          content.coordinates.longitude.toString(),
          'DOUBLE',
        );
        addRecord(
          'contentGeoCoordinateAltitude',
          content.coordinates.altitude.toString(),
          'DOUBLE',
        );
      }

      addRecord(
        'contentRotationX',
        content.transform.rotation.x.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentRotationY',
        content.transform.rotation.y.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentRotationZ',
        content.transform.rotation.z.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentScaleX',
        content.transform.scale.x.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentScaleY',
        content.transform.scale.y.toString(),
        'DOUBLE',
      );
      addRecord(
        'contentScaleZ',
        content.transform.scale.z.toString(),
        'DOUBLE',
      );

      if (content.actions != null) {
        for (const actionIndex in content.actions) {
          if (!Object.hasOwn(content, actionIndex)) continue;

          const action = content.actions[actionIndex];

          addRecord(
            'contentEventName' + actionIndex,
            action.userEvent,
            'VARCHAR',
          );
          if (action.eventParam != null) {
            addRecord(
              'contentEventParam' + actionIndex,
              action.eventParam,
              'VARCHAR',
            );
          }
          addRecord(
            'contentActionName' + actionIndex,
            action.contentAction.toString(),
            'VARCHAR',
          );
          if (action.actionParam != null) {
            addRecord(
              'contentActionParam' + actionIndex,
              action.actionParam,
              'VARCHAR',
            );
          }
        }
      }

      // コンテンツ視聴時間
      if (content.viewStartTime != null) {
        const viewingSeconds =
          (new Date().getTime() - content.viewStartTime) * 0.001;
        addRecord('contentViewingSeconds', viewingSeconds.toString(), 'DOUBLE');
      }
    },

    [addRecord],
  );

  const toJsonTimeStreamData = useCallback(
    (name: string): string => {
      const timeString: string = new Date().getTime().toString();
      const timeSinceStartup: string = performance.now().toFixed(3);
      addRecord('timeSinceStartup', timeSinceStartup, 'DOUBLE');

      const data = [
        {
          Dimensions: dimensions.current,
          Time: timeString,
          MeasureName: name,
          MeasureValueType: 'MULTI',
          MeasureValues: records.current,
        },
      ];

      return JSON.stringify(data);
    },
    [addRecord],
  );

  return {
    clearRecords,
    addRecord,
    addDeviceDimension,
    addUserDimension,
    addApplicationDimension,
    addPFManagementDimension,
    addTargetMapDimension,
    removeTargetMapDimension,
    addGeospatialRecords,
    addImmersalRecords,
    addImageRecords,
    addPlaneRecords,
    addActionRecords,
    addContentRecords,
    toJsonTimeStreamData,
  };
}
