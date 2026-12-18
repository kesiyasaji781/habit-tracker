const RENDER_BACKEND_URL = 'https://habit-tracker1-yaaf.onrender.com';
const DEFAULT_TIMEOUT_MS = 65000;

const STORAGE_KEYS = {
  user: 'habit_tracker_user',
  dashboardPrefix: 'habit_tracker_dashboard_',
  profilePrefix: 'habit_tracker_profile_',
};

export function getCachedUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user) {
  try {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.user);
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function getCachedData(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setCachedData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function getDashboardCacheKey(userId) {
  return `${STORAGE_KEYS.dashboardPrefix}${userId}`;
}

export function getProfileCacheKey(userId) {
  return `${STORAGE_KEYS.profilePrefix}${userId}`;
}

export function clearCachedSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.user);
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith(STORAGE_KEYS.dashboardPrefix) ||
          k.startsWith(STORAGE_KEYS.profilePrefix))
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }
}

export async function safeFetch(url, options = {}) {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...restOptions } = options;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // If hosted on GitHub Pages (github.io), point /api requests to Render backend
    const isGithubPages = window.location.hostname.includes('github.io');
    const fullUrl =
      isGithubPages && url.startsWith('/api')
        ? `${RENDER_BACKEND_URL}${url}`
        : url;

    // Send session cookies with fetch requests
    const fetchOptions = {
      credentials: 'include',
      ...restOptions,
      signal: restOptions.signal || controller.signal,
    };

    const response = await fetch(fullUrl, fetchOptions);

    // Check if the response is unauthorized (401) and not part of auth routes (like login)
    if (response.status === 401 && !url.includes('/api/auth/')) {
      const err = new Error('Session expired or unauthorized. Please login.');
      err.isUnauthorized = true;
      throw err;
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      if (!response.ok) {
        const err = new Error(data.error || `Request failed with status ${response.status}`);
        err.isHttpError = true;
        throw err;
      }
      return data;
    }

    // Handle HTML/text or empty error responses
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(
          'API endpoint not found (404). If you are hosting on Netlify, you must deploy and configure a backend proxy.'
        );
      }
      throw new Error(`Server returned error: ${response.status} ${response.statusText}`);
    }

    throw new Error('Server returned an unexpected non-JSON response.');
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. The server may still be waking up — please try again.');
    }
    // If it's already our custom Error, rethrow it
    if (
      err.isUnauthorized ||
      err.isHttpError ||
      (err.message &&
        (err.message.includes('API endpoint') ||
          err.message.includes('Server returned') ||
          err.message.includes('unauthorized') ||
          err.message.includes('Session expired')))
    ) {
      throw err;
    }
    throw new Error(`Network error: ${err.message}. Ensure backend is online.`);
  } finally {
    clearTimeout(timeoutId);
  }
}
