/** Independent session authentication for the GitHub-hosted edition. */
const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const SESSION_COOKIE = "alongside_session";
export const OAUTH_COOKIE = "alongside_oauth";
export const SESSION_SECONDS = 8 * 60 * 60;
export const STATE_SECONDS = 10 * 60;
export type Identity = { id: string; email: string; name: string };
type SecretEnv = { SESSION_SECRET?: string; ALONGSIDE_ADMIN_EMAIL?: string };

export const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
function fromBase64Url(text: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw Error("Invalid encoding");
  return Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
}
async function key(secret: string) {
  if (secret.length < 32) throw Error("SESSION_SECRET must contain at least 32 characters");
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
export function randomToken() {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}
export async function signToken<T extends object>(purpose: string, data: T, secret: string, lifetime: number) {
  const body = toBase64Url(encoder.encode(JSON.stringify({ purpose, data, exp: Math.floor(Date.now() / 1000) + lifetime })));
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), encoder.encode(body)));
  return body + "." + toBase64Url(signature);
}
export async function verifyToken<T>(purpose: string, token: string | undefined, secret: string | undefined): Promise<T | null> {
  if (!token || !secret || token.length > 4096) return null;
  try {
    const [body, signature, extra] = token.split(".");
    if (!body || !signature || extra !== undefined) return null;
    if (!await crypto.subtle.verify("HMAC", await key(secret), fromBase64Url(signature), encoder.encode(body))) return null;
    const decoded = JSON.parse(decoder.decode(fromBase64Url(body)));
    if (decoded.purpose !== purpose || typeof decoded.exp !== "number" || decoded.exp <= Math.floor(Date.now()/1000)) return null;
    return decoded.data as T;
  } catch { return null; }
}
export function getCookie(request: Request, name: string) {
  for (const value of (request.headers.get("cookie") || "").split(";")) {
    const [key, ...parts] = value.trim().split("=");
    if (key === name) return parts.join("=");
  }
}
export function cookie(name: string, value: string, maxAge: number, request: Request) {
  const secure = new URL(request.url).protocol === "https:";
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}
export function safeReturnTo(value: string | null | undefined) {
  try {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
    const url = new URL(value, "https://alongside.invalid");
    if (url.origin !== "https://alongside.invalid" || url.pathname !== "/") return "/";
    return url.pathname + url.search + url.hash;
  } catch { return "/"; }
}
export async function authenticate(request: Request, env: SecretEnv) {
  const user = await verifyToken<Identity>("session", getCookie(request, SESSION_COOKIE), env.SESSION_SECRET);
  if (!user || !/^github:[0-9]+$/.test(user.id) || typeof user.email !== "string" || !user.email.includes("@") || typeof user.name !== "string") return null;
  const adminEmail = env.ALONGSIDE_ADMIN_EMAIL?.trim().toLowerCase();
  return { ...user, admin: !!adminEmail && user.email.toLowerCase() === adminEmail };
}
