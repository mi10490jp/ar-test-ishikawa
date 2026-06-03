'use client';
import { type JSX, useEffect, useRef } from 'react';
import { I18n } from 'aws-amplify/utils';
import type { Group, PerspectiveCamera } from 'three';
import { BackDrop } from '@/components/BackDrop';
import { useArUseNotifier } from '@/contexts/arUseNotifierContext';
import { useErrorDialog } from '@/contexts/errorDialogContext';
import { useWebapp } from '@/contexts/webAppContext';
import { useImmersalLocalize } from '@/hooks/useImmersalLocalize';

const LOCALIZE_INTERVAL_TIME = 1000; // Localize 実行間隔 [ミリ秒]

type Props = {
  immersalToken: string;
  immersalMapId: number;
  mapRoot: Group;
  camera: PerspectiveCamera;
};

export function XR8ImmersalLocalize({
  immersalToken,
  immersalMapId,
  mapRoot,
  camera,
}: Props): JSX.Element {
  const { showErrorDialog } = useErrorDialog();
  const { getAllContents } = useWebapp();
  const { localize, localizeError, localizeCount, localizeSuccessCount } =
    useImmersalLocalize(immersalToken, immersalMapId, mapRoot, camera);
  const getContentsDone = useRef(false);
  const { setIndoorNotifier } = useArUseNotifier();

  /* インターバルで localize を自動実行する */
  useEffect(() => {
    const execLocalize = () => {
      localize();
    };

    const intervalId = setInterval(execLocalize, LOCALIZE_INTERVAL_TIME);

    return (): void => {
      clearInterval(intervalId);
    };
  }, [localize]);

  useEffect(() => {
    if (localizeSuccessCount === 0 || getContentsDone.current) return;

    getAllContents().catch((error: unknown) => {
      if (error instanceof Error) {
        showErrorDialog('ListContentsError', error.message);
      }
    });

    // 通知設定
    setIndoorNotifier(
      localizeSuccessCount > 0,
      localizeCount,
      localizeSuccessCount,
    );

    getContentsDone.current = true;
  }, [
    getAllContents,
    localizeCount,
    localizeSuccessCount,
    setIndoorNotifier,
    showErrorDialog,
  ]);

  return (
    <>
      {localizeSuccessCount === 0 && (
        <BackDrop message={I18n.get('LookAround') as string} />
      )}
      <div
        style={{
          position: 'fixed',
          bottom: '1rem',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 10, // canvas より前に表示
          width: '200px', // 固定幅を設定
          textAlign: 'center', // ボタンとテキストを中央揃え
        }}
      >
        <div>
          localized: {localizeSuccessCount} / {localizeCount}
        </div>
        {localizeError != null && <div>{localizeError}</div>}
      </div>
    </>
  );
}
