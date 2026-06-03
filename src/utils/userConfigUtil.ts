import { I18n } from 'aws-amplify/utils';
import { LOCAL_KEY_USER_GENDER, LOCAL_KEY_USER_AGE } from '@/consts/webapp';
import { UserGender, UserAge } from '@/typesWebapp';
import type { SelectItem } from '@/typesWebapp';

// UserGender 型チェック関数
export function isValidGender(value: unknown): value is UserGender {
  return (Object.values(UserGender) as string[]).includes(value as string);
}

// UserAge 型チェック関数
export function isValidAge(value: unknown): value is UserAge {
  return (Object.values(UserAge) as string[]).includes(value as string);
}

// localStorage に設定を書き込む
export function saveUserConfigData(gender: UserGender, age: UserAge): void {
  localStorage.setItem(LOCAL_KEY_USER_GENDER, gender);
  localStorage.setItem(LOCAL_KEY_USER_AGE, age);
}

export function loadUserConfigData(): {
  gender: UserGender | null;
  age: UserAge | null;
} {
  const gender = localStorage.getItem(LOCAL_KEY_USER_GENDER);
  const age = localStorage.getItem(LOCAL_KEY_USER_AGE);

  if (isValidGender(gender) && isValidAge(age)) {
    return { gender, age };
  }

  return { gender: null, age: null };
}

export function existsUserConfig(): boolean {
  const { gender, age } = loadUserConfigData();
  if (gender != null && age != null) {
    return true;
  }

  return false;
}

export function userGenders(): SelectItem[] {
  return Object.entries(UserGender).flatMap((gender) => [
    {
      id: gender[0],
      name: I18n.get(`UserGender${gender[1]}`) as string,
    },
  ]);
}

export function userAges(): SelectItem[] {
  return Object.entries(UserAge).flatMap((age) => [
    {
      id: age[0],
      name: I18n.get(`UserAge${age[1]}`) as string,
    },
  ]);
}
