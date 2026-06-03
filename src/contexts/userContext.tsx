'use client';
import type { JSX } from 'react';
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from 'react';

import { useAuthenticator } from '@aws-amplify/ui-react';
import type { UserGender, LoginUser, UserAge } from '@/typesWebapp';
import { loadUserConfigData, saveUserConfigData } from '@/utils/userConfigUtil';

type UserContextValue = {
  signOut: () => void;
  setNewLoginUser: (gender: UserGender, age: UserAge) => void;
  loginUser: LoginUser | undefined;
};

export const UserContext = createContext<UserContextValue | undefined>(
  undefined,
);

export function UserProvider({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  const { user, signOut } = useAuthenticator((context) => [context.user]);
  const [loginUser, setLoginUser] = useState<LoginUser>();

  const setNewLoginUser = useCallback(
    (gender: UserGender, age: UserAge) => {
      const loginUserData: LoginUser = {
        userId: user.userId,
        gender,
        age,
      };
      setLoginUser(loginUserData);
      saveUserConfigData(gender, age);
    },
    [user.userId],
  );

  const signOutWithClearLoginUser = useCallback(() => {
    setLoginUser(undefined);
    signOut();
  }, [signOut]);

  // ユーザー設定
  useEffect(() => {
    if (loginUser != null) return;

    const { gender, age } = loadUserConfigData();
    if (gender == null || age == null) return;

    const loginUserData: LoginUser = {
      userId: user.userId,
      gender,
      age,
    };

    setLoginUser(loginUserData);
  }, [loginUser, user.userId]);

  return (
    <UserContext.Provider
      value={{
        loginUser,
        setNewLoginUser,
        signOut: signOutWithClearLoginUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUser = (): UserContextValue => {
  const context = useContext(UserContext);
  if (context == null) {
    throw new Error('useUser must be used within a UserProvider');
  }

  return context;
};
