import { API } from "./env";

export interface Session {
  token: string;
  email: string;
}

const SESSION_KEY = "lumen_admin_session";
const VERIFIER_KEY = "lumen_admin_sign_in";

/**
 * `npm run dev` with VITE_AUTH_TOKEN only: the backend's MOCK_ADMIN_TOKEN.
 * Production builds drop it, so no admin token ends up in the bundle.
 */
export const devToken: string | null = import.meta.env.DEV ? import.meta.env.VITE_AUTH_TOKEN || null : null;

function readSession(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null;
  } catch {
    return null;
  }
}

let current = readSession();
const listeners = new Set<() => void>();

function setSession(next: Session | null) {
  current = next;
  if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  else localStorage.removeItem(SESSION_KEY);
  for (const listener of listeners) listener();
}

// Signing in or out in another tab applies here too.
window.addEventListener("storage", (event) => {
  if (event.key !== SESSION_KEY && event.key !== null) return;
  current = readSession();
  for (const listener of listeners) listener();
});

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSession = () => current;

export const accessToken = () => devToken ?? current?.token ?? null;

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Opens Google. Only this tab keeps the verifier, so only it can finish the sign-in. */
export async function startSignIn() {
  const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const { url } = await post<{ url: string }>("google", { app: "admin", challenge: base64Url(new Uint8Array(hash)) });
  sessionStorage.setItem(VERIFIER_KEY, verifier);
  window.location.assign(url);
}

/** The API sends the browser back with `?code=` or `?error=`. Resolves to false when sign-in failed. */
async function finishSignIn(): Promise<boolean> {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (!code && !params.has("error")) return true;
  const verifier = sessionStorage.getItem(VERIFIER_KEY);
  sessionStorage.removeItem(VERIFIER_KEY);
  window.history.replaceState(null, "", window.location.pathname + window.location.hash);
  if (!code || !verifier) return false;
  try {
    const { token, email } = await post<Session>("session", { code, verifier });
    setSession({ token, email });
    return true;
  } catch {
    return false;
  }
}

/** Runs once per page load, before anything is shown. */
export const signInFinished = finishSignIn();

export async function signOut() {
  const token = current?.token;
  setSession(null);
  if (!token) return;
  try {
    await fetch(`${API}/auth/session`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
  } catch {
    // Already signed out here; the session expires by itself in the API.
  }
}
