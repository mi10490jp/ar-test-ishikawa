'use client';
import type { JSX } from 'react';

interface Props {
  children: React.ReactNode;
}

export function ZapparSrcModulesContainer({ children }: Props): JSX.Element {
  return <>{children}</>;
}
