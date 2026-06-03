'use client';
import '@aws-amplify/ui-react/styles.css';
import { useEffect, type JSX } from 'react';
import { UserConfigDialog } from '@/features/webapp/UserConfigDialog';
import {
  ArUseNotifierProvider,
  useArUseNotifier,
} from '@/contexts/arUseNotifierContext';
import { useUser } from '@/contexts/userContext';
import { useLazyOidcApi } from '@/hooks/useLazyOidcApi';

function LoginLayout({ children }: { children: React.ReactNode }): JSX.Element {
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
      {loginUser == null && <UserConfigDialog open={true} />}
      {children}
    </>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const { getUsageNotificationInterval, writeTimeStreamData } =
    useLazyOidcApi();

  return (
    <ArUseNotifierProvider
      getUsageNotificationInterval={getUsageNotificationInterval}
      writeTimeStreamData={writeTimeStreamData}
    >
      <LoginLayout>{children}</LoginLayout>
    </ArUseNotifierProvider>
  );
}
