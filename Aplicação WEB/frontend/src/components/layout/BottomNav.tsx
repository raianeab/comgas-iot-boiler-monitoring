import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  History,
  AlertTriangle,
  Bell,
  FileDown,
  Settings,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const { user } = useAuth();

  const navigationItems = [
    {
      title: "Dashboard",
      url: "/",
      icon: LayoutDashboard,
      roles: ["admin", "zelador", "engenheiro"],
    },
    {
      title: "Histórico",
      url: "/historico",
      icon: History,
      roles: ["admin", "engenheiro"],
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
      title: "Alarmes",
      url: "/gerenciar-alarmes",
      icon: Bell,
      roles: ["admin", "engenheiro"],
    },
    {
      title: "Exportar",
      url: "/exportar",
      icon: FileDown,
      roles: ["admin", "engenheiro"],
    },
    {
      title: "Config",
      url: "/configuracao",
      icon: Settings,
      roles: ["admin", "engenheiro"],
    },
  ];

  const visibleItems = navigationItems.filter((item) =>
    user ? item.roles.includes(user.role) : false
  );

  // Limitar a 5 itens no mobile
  const mobileItems = visibleItems.slice(0, 5);

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
      <div className="flex justify-around items-center h-16 px-2">
        {mobileItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[60px]",
                isActive
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )
            }
          >
            <item.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{item.title}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
