/**
 * Componente de Rota Protegida
 * 
 * Wrapper que protege rotas que requerem autenticação. Verifica se o usuário
 * está autenticado e redireciona para a página de login se não estiver.
 * 
 * Uso:
 * <ProtectedRoute>
 *   <Dashboard />
 * </ProtectedRoute>
 * 
 * @note Este componente não verifica permissões específicas (roles).
 *       Para controle de acesso baseado em roles, use componentes adicionais
 *       ou combine com lógica de autorização no componente filho.
 */

import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user } = useAuth();

  // Se não houver usuário autenticado, redirecionar para login
  // replace: true substitui a entrada no histórico (usuário não pode voltar)
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Usuário autenticado, renderizar conteúdo protegido
  return <>{children}</>;
}
