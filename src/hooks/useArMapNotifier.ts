import { useCallback, useRef, type RefObject } from 'react';
import type {
  OutdoorTargetNotifier,
  IndoorTargetNotifier,
  ImageTargetNotifier,
  PlaneTargetNotifier,
  EventActionNotifier,
  TrackingStatus,
  LocationServiceStatus,
} from '@/typesWebapp';

interface UseArNotifierHook {
  outdoorNotifier: RefObject<OutdoorTargetNotifier | undefined>;
  indoorNotifier: RefObject<IndoorTargetNotifier | undefined>;
  imageNotifier: RefObject<ImageTargetNotifier | undefined>;
  planeNotifier: RefObject<PlaneTargetNotifier | undefined>;
  eventActionNotifier: RefObject<EventActionNotifier | undefined>;
  setOutdoorNotifier: (locationServiceStatus: LocationServiceStatus) => void;
  setIndoorNotifier: (
    localizationSuccess: boolean,
    localizationAttemptCount: number,
    localizationSuccessCount: number,
  ) => void;
  setImageNotifier: (trackingStatus: TrackingStatus) => void;
  setPlaneNotifier: (trackingStatus: TrackingStatus) => void;
  setEventActionNotifier: (newNotifier: EventActionNotifier) => void;
  unsetEventActionNotifier: () => void;
}

export function useArMapNotifier(): UseArNotifierHook {
  const indoorNotifier = useRef<IndoorTargetNotifier>(undefined);
  const outdoorNotifier = useRef<OutdoorTargetNotifier>(undefined);
  const imageNotifier = useRef<ImageTargetNotifier>(undefined);
  const planeNotifier = useRef<PlaneTargetNotifier>(undefined);
  const eventActionNotifier = useRef<EventActionNotifier>(undefined);

  const setOutdoorNotifier = useCallback(
    (locationServiceStatus: LocationServiceStatus) => {
      outdoorNotifier.current = {
        locationServiceStatus,
        // latLonAccuracy,
        // altitudeAccuracy,
        // headingAccuracy,
      };
    },
    [],
  );

  const setIndoorNotifier = useCallback(
    (
      localizationSuccess: boolean,
      localizationAttemptCount: number,
      localizationSuccessCount: number,
    ) => {
      indoorNotifier.current = {
        localizationSuccess,
        localizationAttemptCount,
        localizationSuccessCount,
      };
    },
    [],
  );

  const setImageNotifier = useCallback((trackingStatus: TrackingStatus) => {
    imageNotifier.current = {
      trackingStatus,
    };
  }, []);

  const setPlaneNotifier = useCallback((trackingStatus: TrackingStatus) => {
    planeNotifier.current = {
      trackingStatus,
    };
  }, []);

  const setEventActionNotifier = useCallback(
    (newNotifier: EventActionNotifier) => {
      eventActionNotifier.current = newNotifier;
    },
    [],
  );

  const unsetEventActionNotifier = useCallback(() => {
    eventActionNotifier.current = undefined;
  }, []);

  return {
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
  };
}
