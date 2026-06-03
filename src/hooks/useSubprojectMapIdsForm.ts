import { type ChangeEvent, useEffect, useState, useCallback } from 'react';
import { I18n } from 'aws-amplify/utils';
import { useRouter } from 'next/navigation';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';
import { mapTypeString } from '@/utils/convertWebapp';

interface FormHook {
  subprojectId: string | null;
  subprojectIdHelper?: string | undefined;
  onSubprojectIdChange: (event: ChangeEvent<HTMLInputElement>) => void;
  mapId: string | null;
  mapIdHelper?: string | undefined;
  onMapIdChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onSubmit: () => void;
  submitDisabled: boolean;
  loading: boolean;
}

export function useSubprojectMapIdsForm(): FormHook {
  const router = useRouter();
  const [subprojectId, setSubprojectId] = useState<string | null>(null);
  const [subprojectIdHelper, setSubprojectIdHelper] = useState<string>();
  const [mapIdHelper, setMapIdHelper] = useState<string>();
  const [mapId, setMapId] = useState<string | null>(null);
  const [submitDisabled, setSubmitDisabled] = useState(true);
  const [loading, setLoading] = useState<boolean>(false);

  const { IsExistsSubprojectMapIds, getMapData } = useLazyOidcApi();

  const onSubprojectIdChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const subprojectIdValue = event.target.value;
      setSubprojectIdHelper(undefined);
      setSubprojectId(subprojectIdValue);
    },
    [],
  );

  const onMapIdChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const mapIdValue = event.target.value;
    setMapIdHelper(undefined);
    setMapId(mapIdValue);
  }, []);

  const onSubmit = async () => {
    if (subprojectId == null || mapId == null) {
      return;
    }
    setLoading(true);

    if (!(await IsExistsSubprojectMapIds(subprojectId, mapId))) {
      setMapIdHelper(I18n.get('NotFoundSubprojectOrMap') as string);
      setLoading(false);

      return;
    }

    // マップデータ取得
    const map = await getMapData(mapId);
    if (map == null) {
      setMapIdHelper(I18n.get('GetMapError') as string);
      setLoading(false);

      return;
    }

    const mapType = mapTypeString(map.type).toLowerCase();
    router.push(`/subprojects/${subprojectId}/maps/${mapId}/target/${mapType}`);

    setLoading(false);
  };

  /* 送信可否チェック */
  useEffect(() => {
    if (
      subprojectId != null &&
      subprojectId.trim().length > 0 &&
      mapId != null &&
      mapId.trim().length > 0
    ) {
      setSubmitDisabled(false);
    } else {
      setSubmitDisabled(true);
    }
  }, [subprojectId, mapId]);

  return {
    subprojectId,
    subprojectIdHelper,
    onSubprojectIdChange,
    mapId,
    mapIdHelper,
    onMapIdChange,
    onSubmit,
    submitDisabled,
    loading,
  };
}
