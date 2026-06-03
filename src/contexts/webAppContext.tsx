'use client';
import {
  createContext,
  type Dispatch,
  type SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useState,
  type JSX,
} from 'react';
import { type Subproject, type Map, ContentType } from '@/API';
import type { ArMapContent } from '@/typesWebapp';
import { sameList } from '@/utils/compareWebapp';

type WebappContextValue = {
  allContents: ArMapContent[] | undefined;
  videos: ArMapContent[];
  setVideos: Dispatch<SetStateAction<ArMapContent[]>>;
  loadingContents: boolean;
  resetAllContents: () => Promise<void>;
  getAllContents: () => Promise<void>;
  clearAllContents: () => void;
};

const SubprojectContext = createContext<WebappContextValue | undefined>(
  undefined,
);

type Props = {
  children: React.ReactNode;
  subproject: Subproject;
  map: Map;
  listMapContents: (
    subprojectId: string,
    mapId: string,
  ) => Promise<ArMapContent[] | null | undefined>;
};

export function WebappProvider({
  children,
  subproject,
  map,
  listMapContents,
}: Props): JSX.Element {
  const [allContents, setAllContents] = useState<ArMapContent[]>();
  const [videos, setVideos] = useState<ArMapContent[]>([]);
  const [loadingContents, setLoadingContents] = useState(false);

  const setNewContents = useCallback(
    async (subprojectId: string, mapId: string) => {
      setLoadingContents(true);
      const newContents = await listMapContents(subprojectId, mapId);
      if (newContents != null) {
        const permittedContents = newContents.filter(
          (content) => content.permitted,
        );
        setAllContents(permittedContents);
      }
      setLoadingContents(false);
    },
    [listMapContents],
  );

  const getAllContents = useCallback(async () => {
    await setNewContents(subproject.id, map.id);
  }, [subproject.id, map.id, setNewContents]);

  const clearAllContents = useCallback(() => {
    setAllContents([]);
  }, [setAllContents]);

  const resetAllContents = useCallback(async () => {
    setAllContents([]);
    await setNewContents(subproject.id, map.id);
  }, [subproject.id, map.id, setNewContents]);

  // Video 一覧の更新
  useEffect(() => {
    if (allContents == null) return;

    const newVideos = allContents.filter(
      (content) => content.type === ContentType.VIDEO,
    );

    setVideos((prevVideos) =>
      sameList(prevVideos, newVideos) ? prevVideos : newVideos,
    );
  }, [allContents]);

  return (
    <SubprojectContext.Provider
      value={{
        allContents,
        videos,
        setVideos,
        loadingContents,
        resetAllContents,
        getAllContents,
        clearAllContents,
      }}
    >
      {children}
    </SubprojectContext.Provider>
  );
}

export const useWebapp = (): WebappContextValue => {
  const context = useContext(SubprojectContext);
  if (context == null) {
    throw new Error('useWebapp must be used within a WebappProvider');
  }

  return context;
};
