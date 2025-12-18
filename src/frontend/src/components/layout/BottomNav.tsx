import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  History,
  AlertTriangle,
  Bell,
  FileDown,
  Settings,
  MessageSquare,
  TrendingUp,
  Activity,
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
      title: "Análise",
      url: "/analise-custos",
      icon: TrendingUp,
      roles: ["admin"],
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
      roles: ["admin", "engenheiro", "zelador"],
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

  // Limitar a 5 itens no mobile, priorizando Análise após Dashboard
  const orderedItems = visibleItems
    .sort((a, b) => {
      const order = ["Dashboard", "Análise", "Histórico", "Chatbot", "Alertas", "Alarmes", "Exportar", "Config"];
      return order.indexOf(a.title) - order.indexOf(b.title);
    })
  const mobileItems = orderedItems;

  return (
    <nav aria-label="Navegação inferior" className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border">
      <div className="relative h-16">
        <div
          className={cn(
            "flex items-center gap-2 h-16 px-2 overflow-x-auto scroll-smooth touch-pan-x",
            "[&>a]:snap-start",
          )}
          style={{ scrollSnapType: "x proximity" }}
        >
            {mobileItems.map((item) => (
              <NavLink
                key={item.url}
                to={item.url}
                className={({ isActive }) =>
                  cn(
                    "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors min-w-[96px]",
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
        <div className="pointer-events-none absolute right-0 top-0 h-full w-10 bg-gradient-to-l from-background/40 via-background/0 to-transparent" />
      </div>
    </nav>
  );
}
