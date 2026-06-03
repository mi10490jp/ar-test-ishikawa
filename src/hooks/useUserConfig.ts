import { useState, useCallback, useEffect } from 'react';
import { UserGender, UserAge } from '@/typesWebapp';

interface UserConfigHook {
  userGender: UserGender;
  setUserGender: (gender: UserGender) => void;
  userAge: UserAge;
  setUserAge: (age: UserAge) => void;
  resetUserConfigData: () => void;
}

export function useUserConfig(
  initialGender: UserGender | undefined,
  initialAge: UserAge | undefined,
): UserConfigHook {
  const [userGender, setUserGender] = useState<UserGender>(
    initialGender ?? UserGender.Male,
  );
  const [userAge, setUserAge] = useState<UserAge>(initialAge ?? UserAge.Teens);

  const resetUserConfigData = useCallback(() => {
    setUserGender(initialGender ?? UserGender.Male);
    setUserAge(initialAge ?? UserAge.Teens);
  }, [initialAge, initialGender]);

  useEffect(() => {
    if (initialGender == null || initialAge == null) return;

    setUserGender(initialGender);
    setUserAge(initialAge);
  }, [initialAge, initialGender]);

  return {
    userGender,
    setUserGender,
    userAge,
    setUserAge,
    resetUserConfigData,
  };
}
