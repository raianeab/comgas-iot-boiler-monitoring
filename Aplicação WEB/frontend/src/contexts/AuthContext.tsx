import { createContext, useContext, useState, ReactNode } from "react";
import { User, AuthContextType } from "@/types/user";
import { authAPI } from "@/services/api";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mapeamento de roles do backend para o frontend
const roleMapping: Record<string, "admin" | "zelador" | "engenheiro"> = {
  "sindico": "admin",
  "operator": "zelador",
  "engenheiro": "engenheiro",
  "admin": "admin",
  "viewer": "zelador",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = async (username: string, password: string) => {
    try {
      const data = await authAPI.login(username, password);
      
      if (data.token && data.user) {
        const mappedRole = roleMapping[data.user.role] || "zelador";
        
        const userObj: User = {
          id: data.user.id,
          name: data.user.full_name || data.user.email,
          role: mappedRole,
          username: data.user.email,
        };
        
        setUser(userObj);
        localStorage.setItem("user", JSON.stringify(userObj));
        return true;
      }
      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    authAPI.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
