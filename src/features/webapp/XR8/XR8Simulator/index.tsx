'use client';
import type { JSX } from 'react';
import type { Subproject, Map } from '@/API';
import { XR8ActionSimulator } from '@/features/webapp/XR8/XR8Simulator/XR8ActionSimulator';
import { WebappProvider } from '@/contexts/webAppContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

type Props = {
  subproject: Subproject;
  map: Map;
};

export function XR8Simulator({ subproject, map }: Props): JSX.Element {
  const { listMapContents } = useLazyOidcApi();

  return (
    <WebappProvider
      subproject={subproject}
      map={map}
      listMapContents={listMapContents}
    >
      <XR8ActionSimulator />
    </WebappProvider>
  );
}
