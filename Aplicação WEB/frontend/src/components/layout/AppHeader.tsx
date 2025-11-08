import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function AppHeader() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    document.documentElement.classList.toggle("dark");
  };

  return (
    <header className="h-14 md:h-16 border-b border-border bg-card flex items-center px-4 md:px-6 sticky top-0 z-10">
      {/* Logo/Nome no mobile, Sidebar trigger no desktop */}
      <div className="flex items-center gap-2 md:gap-4">
        <SidebarTrigger className="hidden md:flex" />
        <div className="md:hidden">
          <img src="/name.png" alt="ThermoFlow" className="h-6" />
        </div>
      </div>
      
      <div className="flex-1"></div>
      
      <div className="flex items-center gap-1 md:gap-2">
        <span className="text-xs md:text-sm text-muted-foreground hidden sm:inline">
          {user?.name}
        </span>
        <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-8 w-8 md:h-10 md:w-10">
          {theme === "light" ? (
            <Moon className="h-4 w-4 md:h-5 md:w-5" />
          ) : (
            <Sun className="h-4 w-4 md:h-5 md:w-5" />
          )}
        </Button>
        <Button variant="ghost" size="icon" onClick={logout} className="h-8 w-8 md:h-10 md:w-10">
          <LogOut className="h-4 w-4 md:h-5 md:w-5" />
        </Button>
      </div>
    </header>
  );
}
