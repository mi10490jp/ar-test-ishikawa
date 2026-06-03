'use client';
import type { JSX } from 'react';
import { Backdrop, CircularProgress } from '@mui/material';
import dynamic from 'next/dynamic';
import type { Subproject, Map } from '@/API';
import { WebappProvider } from '@/contexts/webAppContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

const LocationArThree = dynamic(
  async () => await import('@/features/webapp/OutdoorAr/ArThree'),
  {
    ssr: false,
    loading: () => (
      <Backdrop open={true}>
        <CircularProgress color="inherit" />
      </Backdrop>
    ),
  },
);

interface Props {
  subproject: Subproject;
  map: Map;
}

export const LocationAr = ({ subproject, map }: Props): JSX.Element => {
  const { listMapContents } = useLazyOidcApi();

  return (
    <WebappProvider
      subproject={subproject}
      map={map}
      listMapContents={listMapContents}
    >
      <LocationArThree map={map} />
    </WebappProvider>
  );
};
