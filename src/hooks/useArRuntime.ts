'use client';
import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { resolveArRuntime, type ArRuntime } from '@/consts/arRuntime';

export function useArRuntime(): ArRuntime {
  const searchParams = useSearchParams();
  const queryRuntime = searchParams.get('arRuntime');

  return useMemo(() => resolveArRuntime(queryRuntime), [queryRuntime]);
}
