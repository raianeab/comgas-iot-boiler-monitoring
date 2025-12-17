import { NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  History,
  AlertTriangle,
  FileDown,
  Settings,
  Bell,
  LogOut,
  MessageSquare,
  TrendingUp,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

export function AppSidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navigationItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
      roles: ["admin", "zelador", "engenheiro"],
    },
    {
      title: "Análise de Custos",
      url: "/analise-custos",
      icon: TrendingUp,
      roles: ["admin", "engenheiro"],
    },
    {
      title: "Histórico",
      url: "/historico",
      icon: History,
      roles: ["admin", "engenheiro", "zelador"],
    },
    {
      title: "Chatbot",
      url: "/chatbot",
      icon: MessageSquare,
      roles: ["admin", "zelador", "engenheiro"],
    },
    {
      title: "Alertas",
      url: "/alertas",
      icon: AlertTriangle,
      roles: ["admin", "zelador", "engenheiro"],
    },
    {
      title: "Gerenciar Alarmes",
      url: "/gerenciar-alarmes",
      icon: Bell,
      roles: ["admin", "engenheiro", "zelador"],
    },
    {
      title: "Exportar Dados",
      url: "/exportar",
      icon: FileDown,
      roles: ["admin", "engenheiro"],
    },
    {
      title: "Configuração",
      url: "/configuracao",
      icon: Settings,
      roles: ["admin", "engenheiro"],
    },
  ];

  const visibleItems = navigationItems.filter((item) =>
    user ? item.roles.includes(user.role) : false
  );

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <Sidebar className="border-r border-sidebar-border">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-primary text-lg font-semibold px-4 py-6 flex items-center">
            <img src="/name.png" alt="ThermoFlow" className="h-7" />
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className="h-12 md:h-8 text-base md:text-sm gap-3 md:gap-2"
                  >
                    <NavLink
                      to={item.url}
                      className={({ isActive }) =>
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground"
                          : ""
                      }
                    >
                      <item.icon className="h-5 w-5 md:h-4 md:w-4" />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-sidebar-foreground">
              {user?.name}
            </span>
            <span className="text-xs text-sidebar-foreground/60">
              {user?.role === "admin" && "Síndico"}
              {user?.role === "zelador" && "Zelador"}
              {user?.role === "engenheiro" && "Engenheiro"}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
