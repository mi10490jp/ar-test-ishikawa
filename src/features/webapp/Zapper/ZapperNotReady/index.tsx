'use client';
import { type JSX } from 'react';
import { BackDrop } from '@/components/BackDrop';

type Props = {
  target: 'Plane' | 'Indoor';
};

export function ZapperNotReady({ target }: Props): JSX.Element {
  return (
    <BackDrop
      message={`Zapper mode selected. ${target} AR implementation is not wired yet.`}
    />
  );
}
