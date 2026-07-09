import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Platform } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { api } from "@/src/api";

type User = {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  premium: boolean;
};

type AuthState = {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, code: string, name?: string) => Promise<void>;
};

const AuthContext = createContext<AuthState>({} as AuthState);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const token = await api.getToken();
      if (!token) {
        setUser(null);
        return;
      }
      const me = await api.get<User>("/auth/me");
      setUser(me);
    } catch {
      await api.clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const processSessionId = useCallback(async (sessionId: string) => {
    const data = await api.post<{ session_token: string; user: User }>("/auth/session", {
      session_id: sessionId,
    });
    await api.setToken(data.session_token);
    setUser(data.user);
  }, []);

  const signIn = useCallback(async () => {
    const redirectUrl =
      Platform.OS === "web"
        ? window.location.origin + "/"
        : Linking.createURL("auth");
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    if (Platform.OS === "web") {
      window.location.href = authUrl;
      return;
    }
    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
    if (result.type === "success" && result.url) {
      const url = result.url;
      const frag = url.includes("#") ? url.split("#")[1] : url.split("?")[1] || "";
      const params = new URLSearchParams(frag);
      const sessionId = params.get("session_id");
      if (sessionId) {
        setLoading(true);
        await processSessionId(sessionId);
        setLoading(false);
      }
    }
  }, [processSessionId]);

  const signOut = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {}
    await api.clearToken();
    setUser(null);
  }, []);

  const sendOtp = useCallback(async (phone: string) => {
    await api.post("/auth/phone/send", { phone });
  }, []);

  const verifyOtp = useCallback(async (phone: string, code: string, name?: string) => {
    const data = await api.post<{ session_token: string; user: User }>("/auth/phone/verify", {
      phone, code, name,
    });
    await api.setToken(data.session_token);
    setUser(data.user);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut, refresh: loadMe, sendOtp, verifyOtp }}>
      {children}
    </AuthContext.Provider>
  );
}
