import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { authApi } from "../api/auth";
import { disconnectSocket } from "../api/socket";
import { useAuthStore, type AuthUser } from "../store/authStore";

export const useAuth = () => {
  const navigate = useNavigate();
  const { user, token, isAuthenticated, setCredentials, setUser, logout } = useAuthStore();

  const login = useCallback(
    async (email: string, password: string) => {
      const { user: nextUser, token: nextToken } = await authApi.login({ email, password });
      setCredentials({ user: nextUser, token: nextToken });
      return nextUser;
    },
    [setCredentials],
  );

  const refreshProfile = useCallback(async () => {
    const profile = await authApi.me();
    setUser(profile as AuthUser);
    return profile as AuthUser;
  }, [setUser]);

  const handleLogout = useCallback(() => {
    logout();
    disconnectSocket();
    navigate("/login", { replace: true });
  }, [logout, navigate]);

  return {
    user,
    token,
    isAuthenticated,
    login,
    logout: handleLogout,
    refreshProfile,
  };
};


