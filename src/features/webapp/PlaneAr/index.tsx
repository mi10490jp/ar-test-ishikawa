'use client';
import type { JSX } from 'react';
import type { Subproject, Map } from '@/API';
import { XR8Plane } from '@/features/webapp/PlaneAr/XR8Plane';
import { XR8SrcModulesContainer } from '@/features/webapp/XR8/XR8SrcModulesContainer';
import { ZapparPlane } from '@/features/webapp/Zappar/ZapparPlane';
import { ZapparSrcModulesContainer } from '@/features/webapp/Zappar/ZapparSrcModulesContainer';
import { WebappProvider } from '@/contexts/webAppContext';
import { useArRuntime } from '@/hooks/useArRuntime';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

type Props = {
  subproject: Subproject;
  map: Map;
};

export function PlaneAr({ subproject, map }: Props): JSX.Element {
  const { listMapContents } = useLazyOidcApi();
  const arRuntime = useArRuntime();

  return (
    <WebappProvider
      subproject={subproject}
      map={map}
      listMapContents={listMapContents}
    >
      {arRuntime === 'zappar' ? (
        <ZapparSrcModulesContainer>
          <ZapparPlane />
        </ZapparSrcModulesContainer>
      ) : (
        <XR8SrcModulesContainer>
          <XR8Plane />
        </XR8SrcModulesContainer>
      )}
    </WebappProvider>
  );
}
