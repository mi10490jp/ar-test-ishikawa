'use client';
import type { JSX } from 'react';
import type { Subproject, Map } from '@/API';
import { XR8Indoor } from '@/features/webapp/IndoorAr/XR8Indoor';
import { XR8SrcModulesContainer } from '@/features/webapp/XR8/XR8SrcModulesContainer';
import { ZapparIndoor } from '@/features/webapp/Zappar/ZapparIndoor';
import { ZapparSrcModulesContainer } from '@/features/webapp/Zappar/ZapparSrcModulesContainer';
import { WebappProvider } from '@/contexts/webAppContext';
import { useArRuntime } from '@/hooks/useArRuntime';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

type Props = {
  subproject: Subproject;
  map: Map;
};

export function IndoorAr({ subproject, map }: Props): JSX.Element {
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
          <ZapparIndoor map={map} />
        </ZapparSrcModulesContainer>
      ) : (
        <XR8SrcModulesContainer>
          <XR8Indoor map={map} />
        </XR8SrcModulesContainer>
      )}
    </WebappProvider>
  );
}
