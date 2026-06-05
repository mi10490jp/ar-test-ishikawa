'use client';
import { type JSX, use } from 'react';
import DefaultErrorPage from 'next/error';
import { PlaneAr } from '@/features/webapp/PlaneAr';
import { useSubprojectMapWebapp } from '@/hooks/useSubprojectMapWebapp';

type Params = Promise<{
  subprojectId: string;
  mapId: string;
}>;

export default function Page({ params }: { params: Params }): JSX.Element {
  const { subprojectId, mapId } = use(params);
  const { subproject, map, exists } = useSubprojectMapWebapp(
    subprojectId,
    mapId,
  );

  if (subproject === undefined || map === undefined || exists === undefined) {
    return <div>Loading...</div>;
  } else if (subproject == null || map == null || !exists) {
    return <DefaultErrorPage statusCode={404} />;
  }

  return <PlaneAr subproject={subproject} map={map} />;
}
