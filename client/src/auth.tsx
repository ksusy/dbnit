import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { API_MODE, fetchMe, login, logout, register } from "./api";
import type { User } from "./api";
import type { Credentials } from "../../server/src/schemas/auth";

interface Auth {
  user: User | null;
  // True until the first /auth/me answer, so the header does not flash "Sign in"
  checking: boolean;
  signIn: (credentials: Credentials) => Promise<void>;
  register: (credentials: Credentials) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<Auth | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // The read-only build has no API, so there is nothing to check
  const [checking, setChecking] = useState(API_MODE);

  useEffect(() => {
    if (!API_MODE) {
      return;
    }
    let ignore = false;
    // 401 and a dead server both mean "not signed in" here
    fetchMe()
      .then((me) => !ignore && setUser(me))
      .catch(() => undefined)
      .finally(() => !ignore && setChecking(false));
    return () => {
      ignore = true;
    };
  }, []);

  const auth: Auth = {
    user,
    checking,
    signIn: async (credentials) => setUser(await login(credentials)),
    register: async (credentials) => setUser(await register(credentials)),
    signOut: async () => {
      await logout();
      setUser(null);
    },
  };
  return <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return auth;
}
