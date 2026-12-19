import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "../lib/api";

export type SiteData = {
  brand: any;
  home: any;
  about: any;
  members: any[];
  socials: any[];
  contact: any;
  cancelPolicy: any;
  mockPayments?: boolean;
};

type Ctx = {
  site: SiteData | null;
  user: any | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  refreshSite: () => Promise<void>;
  logout: () => Promise<void>;
};

const AppContext = createContext<Ctx>({
  site: null,
  user: null,
  loading: true,
  refreshUser: async () => {},
  refreshSite: async () => {},
  logout: async () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<SiteData | null>(null);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSite = useCallback(async () => {
    const r = await api("/api/site");
    if (r.ok) {
      const { ok, ...rest } = r as any;
      setSite(rest);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const r = await api("/api/auth/me");
    if (r.ok) setUser(r.user || null);
  }, []);

  useEffect(() => {
    Promise.all([refreshSite(), refreshUser()]).finally(() => setLoading(false));
  }, [refreshSite, refreshUser]);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  return (
    <AppContext.Provider value={{ site, user, loading, refreshUser, refreshSite, logout }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
