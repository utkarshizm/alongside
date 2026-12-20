declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    AI?: {run:(model:string,input:{text:string[]}|Record<string,unknown>)=>Promise<unknown>};
    ASSETS: Fetcher;
    GITHUB_CLIENT_ID?: string;
    GITHUB_CLIENT_SECRET?: string;
    SESSION_SECRET?: string;
    ALONGSIDE_ADMIN_EMAIL?: string;
  }
}
