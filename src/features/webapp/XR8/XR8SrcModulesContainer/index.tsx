'use client';
import { type JSX, useEffect, useState, useCallback } from 'react';
import Script from 'next/script';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

interface Props {
  children: React.ReactNode;
}

export function XR8SrcModulesContainer({ children }: Props): JSX.Element {
  const [appkey, setAppkey] = useState<string | null>(null);

  const { getEighthWallAppKey } = useLazyOidcApi();

  const setEighthWallAppKey = useCallback(async () => {
    const newAppKey = await getEighthWallAppKey();
    if (newAppKey == null) return;

    setAppkey(newAppKey);
  }, [getEighthWallAppKey]);

  useEffect(() => {
    setEighthWallAppKey().catch((error: unknown) => {
      console.error(error);
    });
  }, [setEighthWallAppKey]);

  return (
    <>
      {appkey != null && (
        <Script src={`https://apps.8thwall.com/xrweb?appKey=${appkey}`} async />
      )}
      {children}
    </>
  );
}
