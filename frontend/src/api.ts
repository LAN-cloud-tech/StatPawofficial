import { storage } from "@/src/utils/storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;
const TOKEN_KEY = "statpaw_session_token";

export const api = {
  async getToken(): Promise<string | null> {
    return (await storage.secureGet<string>(TOKEN_KEY, "")) || null;
  },
  async setToken(token: string) {
    await storage.secureSet(TOKEN_KEY, token);
  },
  async clearToken() {
    await storage.secureRemove(TOKEN_KEY);
  },
  async request<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
    const token = await this.getToken();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(opts.headers as Record<string, string>),
    };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    const res = await fetch(`${BASE}/api${path}`, { ...opts, headers });
    if (!res.ok) {
      let detail = "Request failed";
      try {
        const j = await res.json();
        detail = j.detail || detail;
      } catch {}
      const err: any = new Error(detail);
      err.status = res.status;
      throw err;
    }
    if (res.status === 204) return {} as T;
    return res.json();
  },
  get<T = any>(p: string) {
    return this.request<T>(p);
  },
  post<T = any>(p: string, body?: any) {
    return this.request<T>(p, { method: "POST", body: JSON.stringify(body || {}) });
  },
  put<T = any>(p: string, body?: any) {
    return this.request<T>(p, { method: "PUT", body: JSON.stringify(body || {}) });
  },
  del<T = any>(p: string) {
    return this.request<T>(p, { method: "DELETE" });
  },
  baseUrl: BASE,
};
