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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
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
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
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
