import { CIRCULAR_VALUE } from '@/consts/webapp';
import { type LoginUser, UserAge, UserGender } from '@/typesWebapp';

export function sameObject<T>(A?: T, B?: T): boolean {
  const getCircularReplacer = () => {
    const seen = new WeakSet();

    return (_key: string, value: unknown) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return CIRCULAR_VALUE;
        }
        seen.add(value);
      }

      return value;
    };
  };

  try {
    const jsonA = JSON.stringify(A, getCircularReplacer());
    const jsonB = JSON.stringify(B, getCircularReplacer());

    return jsonA === jsonB;
  } catch (error) {
    console.warn('Error comparing objects:', error);

    return false;
  }
}

export function sameList<T>(A?: T[], B?: T[]): boolean {
  if (A?.length !== B?.length) return false;
  if (A == null && B == null) return true;
  if (A == null || B == null) return false;

  for (let index = 0; index < A.length; index++) {
    if (!sameObject<T>(A[index], B[index])) {
      return false;
    }
  }

  return true;
}

export async function waitForKey<T>(
  mapRef: Map<string, T>,
  key: string,
  interval = 100,
  maxRetries = 10,
): Promise<T> {
  // eslint-disable-next-line promise/avoid-new -- util.promisify が使えないため
  return await new Promise((resolve, reject) => {
    const retryCount = 0;
    const check = setInterval(() => {
      const obj = mapRef.get(key);
      if (obj != null) {
        clearInterval(check);
        resolve(obj);
      } else if (retryCount >= maxRetries) {
        clearInterval(check);
        reject(new Error('Exceeded the maximum number of retries.'));
      }
    }, interval);
  });
}

function IsLoginUserGenderEligible(
  genderStr: string,
  gender: UserGender,
): boolean {
  // ログインユーザーの性別がアクションを実行できるかを判定
  switch (genderStr) {
    case 'All':
      return true;
    case 'Male':
      return gender === UserGender.Male;
    case 'Female':
      return gender === UserGender.Female;
    default:
      return false; // 指定誤りは false を返す
  }
}

function IsLoginUserAgeEligible(ageStr: string, age: UserAge): boolean {
  // ログインユーザーの年代がアクションを実行できるかを判定
  switch (ageStr) {
    case 'All':
      return true;
    case 'Teens':
      return age === UserAge.Teens;
    case 'Twenties':
      return age === UserAge.Twenties;
    case 'Thirties':
      return age === UserAge.Thirties;
    case 'Forties':
      return age === UserAge.Forties;
    case 'Fifties':
      return age === UserAge.Fifties;
    case 'Sixties':
      return age === UserAge.Sixties;
    default:
      return false; // 指定誤りは false を返す
  }
}

export function isLoginUserEligible(
  eventParam: string,
  loginUser: LoginUser,
): boolean {
  // ログインユーザーのみがアクションを実行できるかを判定
  const eventParams = eventParam.split('-');
  if (eventParams.length !== 2) return false; // パラメータ不正は false を返す

  const [genderStr, ageStr] = eventParams;

  if (!IsLoginUserGenderEligible(genderStr, loginUser.gender)) return false;
  if (!IsLoginUserAgeEligible(ageStr, loginUser.age)) return false;

  return true;
}
