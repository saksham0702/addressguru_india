"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { ENV } from "@/config/env";
import { apiClient } from "@/lib/http/apiClient";
import { User, UserRole } from "@/types";
import { MOCK_USER } from "@/data/mock";

interface AuthContextType {
  user: User | null;
  authReady: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  city: string;
  setCity: (cityName: string) => void;
  login: (email: string, role?: UserRole, name?: string, password?: string) => Promise<User>;
  register: (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    countryCode?: string;
  }) => Promise<{ email: string; otpSent: boolean; devOtp?: string }>;
  verifyEmailOtp: (email: string, otp: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<{ email: string; otpSent: boolean; devOtp?: string } | void>;
  logout: () => void;
  updateProfile: (updates: Partial<User>) => void;
  revealCount: number;
  canRevealPhone: () => boolean;
  registerPhoneReveal: () => void;
  loginModalOpen: boolean;
  loginRedirectTo?: string;
  openLoginModal: (redirectTo?: string) => void;
  closeLoginModal: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_USER_KEY = "ag_india_auth_user";
const AUTH_TOKEN_KEY = "ag_token";
const REFRESH_TOKEN_KEY = "ag_refresh_token";

function syncAuthCookie(token: string | null) {
  if (typeof document === "undefined") return;
  if (token) {
    document.cookie = `accessToken=${encodeURIComponent(token)}; Path=/; SameSite=Lax; Max-Age=604800`;
  } else {
    document.cookie = "accessToken=; Path=/; SameSite=Lax; Max-Age=0";
  }
}

function mapApiRole(roles?: string[]): UserRole {
  const normalized = (roles || []).map((r) => String(r).toUpperCase());
  if (normalized.includes("ADMIN")) return "admin";
  if (normalized.includes("MODERATOR") || normalized.includes("EDITOR")) return "editor";
  return "user";
}

function mapApiUser(raw: any, defaultCity: string): User {
  return {
    id: String(raw?.id ?? ""),
    name: raw?.name || raw?.email?.split("@")[0] || "Business Partner",
    email: raw?.email || "",
    phone: raw?.mobileNumber || raw?.phone || "",
    role: mapApiRole(raw?.roles),
    status: "active",
    city: raw?.city || defaultCity,
    avatar: raw?.photoUrl || raw?.avatar || "/assets/default-avatar.png",
    isOnline: true,
    createdAt: raw?.createdAt || new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [city, setCityState] = useState<string>(ENV.DEFAULT_CITY);
  const [revealCount, setRevealCount] = useState<number>(0);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [loginRedirectTo, setLoginRedirectTo] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedCity = localStorage.getItem("ag_selected_city");
      if (savedCity) setCityState(savedCity);

      const urlParams = new URLSearchParams(window.location.search);
      const urlImpToken = urlParams.get("impersonate");
      if (urlImpToken) {
        sessionStorage.setItem("impersonationToken", urlImpToken);
        sessionStorage.setItem("impersonationExpiresAt", String(Date.now() + 10 * 60 * 1000));
        urlParams.delete("impersonate");
        const cleanSearch = urlParams.toString();
        const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", cleanUrl);
      }

      const impToken = urlImpToken || sessionStorage.getItem("impersonationToken");
      const impExpires = Number(sessionStorage.getItem("impersonationExpiresAt") || 0);
      const validImpToken = impToken && (!impExpires || impExpires > Date.now()) ? impToken : null;
      if (impToken && !validImpToken) {
        sessionStorage.removeItem("impersonationToken");
        sessionStorage.removeItem("impersonationExpiresAt");
      }
      const savedToken =
        validImpToken ||
        localStorage.getItem(AUTH_TOKEN_KEY) ||
        localStorage.getItem("authToken") ||
        localStorage.getItem("token");

      if (!ENV.USE_MOCK_DATA) {
        if (!savedToken) {
          localStorage.removeItem(AUTH_USER_KEY);
          syncAuthCookie(null);
          setUser(null);
          setAuthReady(true);
          return;
        }
        if (!validImpToken) syncAuthCookie(savedToken);
        apiClient
          .get<any>("/auth/me", undefined, { token: savedToken })
          .then((me) => {
            if (me) {
              const mapped = mapApiUser(me, savedCity || ENV.DEFAULT_CITY);
              setUser(mapped);
              if (!validImpToken) {
                localStorage.setItem(AUTH_USER_KEY, JSON.stringify(mapped));
              }
            } else {
              apiClient.clearStoredAuth();
              setUser(null);
            }
          })
          .catch(() => {
            apiClient.clearStoredAuth();
            setUser(null);
          })
          .finally(() => setAuthReady(true));
        return;
      }

      try {
        const storedUser = localStorage.getItem(AUTH_USER_KEY);
        if (storedUser) {
          const parsed = JSON.parse(storedUser) as User;
          if (parsed && parsed.email) {
            setUser(parsed);
          }
        }
      } catch {
        localStorage.removeItem(AUTH_USER_KEY);
      }
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSessionExpired = () => {
      apiClient.clearStoredAuth();
      setUser(null);
      setLoginModalOpen(false);
      const p = window.location.pathname || "";
      if ((p.startsWith("/admin") && !p.startsWith("/admin/login")) || p.startsWith("/dashboard")) {
        window.location.replace("/");
      }
    };
    window.addEventListener("ag:session-expired", onSessionExpired);
    return () => window.removeEventListener("ag:session-expired", onSessionExpired);
  }, []);

  const setCity = (cityName: string) => {
    setCityState(cityName);
    if (typeof window !== "undefined") {
      localStorage.setItem("ag_selected_city", cityName);
    }
  };

  const openLoginModal = (redirectTo?: string) => {
    setLoginRedirectTo(redirectTo);
    setLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setLoginModalOpen(false);
    setLoginRedirectTo(undefined);
  };

  const login = async (
    email: string,
    role: UserRole = "user",
    name?: string,
    password: string = "User@12345"
  ) => {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.post<{
        user: any;
        tokens: { accessToken: string; refreshToken?: string };
      }>("/auth/login", { email, password });

      const accessToken = res?.tokens?.accessToken;
      if (accessToken && typeof window !== "undefined") {
        localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
        syncAuthCookie(accessToken);
        if (res?.tokens?.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, res.tokens.refreshToken);
        }
      }
      const mapped = mapApiUser(res?.user || { email, name }, city);
      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(mapped));
      }
      setUser(mapped);
      setRevealCount(0);
      return mapped;
    }

    const newUser: User = {
      id: role === "admin" || role === "editor" ? MOCK_USER.id : `usr-${Date.now()}`,
      name:
        name ||
        (role === "admin"
          ? "Vikram Sharma (Admin)"
          : role === "editor"
            ? "Pooja Verma (Editor)"
            : email.split("@")[0] || "Business Partner"),
      email,
      phone: "+91 98112 34567",
      role,
      status: "active",
      city,
      avatar: "/assets/default-avatar.png",
      isOnline: true,
      createdAt: new Date().toISOString(),
    };
    if (typeof window !== "undefined") {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(newUser));
    }
    setUser(newUser);
    setRevealCount(0);
    setLoginModalOpen(false);
    return newUser;
  };

  const register = async (input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    countryCode?: string;
  }) => {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<{ email: string; otpSent: boolean; devOtp?: string }>(
        "/auth/register",
        input
      );
    }
    await login(input.email, "user", input.name, input.password);
    return { email: input.email, otpSent: true };
  };

  const verifyEmailOtp = async (email: string, otp: string) => {
    if (!ENV.USE_MOCK_DATA) {
      const res = await apiClient.post<{
        user: any;
        tokens: { accessToken: string; refreshToken?: string };
      }>("/auth/verify-email-otp", { email, otp });

      const accessToken = res?.tokens?.accessToken;
      if (accessToken && typeof window !== "undefined") {
        localStorage.setItem(AUTH_TOKEN_KEY, accessToken);
        syncAuthCookie(accessToken);
        if (res?.tokens?.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, res.tokens.refreshToken);
        }
      }
      const mapped = mapApiUser(res?.user || { email }, city);
      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(mapped));
      }
      setUser(mapped);
      setRevealCount(0);
      return;
    }
    await login(email, "user");
  };

  const resendEmailOtp = async (email: string) => {
    if (!ENV.USE_MOCK_DATA) {
      return apiClient.post<{ email: string; otpSent: boolean; devOtp?: string }>(
        "/auth/resend-otp",
        { email }
      );
    }
  };

  const logout = () => {
    if (!ENV.USE_MOCK_DATA) {
      apiClient.post("/auth/logout", {}).catch(() => {});
    }
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("impersonationToken");
      sessionStorage.removeItem("impersonationExpiresAt");
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem("authToken");
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(AUTH_USER_KEY);
      syncAuthCookie(null);
    }
    setUser(null);
  };

  const updateProfile = (updates: Partial<User>) => {
    if (!ENV.USE_MOCK_DATA) {
      apiClient
        .put("/users/me", {
          ...(updates.name !== undefined ? { name: updates.name } : {}),
          ...(updates.email !== undefined ? { email: updates.email } : {}),
          ...(updates.phone !== undefined ? { mobileNumber: updates.phone } : {}),
          ...((updates as any).countryCode !== undefined ? { countryCode: (updates as any).countryCode } : {}),
          ...(updates.bio !== undefined ? { bio: updates.bio } : {}),
          ...(updates.avatar !== undefined ? { photoUrl: updates.avatar } : {}),
        })
        .catch(() => {});
    }
    setUser((prev) => {
      if (!prev) return null;
      const next = { ...prev, ...updates };
      if (typeof window !== "undefined") {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(next));
      }
      return next;
    });
  };

  const canRevealPhone = () => {
    if (user) return true;
    return revealCount < 2;
  };

  const registerPhoneReveal = () => {
    setRevealCount((c) => c + 1);
  };

  const isAdmin = user?.role === "admin" || user?.role === "editor";
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAuthenticated,
        isAdmin,
        city,
        setCity,
        login,
        register,
        verifyEmailOtp,
        resendEmailOtp,
        logout,
        updateProfile,
        revealCount,
        canRevealPhone,
        registerPhoneReveal,
        loginModalOpen,
        loginRedirectTo,
        openLoginModal,
        closeLoginModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
