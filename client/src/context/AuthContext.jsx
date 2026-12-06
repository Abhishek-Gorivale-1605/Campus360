import { createContext, useContext, useEffect, useState } from "react";
import api, { TOKEN_KEY, USER_KEY } from "../api/axios";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(
    () => localStorage.getItem(TOKEN_KEY) || ""
  );
  const [user, setUser] = useState(readStoredUser);
  const [isAuthLoading, setIsAuthLoading] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  // Verify existing token with /api/auth/me on initial app load
  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    async function verifySession() {
      try {
        const res = await api.get("/auth/me");
        if (!cancelled) {
          setUser(res.data.user);
          localStorage.setItem(USER_KEY, JSON.stringify(res.data.user));
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setToken("");
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setIsAuthLoading(false);
        }
      }
    }

    verifySession();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Listen for 401 responses triggered by the Axios response interceptor
  useEffect(() => {
    function handleUnauthorized() {
      setToken("");
      setUser(null);
      setIsAuthLoading(false);
    }

    window.addEventListener("campus360:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("campus360:unauthorized", handleUnauthorized);
    };
  }, []);

  async function login(email, password) {
    const res = await api.post("/auth/login", { email, password });
    const nextToken = res.data.token;
    const nextUser = res.data.user;

    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }

  async function registerStudent(payload) {
    const res = await api.post("/auth/register", payload);
    const nextToken = res.data.token;
    const nextUser = res.data.user;

    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    return nextUser;
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken("");
    setUser(null);
  }

  function updateStoredUser(nextUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }

  const value = {
    user,
    token,
    isAuthenticated: Boolean(user && token),
    isAuthLoading,
    login,
    registerStudent,
    logout,
    updateStoredUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
