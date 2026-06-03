'use client';
import { type JSX } from 'react';
import Script from 'next/script';

interface Props {
  children: React.ReactNode;
}

const zapperScriptUrl = process.env.NEXT_PUBLIC_ZAPPER_SCRIPT_URL;

export function ZapperSrcModulesContainer({ children }: Props): JSX.Element {
  return (
    <>
      {zapperScriptUrl != null && zapperScriptUrl.length > 0 && (
        <Script src={zapperScriptUrl} async />
      )}
      {children}
    </>
  );
}
