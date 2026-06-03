'use client';
import type { JSX } from 'react';
import { Backdrop, CircularProgress } from '@mui/material';
import dynamic from 'next/dynamic';
import type { Subproject, Map } from '@/API';
import { WebappProvider } from '@/contexts/webAppContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

const ImageArThree = dynamic(
  async () => await import('@/features/webapp/ImageAr/ArThree'),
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

export const ImageAr = ({ subproject, map }: Props): JSX.Element => {
  const { listMapContents } = useLazyOidcApi();

  return (
    <WebappProvider
      subproject={subproject}
      map={map}
      listMapContents={listMapContents}
    >
      <ImageArThree map={map} />
    </WebappProvider>
  );
};
