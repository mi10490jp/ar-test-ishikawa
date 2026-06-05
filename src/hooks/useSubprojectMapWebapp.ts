import { useEffect, useState, useCallback } from 'react';
import type { Subproject, Map } from '@/API';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

interface SubprojectMapWebappHook {
  subproject: Subproject | null | undefined;
  map: Map | null | undefined;
  exists: boolean | undefined;
}

export function useSubprojectMapWebapp(
  subprojectId: string,
  mapId: string,
): SubprojectMapWebappHook {
  const [subproject, setSubproject] = useState<Subproject | null | undefined>();
  const [map, setMap] = useState<Map | null | undefined>();

  const [exists, setExists] = useState<boolean>();
  const { getSubprojectData, getMapData, IsExistsSubprojectMapIds } =
    useLazyOidcApi();
  const { onSubprojectSelected, onMapSelected } = useArUseNotifier();

  const setNewSubproject = useCallback(
    async (id: string) => {
      const newSubproject = await getSubprojectData(id);
      setSubproject(newSubproject);
    },
    [getSubprojectData],
  );

  const setNewMap = useCallback(
    async (id: string) => {
      const newMap = await getMapData(id);
      setMap(newMap);
    },
    [getMapData],
  );

  const setNewExists = useCallback(
    async (subprojectId: string, mapId: string) => {
      if (await IsExistsSubprojectMapIds(subprojectId, mapId)) {
        setExists(true);
      } else {
        setExists(false);
      }
    },
    [IsExistsSubprojectMapIds],
  );

  useEffect(() => {
    setNewSubproject(subprojectId).catch((error: unknown) => {
      console.error(error);
      setSubproject(null);
    });
  }, [subprojectId, setNewSubproject]);

  useEffect(() => {
    setNewMap(mapId).catch((error: unknown) => {
      console.error(error);
      setMap(null);
    });
  }, [mapId, setNewMap]);

  useEffect(() => {
    setNewExists(subprojectId, mapId).catch((error: unknown) => {
      console.error(error);
      setExists(false);
    });
  }, [subprojectId, mapId, setNewExists]);

  useEffect(() => {
    // 通知処理
    if (subproject != null && map != null) {
      onSubprojectSelected(subproject);
      onMapSelected(map);
    }
  }, [onSubprojectSelected, onMapSelected, subproject, map]);

  return { subproject, map, exists };
}
