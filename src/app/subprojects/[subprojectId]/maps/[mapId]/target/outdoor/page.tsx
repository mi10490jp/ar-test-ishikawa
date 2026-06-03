'use client';
import { type JSX, use } from 'react';
import DefaultErrorPage from 'next/error';
import { LocationAr } from '@/features/webapp/OutdoorAr';
import { useSubprojectMapWebapp } from '@/hooks/useSubprojectMapWebapp';

type Params = Promise<{
  subprojectId: string;
  mapId: string;
}>;

export default function Page({
  params,
}: {
  params: Params;
}): JSX.Element | undefined {
  const { subprojectId, mapId } = use(params);
  const { subproject, map, exists } = useSubprojectMapWebapp(
    subprojectId,
    mapId,
  );

  if (subproject === undefined || map === undefined || exists === undefined) {
    return undefined;
  } else if (subproject == null || map == null || !exists) {
    return <DefaultErrorPage statusCode={404} />;
  }

  return <LocationAr subproject={subproject} map={map} />;
}
