'use client';
import { type JSX, useEffect } from 'react';
import { Box } from '@mui/material';
import { BackgroundContainer } from '@/components/BackgroundContainer';
import { InputSubprojectMapIds } from '@/features/InputSubprojectMapIds';
import { MenuMain } from '@/features/webapp/MenuMain';
import { UserConfigDialog } from '@/features/webapp/UserConfigDialog';
import {
  ArUseNotifierProvider,
  useArUseNotifier,
} from '@/contexts/arUseNotifierContext';
import { useUser } from '@/contexts/userContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

function HomePage(): JSX.Element {
  const { onLogin } = useArUseNotifier();
  const { loginUser } = useUser();

  // マウント時に localStorage から UserConfig 設定を読み込む
  useEffect(() => {
    if (loginUser != null) {
      onLogin(loginUser);
    }
  }, [loginUser, onLogin]);

  return (
    <>
      <BackgroundContainer>
        <Box sx={{ height: '42px' }}></Box>
        <MenuMain />
        {loginUser == null ? (
          <UserConfigDialog open={true} />
        ) : (
          <InputSubprojectMapIds />
        )}
      </BackgroundContainer>
    </>
  );
}

export default function Home(): JSX.Element {
  const { getUsageNotificationInterval, writeTimeStreamData } =
    useLazyOidcApi();

  return (
    <ArUseNotifierProvider
      getUsageNotificationInterval={getUsageNotificationInterval}
      writeTimeStreamData={writeTimeStreamData}
    >
      <HomePage />
    </ArUseNotifierProvider>
  );
}
