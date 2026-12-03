import { clearCurrentEmail } from "../api/localStorageDb";

export const AUTH_CHANGED_EVENT = "hurios-auth-changed";

const TOKEN_KEY = "hurios_token";
const ROLE_KEY = "hurios_role";
const AUTH_MESSAGE_KEY = "hurios_auth_message";
const TAB_INIT_KEY = "hurios_tab_session_initialized";
const LOGGED_OUT_KEY = "hurios_tab_logged_out";
const DEFAULT_EXPIRED_MESSAGE = "Tu sesion expiro. Inicia sesion de nuevo.";

let legacyAuthPurged = false;

function purgeLegacyLocalStorageAuth(force = false) {
  if (typeof window === "undefined") return;
  if (!force && legacyAuthPurged) return;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(ROLE_KEY);
    legacyAuthPurged = true;
  } catch {
    // ignore storage errors
  }
}

function notifyAuthChanged() {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
  } catch {
    // ignore
  }
}

function isJwtExpired(token: string): boolean {
  if (typeof window === "undefined" || typeof window.atob !== "function") {
    return false;
  }
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const payload = JSON.parse(window.atob(padded)) as { exp?: unknown };
    return typeof payload?.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

export function saveToken(token: string) {
  if (typeof window === "undefined") return;
  try {
    // Guardar solo en sessionStorage mantiene cada pestaña aislada y evita sesiones heredadas
    window.sessionStorage.setItem(TOKEN_KEY, token);
    window.sessionStorage.removeItem(LOGGED_OUT_KEY);
    purgeLegacyLocalStorageAuth(true);
    notifyAuthChanged();
  } catch {
    // ignore
  }
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    purgeLegacyLocalStorageAuth();
    const raw = window.sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const token = raw.trim();
    if (!token || token === "null" || token === "undefined") {
      return null;
    }
    if (isJwtExpired(token)) {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(ROLE_KEY);
      window.sessionStorage.removeItem(TAB_INIT_KEY);
      clearCurrentEmail();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

export function clearToken() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(ROLE_KEY);
    window.sessionStorage.removeItem(TAB_INIT_KEY);
    window.sessionStorage.removeItem(LOGGED_OUT_KEY);
    purgeLegacyLocalStorageAuth(true);
    clearCurrentEmail();
    notifyAuthChanged();
  } catch {
    // ignore
  }
}

export function saveRole(role: string) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ROLE_KEY, role);
    purgeLegacyLocalStorageAuth(true);
    notifyAuthChanged();
  } catch {
    // ignore
  }
}

export function getRole(): string | null {
  if (typeof window === "undefined") return null;
  try {
    if (!getToken()) return null;
    const raw = window.sessionStorage.getItem(ROLE_KEY);
    const role = raw ? raw.trim() : "";
    return role ? role : null;
  } catch {
    return null;
  }
}

export function isAdminSession(): boolean {
  return Boolean(getToken()) && getRole() === "ADMINISTRADOR";
}

export function redirectToLoginForExpiredSession(
  message: string = DEFAULT_EXPIRED_MESSAGE,
) {
  if (typeof window === "undefined") {
    return;
  }

  clearToken();
  window.sessionStorage?.setItem(AUTH_MESSAGE_KEY, message);

  if (window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
}

export function consumeAuthMessage(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const message = window.sessionStorage?.getItem(AUTH_MESSAGE_KEY) || null;

  if (message) {
    window.sessionStorage?.removeItem(AUTH_MESSAGE_KEY);
  }

  return message;
}

export function handleUnauthorizedResponse(
  message: string = DEFAULT_EXPIRED_MESSAGE,
): never {
  redirectToLoginForExpiredSession(message);
  throw new Error(message);
}
