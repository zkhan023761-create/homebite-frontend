import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { apiGet, apiPatch, apiPost, clearStoredToken, getStoredToken, saveStoredToken } from "@/api/client";
import type { User } from "@/types";

interface AuthResponse {
  accessToken?: string;
  token?: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authError: string;
  refreshUser: () => Promise<void>;
  signIn: (identity: string, password: string, persist: boolean) => Promise<User>;
  signUp: (payload: Record<string, unknown>) => Promise<User>;
  googleSignIn: (idToken: string, role: string) => Promise<User>;
  updateProfile: (payload: Partial<User>) => Promise<User>;
  upgradeSubscription: (plan: "free" | "premium") => Promise<User>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [authError, setAuthError] = useState("");

  const refreshUser = useCallback(async () => {
    const tok = getStoredToken();
    if (!tok) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setAuthError("");
    try {
      const me = await apiGet<User>("/auth/me");
      setUser(me);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 401 || status === 403) {
        clearStoredToken();
        setUser(null);
      } else {
        setAuthError((err as Error)?.message || "Could not verify session.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  async function signIn(identity: string, password: string, persist: boolean): Promise<User> {
    const res = await apiPost<AuthResponse>("/auth/login", { identity: identity.trim(), password });
    const tok = res.accessToken || res.token;
    if (tok) saveStoredToken(tok, persist);
    setUser(res.user);
    return res.user;
  }

  async function signUp(payload: Record<string, unknown>): Promise<User> {
    const res = await apiPost<AuthResponse>("/auth/register", payload);
    const tok = res.accessToken || res.token;
    if (tok) saveStoredToken(tok, true);
    setUser(res.user);
    return res.user;
  }

  async function googleSignIn(idToken: string, role: string): Promise<User> {
    const res = await apiPost<AuthResponse>("/auth/google", { idToken, role });
    const tok = res.accessToken || res.token;
    if (tok) saveStoredToken(tok, true);
    setUser(res.user);
    return res.user;
  }

  async function updateProfile(payload: Partial<User>): Promise<User> {
    const updated = await apiPatch<User>("/auth/me", payload);
    setUser(updated);
    return updated;
  }

  async function upgradeSubscription(plan: "free" | "premium"): Promise<User> {
    const res = await apiPost<{ user: User }>("/auth/subscription", { plan });
    setUser(res.user);
    return res.user;
  }

  function signOut() {
    clearStoredToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, authError, refreshUser, signIn, signUp, googleSignIn, updateProfile, upgradeSubscription, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
