import { v4 } from 'uuid';
import { LOCAL_KEY_DEVICE_ID } from '@/consts/webapp';

export function getDeviceId(): string {
  const savedDeviceId = localStorage.getItem(LOCAL_KEY_DEVICE_ID);

  if (savedDeviceId != null) {
    return savedDeviceId;
  } else {
    const newDeviceId = v4(); // IDを独自で新規生成
    localStorage.setItem(LOCAL_KEY_DEVICE_ID, newDeviceId);

    return newDeviceId;
  }
}

// デバイス種類
export function getDeviceType(
  userAgent: string,
  maxTouchPoints: number,
): string {
  // iPhone の場合
  if (userAgent.includes('iPhone')) {
    return 'iPhone';
  }
  // iPad の判定（Chrome では userAgent に "iPad" が含まれる）
  // maxTouchPoints > 1（タッチスクリーンが有効なデバイス）、"Mac" が含まれているを iPad と判定。
  else if (
    userAgent.includes('iPad') ||
    (maxTouchPoints > 1 && userAgent.includes('Mac'))
  ) {
    return 'iPad';
  }
  // Android 携帯の場合
  else if (userAgent.includes('Android') && userAgent.includes('Mobile')) {
    return 'Android Mobile';
  }
  // Android タブレットの場合
  else if (userAgent.includes('Android')) {
    return 'Android Tablet';
  }
  // その他のデバイス
  else {
    return 'Desktop';
  }
}

// ブラウザ名とバージョン情報
// eslint-disable-next-line complexity -- TODO: refactor
export function getBrowserInfo(userAgent: string): string {
  let browserName = 'Unknown';
  let browserVersion = 'Unknown';

  if (userAgent.includes('Firefox')) {
    browserName = 'Firefox';
    const match = /Firefox\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('MSIE')) {
    browserName = 'Explorer';
    const match = /MSIE ([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('Edge')) {
    browserName = 'Edge';
    const match = /Edge\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('CriOS')) {
    // iOS版 Chrome (iPhone/iPad)
    // iOS版のChromeでは、userAgent に Chrome ではなく CriOS という文字列が含まれます。
    // CriOS をチェックし、iOS版のChromeとして認識する
    // バージョン番号も CriOS/xxx.xxx.xxx.xxx から取得する
    browserName = 'Chrome (iOS)';
    const match = /CriOS\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('Chrome')) {
    browserName = 'Chrome';
    const match = /Chrome\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('Safari')) {
    browserName = 'Safari';
    const match = /Version\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[1] : 'Unknown';
  } else if (userAgent.includes('Opera') || userAgent.includes('OPR')) {
    browserName = 'Opera';
    const match = /(Opera|OPR)\/([\d.]+)/.exec(userAgent);
    browserVersion = match != null ? match[2] : 'Unknown';
  }

  return `${browserName} ${browserVersion}`;
}

// オペレーションシステムの識別
// eslint-disable-next-line complexity -- TODO: refactor
export function getOperatingSystem(userAgent: string): string {
  let osName = 'Unknown OS';
  let osVersion = 'Unknown Version';

  if (/Windows NT 10.0/.test(userAgent)) {
    osName = 'Windows';
    osVersion = '10';
  } else if (/Windows NT 6.2/.test(userAgent)) {
    osName = 'Windows';
    osVersion = '8';
  } else if (/Windows NT 6.1/.test(userAgent)) {
    osName = 'Windows';
    osVersion = '7';
  } else if (/Mac OS X ([\d_]+)/.test(userAgent)) {
    osName = 'Mac OS X';
    const macMatch = /Mac OS X ([\d_]+)/.exec(userAgent);
    osVersion =
      macMatch != null ? macMatch[1].replace(/_/g, '.') : 'Unknown Version';
  } else if (/Android ([\d.]+)/.test(userAgent)) {
    osName = 'Android';
    const androidMatch = /Android ([\d.]+)/.exec(userAgent);
    osVersion = androidMatch != null ? androidMatch[1] : 'Unknown Version';
  } else if (/iPhone OS ([\d_]+)/.test(userAgent)) {
    osName = 'iOS';
    const iosMatch = /iPhone OS ([\d_]+)/.exec(userAgent);
    osVersion =
      iosMatch != null ? iosMatch[1].replace(/_/g, '.') : 'Unknown Version';
  } else if (/OS ([\d_]+) like Mac OS/.test(userAgent)) {
    osName = 'iOS';
    const iosMatch = /OS ([\d_]+) like Mac OS/.exec(userAgent);
    osVersion =
      iosMatch != null ? iosMatch[1].replace(/_/g, '.') : 'Unknown Version';
  } else if (userAgent.includes('Linux')) {
    osName = 'Linux';
    osVersion = 'Not Specified';
  }

  return `${osName} ${osVersion}`;
}
