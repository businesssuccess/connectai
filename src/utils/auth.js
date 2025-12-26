// ===== Auth Configuration =====
export const WINDOW_SECONDS = 172800; // 48 hours
export const ONBOARDING_STORAGE_KEY = 'connectai:onboardingComplete';
export const DEFAULT_REDIRECT_DELAY = 5;
export const USER_COOKIE_NAME = 'connectai:user';

export const PERMISSION_CODES = {
  '1272351': 'Admin',
  '1272352': 'Connect',
  '1272353': 'ULB',
  '1272354': 'User',
  '1272355': 'Trial',
  '1272356': 'Expired'
};

// ===== Storage Helpers =====
export const getStoredOnboardingFlag = () => {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
};

export const parseOnboardingParam = (value) => {
  if (value === null) return null;
  const lowered = value.toLowerCase();
  if (lowered === '0' || lowered === 'false' || lowered === 'no') {
    return false;
  }

  if (lowered === '1' || lowered === 'true' || lowered === 'yes') {
    return true;
  }

  const numeric = Number.parseInt(value, 10);
  if (!Number.isNaN(numeric)) {
    return numeric !== 0;
  }

  return true;
};

// ===== Cookie Helpers =====
export const readUserCookie = () => {
  if (typeof document === 'undefined') return null;
  const cookieString = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${USER_COOKIE_NAME}=`));

  if (!cookieString) {
    return null;
  }

  try {
    const value = cookieString.split('=')[1];
    return JSON.parse(decodeURIComponent(value));
  } catch (error) {
    console.error('Failed to parse user cookie', error);
    return null;
  }
};

export const writeUserCookie = (updates, authTimestampOverride) => {
  if (typeof document === 'undefined') return;

  const existing = readUserCookie() || {};
  const timestamp = authTimestampOverride ?? existing.authTimestamp;
  
  const merged = {
    ...existing,
    ...updates,
    authTimestamp: timestamp // Store the timestamp in the cookie data
  };

  let expiresSegment = '';

  if (timestamp && Number.isFinite(Number(timestamp))) {
    const expiryDate = new Date((Number(timestamp) + WINDOW_SECONDS) * 1000);
    expiresSegment = `; expires=${expiryDate.toUTCString()}`;
  }

  const secureSegment = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${USER_COOKIE_NAME}=${encodeURIComponent(JSON.stringify(merged))}${expiresSegment}; path=/; SameSite=Lax${secureSegment}`;
};

// ===== Debug Helper =====
export const debugLog = (...args) => {
  if (process.env.NODE_ENV !== 'production') {
    console.log(...args);
  }
};

// ===== Auth Token Validation =====
function tinyChecksum(ts) {
  // small deterrent to casual tampering, must match generator in CF button
  return ((ts % 97) + 11).toString();
}

export function parseAuth(raw) {
  if (!raw) return { ok: false, reason: 'missing_token' };
  const parts = raw.split('.');
  if (parts.length !== 2) return { ok: false, reason: 'bad_format' };
  const ts = Number(parts[0]);
  const sum = parts[1];
  if (!Number.isFinite(ts)) return { ok: false, reason: 'bad_timestamp' };
  if (tinyChecksum(ts) !== sum) return { ok: false, reason: 'bad_checksum' };
  return { ok: true, ts };
}

export function withinWindow(ts, windowSecs = WINDOW_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  return Math.abs(now - ts) <= windowSecs;
}