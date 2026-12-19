import { SESSION_COOKIE, SESSION_SECONDS, OAUTH_COOKIE, STATE_SECONDS, randomToken, signToken, verifyToken, safeReturnTo, getCookie, cookie, toBase64Url, type Identity } from "../lib/session";

type OAuthState = { state: string; verifier: string; returnTo: string };
function redirect(location: string, cookies: string[] = []) {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  for (const value of cookies) headers.append("Set-Cookie", value);
  return new Response(null, { status: 303, headers });
}
function failure(request: Request) {
  return redirect("/?auth_error=1", [cookie(OAUTH_COOKIE, "", 0, request)]);
}
function configured(env: Cloudflare.Env) {
  return !!env.GITHUB_CLIENT_ID && !!env.GITHUB_CLIENT_SECRET && !!env.SESSION_SECRET && env.SESSION_SECRET.length >= 32;
}
export async function authRoute(request: Request, env: Cloudflare.Env) {
  const url = new URL(request.url);
  if (request.method !== "GET") return new Response("Method not allowed", { status: 405 });
  if (url.pathname === "/auth/logout") {
    if (request.headers.get("sec-fetch-site") === "cross-site") return new Response("Invalid origin", { status: 403 });
    return redirect(safeReturnTo(url.searchParams.get("return_to")), [cookie(SESSION_COOKIE, "", 0, request),cookie(OAUTH_COOKIE,"",0,request)]);
  }
  if (!configured(env)) return new Response("Sign-in is not configured. The site owner must set GitHub OAuth and session secrets.", { status: 503, headers: {"Cache-Control":"no-store"} });
  const redirectUri = url.origin + "/auth/callback";
  if (url.pathname === "/auth/login") {
    const data: OAuthState = { state: randomToken(), verifier: randomToken(), returnTo: safeReturnTo(url.searchParams.get("return_to")) };
    const challenge = toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data.verifier))));
    const oauth = new URL("https://github.com/login/oauth/authorize");
    oauth.search = new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID!, redirect_uri: redirectUri, scope: "read:user user:email", state: data.state, code_challenge: challenge, code_challenge_method: "S256" }).toString();
    const signed = await signToken("oauth", data, env.SESSION_SECRET!, STATE_SECONDS);
    return redirect(oauth.toString(), [cookie(OAUTH_COOKIE, signed, STATE_SECONDS, request)]);
  }
  if (url.pathname !== "/auth/callback") return new Response("Not found", { status: 404 });
  const data = await verifyToken<OAuthState>("oauth", getCookie(request, OAUTH_COOKIE), env.SESSION_SECRET);
  const code = url.searchParams.get("code");
  if (!data || !code || url.searchParams.get("state") !== data.state) { console.warn("[alongside-auth] Invalid OAuth state or missing code"); return failure(request); }
  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.GITHUB_CLIENT_ID!, client_secret: env.GITHUB_CLIENT_SECRET!, code, redirect_uri: redirectUri, code_verifier: data.verifier })
    });
    const token = await tokenResponse.json() as { access_token?: string; error?: string };
    if (!tokenResponse.ok || !token.access_token) { console.warn("[alongside-auth] Token exchange failed:", tokenResponse.status, token.error); return failure(request); }
    const headers = { Authorization: "Bearer " + token.access_token, Accept: "application/vnd.github+json", "User-Agent": "Alongside" };
    const [profileResponse, emailResponse] = await Promise.all([
      fetch("https://api.github.com/user", { headers }),
      fetch("https://api.github.com/user/emails", { headers })
    ]);
    if (!profileResponse.ok || !emailResponse.ok) { console.warn("[alongside-auth] Profile request failed:", profileResponse.status, emailResponse.status); return failure(request); }
    const profile = await profileResponse.json() as { id: number; login: string; name?: string | null };
    const emails = await emailResponse.json() as Array<{email:string;verified:boolean;primary:boolean}>;
    const verified = Array.isArray(emails) && emails.find(email => email.primary && email.verified && typeof email.email === "string");
    if (!verified || !Number.isSafeInteger(profile.id) || profile.id <= 0) { console.warn("[alongside-auth] No verified primary email or invalid user identity"); return failure(request); }
    const identity: Identity = { id: "github:" + profile.id, email: verified.email.slice(0,254), name: (profile.name || profile.login || "Customer").slice(0,100) };
    const signed = await signToken("session", identity, env.SESSION_SECRET!, SESSION_SECONDS);
    return redirect(safeReturnTo(data.returnTo), [cookie(SESSION_COOKIE, signed, SESSION_SECONDS, request),cookie(OAUTH_COOKIE,"",0,request)]);
  } catch { return failure(request); }
}
