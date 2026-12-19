import assert from "node:assert/strict";
import { build } from "esbuild";
const bundle = await build({stdin:{contents:'export * from "./lib/session"; export {authRoute} from "./worker/oauth"',resolveDir:process.cwd(),loader:"ts"},bundle:true,write:false,format:"esm",platform:"node"});
const { signToken, verifyToken, authenticate, safeReturnTo, getCookie, authRoute } = await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const env={SESSION_SECRET:"a-qa-only-strong-secret-not-for-production",ALONGSIDE_ADMIN_EMAIL:"admin@example.test",GITHUB_CLIENT_ID:"test-client",GITHUB_CLIENT_SECRET:"test-secret"};
const identity={id:"github:123",email:"admin@example.test",name:"QA"};
const session=await signToken("session",identity,env.SESSION_SECRET,60);
const req=(cookie="")=>new Request("https://example.test/",{headers:{cookie}});
assert.equal((await authenticate(req("alongside_session="+session),env)).admin,true);
assert.equal(await authenticate(req("alongside_session="+session+"x"),env),null);
assert.equal(await authenticate(req("alongside_session="+session),{...env,SESSION_SECRET:"wrong-but-still-long-enough-secret-value"}),null);
assert.equal(await verifyToken("oauth",session,env.SESSION_SECRET),null);
assert.equal(await verifyToken("session",await signToken("session",identity,env.SESSION_SECRET,-1),env.SESSION_SECRET),null);
assert.equal(safeReturnTo("//evil.test"),"/");
assert.equal(safeReturnTo("/\\evil.test"),"/");
assert.equal(safeReturnTo("/?tab=book"),"/?tab=book");
const login=await authRoute(new Request("https://example.test/auth/login?return_to=%2F%3Ftab%3Dbook"),env);
assert.equal(login.status,303);
const authURL=new URL(login.headers.get("location"));
assert.equal(authURL.origin,"https://github.com");
assert.equal(authURL.searchParams.get("code_challenge_method"),"S256");
const oauthCookie=login.headers.get("set-cookie").split(";")[0];
assert.match(login.headers.get("set-cookie"),/HttpOnly.*SameSite=Lax.*Secure/);
let callback=await authRoute(new Request("https://example.test/auth/callback?code=qa&state=wrong",{headers:{cookie:oauthCookie}}),env);
assert.equal(callback.headers.get("location"),"/?auth_error=1");
// Mock only external OAuth endpoints. Real GitHub login requires credentials.
const nativeFetch=globalThis.fetch;
globalThis.fetch=async (url,options)=>{
 if(url.includes("access_token")){assert.equal(options.body.get("code"),"qa");assert.ok(options.body.get("code_verifier"));return Response.json({access_token:"qa-token"})}
 if(url.endsWith("/user"))return Response.json({id:123,name:"QA",login:"qa"});
 if(url.endsWith("/emails"))return Response.json([{email:"admin@example.test",primary:true,verified:true}]);
 throw Error("Unexpected OAuth URL");
};
try{
 callback=await authRoute(new Request("https://example.test/auth/callback?code=qa&state="+authURL.searchParams.get("state"),{headers:{cookie:oauthCookie}}),env);
 assert.equal(callback.headers.get("location"),"/?tab=book");
 const signed=callback.headers.getSetCookie()[0].split(";")[0];
 assert.equal((await authenticate(req(signed),env)).id,"github:123");
 const logout=await authRoute(new Request("https://example.test/auth/logout",{headers:{cookie:signed}}),env);
 assert.match(logout.headers.get("set-cookie"),/Max-Age=0/);
}finally{globalThis.fetch=nativeFetch}
console.log("OAuth, signed session, tamper/expiry, redirect and logout tests passed.");
