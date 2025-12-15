/**
 * Contexto de Autenticação
 * 
 * Gerencia o estado de autenticação da aplicação usando React Context API.
 * Fornece funções de login/logout e mantém o estado do usuário sincronizado
 * com localStorage para persistência entre sessões.
 * 
 * O contexto também faz mapeamento de roles do backend para o frontend,
 * permitindo que diferentes nomenclaturas sejam usadas sem afetar a UI.
 */

import { createContext, useContext, useState, ReactNode } from "react";
import { User, AuthContextType } from "@/types/user";
import { authAPI } from "@/services/api";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Mapeamento de roles do backend para o frontend
 * 
 * Permite que o backend use diferentes nomes de roles sem quebrar a UI.
 * O frontend sempre trabalha com um conjunto fixo de roles para simplificar
 * a lógica de autorização nos componentes.
 */
const roleMapping: Record<string, "admin" | "zelador" | "engenheiro"> = {
  "sindico": "admin",
  "operator": "zelador",
  "engenheiro": "engenheiro",
  "admin": "admin",
  "viewer": "zelador",
};

/**
 * Provider de Autenticação
 * 
 * Envolve a aplicação e fornece estado de autenticação para todos os componentes.
 * O estado do usuário é inicializado a partir do localStorage para manter
 * a sessão entre recarregamentos da página.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Inicializar estado do usuário a partir do localStorage
  // Isso mantém o usuário logado mesmo após recarregar a página
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  /**
   * Função de login
   * 
   * Autentica o usuário e armazena o token e dados do usuário.
   * O token JWT é armazenado automaticamente pelo serviço de API.
   * 
   * @param username - Email do usuário
   * @param password - Senha do usuário
   * @returns true se o login foi bem-sucedido, false caso contrário
   */
  const login = async (username: string, password: string) => {
    try {
      const data = await authAPI.login(username, password);
      
      if (data.token && data.user) {
        // Mapear role do backend para o formato do frontend
        const mappedRole = roleMapping[data.user.role] || "zelador";
        
        // Criar objeto de usuário com dados normalizados
        const userObj: User = {
          id: data.user.id,
          name: data.user.full_name || data.user.email,
          role: mappedRole,
          username: data.user.email,
        };
        
        // Atualizar estado e persistir no localStorage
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

  /**
   * Função de logout
   * 
   * Limpa o estado do usuário e chama a API para limpar cookies no servidor.
   * O localStorage também é limpo implicitamente ao setar user como null.
   */
  const logout = () => {
    authAPI.logout();
    setUser(null);
    // Nota: localStorage não precisa ser limpo explicitamente aqui,
    // mas pode ser feito para garantir limpeza completa
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook para acessar o contexto de autenticação
 * 
 * Fornece acesso ao estado do usuário e funções de login/logout.
 * Deve ser usado apenas dentro de componentes que estão dentro do AuthProvider.
 * 
 * @throws {Error} Se usado fora do AuthProvider
 * @returns Objeto com user, login e logout
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
