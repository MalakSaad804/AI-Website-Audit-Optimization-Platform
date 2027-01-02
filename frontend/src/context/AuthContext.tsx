import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import type { ReactNode } from "react";

import axios from "axios";
import backendApi from "../api/backendApi";

import type {
  User,
  AuthResponse,
  LoginData,
  RegisterData,
} from "../types/auth";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (data: LoginData) => Promise<User>;
  register: (data: RegisterData) => Promise<User>;
  updateUser: (updatedUser: User) => void;
  logout: () => void;
}

interface AuthProviderProps {
  children: ReactNode;
}

interface ProfileResponse {
  success: boolean;
  user: User;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

const TOKEN_KEY = "websiteAuditToken";

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);

  // Restore existing authentication session
  useEffect(() => {
    const controller = new AbortController();

    const restoreSession = async () => {
      const token = sessionStorage.getItem(TOKEN_KEY);

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response =
          await backendApi.get<ProfileResponse>(
            "/auth/profile",
            {
              signal: controller.signal,
            }
          );

        if (controller.signal.aborted) return;

        if (
          response.data.success &&
          response.data.user?.isActive
        ) {
          setUser(response.data.user);
        } else {
          sessionStorage.removeItem(TOKEN_KEY);
          setUser(null);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        if (
          axios.isAxiosError(error) &&
          [401, 403].includes(error.response?.status ?? 0)
        ) {
          sessionStorage.removeItem(TOKEN_KEY);
        }

        setUser(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void restoreSession();

    return () => controller.abort();
  }, []);

  // Login user
  const login = async (
    data: LoginData
  ): Promise<User> => {
    const response =
      await backendApi.post<AuthResponse>(
        "/auth/login",
        {
          email: data.email.trim().toLowerCase(),
          password: data.password,
        }
      );

    if (
      !response.data.success ||
      !response.data.token ||
      !response.data.user?.isActive
    ) {
      throw new Error(
        response.data.message || "Login failed."
      );
    }

    sessionStorage.setItem(
      TOKEN_KEY,
      response.data.token
    );

    setUser(response.data.user);

    return response.data.user;
  };

  // Register user
  const register = async (
    data: RegisterData
  ): Promise<User> => {
    const response =
      await backendApi.post<AuthResponse>(
        "/auth/register",
        {
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          password: data.password,
        }
      );

    if (
      !response.data.success ||
      !response.data.token ||
      !response.data.user?.isActive
    ) {
      throw new Error(
        response.data.message || "Registration failed."
      );
    }

    sessionStorage.setItem(
      TOKEN_KEY,
      response.data.token
    );

    setUser(response.data.user);

    return response.data.user;
  };

  // Synchronize updated profile
  const updateUser = (updatedUser: User) => {
    setUser((currentUser) => {
      if (
        !currentUser ||
        currentUser._id !== updatedUser._id ||
        !updatedUser.isActive ||
        !sessionStorage.getItem(TOKEN_KEY)
      ) {
        return currentUser;
      }

      return {
        ...currentUser,
        name: updatedUser.name,
        updatedAt: updatedUser.updatedAt,
      };
    });
  };

  // Logout user
  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const isAuthenticated = Boolean(user?.isActive);

  const isAdmin =
    isAuthenticated && user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        isAdmin,
        login,
        register,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}