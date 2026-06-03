'use client';
import { type JSX, use } from 'react';
import DefaultErrorPage from 'next/error';
import { XR8Simulator } from '@/features/webapp/XR8/XR8Simulator';
import { DEBUG_MODE } from '@/consts/webapp';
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
  } else if (subproject == null || map == null || !exists || !DEBUG_MODE) {
    return <DefaultErrorPage statusCode={404} />;
  }

  return <XR8Simulator subproject={subproject} map={map} />;
}
