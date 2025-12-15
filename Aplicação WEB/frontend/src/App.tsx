/**
 * Componente principal da aplicação ThermoFlow
 * 
 * Este arquivo configura a estrutura de roteamento e providers globais.
 * A hierarquia de providers é importante:
 * 1. QueryClientProvider - gerencia cache e estado de requisições HTTP
 * 2. TooltipProvider - contexto para tooltips (Radix UI)
 * 3. BrowserRouter - roteamento baseado em URL
 * 4. AuthProvider - gerencia autenticação e estado do usuário
 * 
 * As rotas protegidas usam ProtectedRoute para verificar autenticação antes
 * de renderizar o conteúdo.
 */

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { MainLayout } from "./components/layout/MainLayout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Historico from "./pages/Historico";
import Alertas from "./pages/Alertas";
import Chatbot from "./pages/Chatbot";
import Configuracao from "./pages/Configuracao";
import Exportar from "./pages/Exportar";
import GerenciarAlarmes from "./pages/GerenciarAlarmes";
import OTAManager from "./pages/OTAManager";
import CostAnalysis from "./pages/CostAnalysis";
import DetailedFinancialDashboard from "./pages/DetailedFinancialDashboard";
import NotFound from "./pages/NotFound";

// QueryClient gerencia cache, refetch e estado de todas as requisições
// Configuração padrão é suficiente para a maioria dos casos
const queryClient = new QueryClient();

/**
 * Componente de rotas da aplicação
 * 
 * Separa a lógica de roteamento do componente principal para melhor organização.
 * Usa o hook useAuth para verificar se o usuário está autenticado e redirecionar
 * adequadamente.
 */
function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Rota de login - redireciona para dashboard se já autenticado */}
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      {/* Dashboard principal - rota protegida */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Dashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      {/* Dashboard financeiro detalhado - rota protegida */}
      <Route
        path="/dashboard-detalhado"
        element={
          <ProtectedRoute>
            <MainLayout>
              <DetailedFinancialDashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/historico"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Historico />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/alertas"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Alertas />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/chatbot"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Chatbot />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/configuracao"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Configuracao />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/exportar"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Exportar />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/gerenciar-alarmes"
        element={
          <ProtectedRoute>
            <MainLayout>
              <GerenciarAlarmes />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/ota"
        element={
          <ProtectedRoute>
            <MainLayout>
              <OTAManager />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/analise-custos"
        element={
          <ProtectedRoute>
            <MainLayout>
              <CostAnalysis />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      {/* Rota catch-all para páginas não encontradas */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

/**
 * Componente raiz da aplicação
 * 
 * Configura todos os providers necessários na ordem correta.
 * A ordem importa porque providers internos podem depender dos externos.
 */
const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      {/* Dois sistemas de toast: shadcn/ui e Sonner para diferentes casos de uso */}
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
