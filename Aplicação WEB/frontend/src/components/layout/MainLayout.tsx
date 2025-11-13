/**
 * Layout Principal da Aplicação
 * 
 * Componente que define a estrutura base da aplicação após autenticação.
 * Inclui:
 * - Sidebar de navegação (desktop)
 * - Header com informações do usuário
 * - Bottom navigation (mobile)
 * - Área de conteúdo principal
 * 
 * Layout responsivo que adapta-se automaticamente entre desktop e mobile.
 */

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

interface MainLayoutProps {
  children: React.ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        {/* Sidebar - Oculta no mobile */}
        <div className="hidden md:block">
          <AppSidebar />
        </div>
        
        <div className="flex-1 flex flex-col">
          <AppHeader />
          <main className="flex-1 p-4 md:p-6 bg-background pb-20 md:pb-6">
            {children}
          </main>
        </div>
      </div>
      
      {/* Bottom Navigation - Visível apenas no mobile */}
      <BottomNav />
    </SidebarProvider>
  );
}
