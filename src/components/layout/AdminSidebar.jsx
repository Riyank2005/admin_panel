
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, Gamepad2, Trophy, BarChart3, AlertTriangle, Settings, ChevronLeft, ChevronRight, Cpu, LogOut, Shield, Bell, Key, Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

import { useIsMobile } from "@/hooks/use-mobile";

const menuItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, cat: "MAIN" },
  { title: "Players", url: "/users", icon: Users, cat: "MAIN" },
  { title: "Games", url: "/games", icon: Gamepad2, cat: "MAIN" },
  { title: "Tournaments", url: "/tournaments", icon: Trophy, cat: "MAIN" },
  { title: "Engine", url: "/engine", icon: Cpu, cat: "MAIN" },
  { title: "Analytics", url: "/analytics", icon: BarChart3, cat: "MAIN" },
  { title: "Reports", url: "/reports", icon: AlertTriangle, cat: "MAIN" },
  { title: "Settings", url: "/settings", icon: Settings, cat: "MAIN" },
  { sep: true },
  { title: "User Management", url: "/admin/user-management", icon: Shield, cat: "ADMIN" },
  { title: "Game Moderation", url: "/admin/game-moderation", icon: Gamepad2, cat: "ADMIN" },
  { title: "Notifications", url: "/admin/notifications", icon: Bell, cat: "ADMIN" },
  { title: "API Keys", url: "/admin/api-keys", icon: Key, cat: "ADMIN" },
  { title: "Scheduled Tasks", url: "/admin/scheduled-tasks", icon: Clock, cat: "ADMIN" },
];

export function AdminSidebar({ onClose, collapsed, setCollapsed }) {
  const { logout, user } = useAuth();
  const path = useLocation().pathname;
  const isMobile = useIsMobile();

  return (
    <aside className={cn(
      "fixed left-4 top-4 bottom-4 z-40 transition-all duration-500 rounded-[2.5rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden backdrop-blur-3xl bg-[#030712]/80",
      collapsed ? "w-20" : "w-72"
    )}>
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 bg-grid-white opacity-[0.03] pointer-events-none" />
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent opacity-50" />
      
      {/* Scanning Line Animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-20">
        <div className="w-full h-[2px] bg-cyan-400/30 blur-sm animate-scanline absolute top-0" />
      </div>

      <div className="flex h-full flex-col relative z-10 p-5">
        {/* Header - Tactical HUD Style */}
        <div className="flex items-center justify-between mb-10 px-1">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-cyan-600 to-blue-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="w-11 h-11 rounded-2xl bg-[#0f172a] border border-white/10 flex items-center justify-center flex-shrink-0 shadow-2xl relative overflow-hidden">
                <img src="/logo.png" alt="Admin Logo" className="w-full h-full object-cover p-1 scale-110 group-hover:scale-125 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 to-transparent" />
              </div>
            </div>
            {!collapsed && (
              <div className="animate-in fade-in slide-in-from-left-4 duration-500">
                <div className="flex flex-col">
                  <h1 className="text-xl font-black text-white tracking-[0.15em] font-rajdhani leading-none">
                    CHESS<span className="text-cyan-400 font-extrabold">ADMIN</span>
                  </h1>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="h-[2px] w-3 bg-cyan-500/50 rounded-full" />
                    <p className="text-[9px] text-cyan-500/60 font-black tracking-[0.25em] uppercase font-rajdhani">
                      Control Panel
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
          {isMobile && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-9 w-9 p-0 text-white/30 hover:text-white hover:bg-white/5 rounded-full"
            >
              <X className="h-5 w-5" />
            </Button>
          )}
        </div>

        {/* Navigation - Cyberpunk List */}
        <nav className="flex-1 overflow-y-auto custom-scrollbar space-y-1.5 pr-2 -mr-2">
          {menuItems.map((item, i) => {
            if (item.sep) return <div key={`sep-${i}`} className={cn("my-6 h-px bg-gradient-to-r from-transparent via-white/5 to-transparent", collapsed && "mx-3")} />;

            const isActive = path === item.url;
            const Icon = item.icon;
            const showCat = (i === 0 || menuItems[i - 1].sep) && !collapsed;

            return (
              <div key={item.title} className="px-1">
                {showCat && (
                  <div className="flex items-center gap-2 px-3 py-3 mb-1">
                    <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.3em] font-rajdhani">
                      {item.cat}
                    </span>
                    <div className="h-[1px] flex-1 bg-white/5" />
                  </div>
                )}

                <NavLink
                  to={item.url}
                  className={cn(
                    "flex items-center gap-3.5 px-3.5 py-3 rounded-2xl transition-all duration-500 group relative border border-transparent whitespace-nowrap",
                    isActive
                      ? "bg-cyan-500/5 text-white border-cyan-500/10 shadow-[inner_0_0_20px_rgba(6,182,212,0.05)]"
                      : "text-white/40 hover:text-white hover:bg-white/[0.03] hover:border-white/5"
                  )}
                >
                  {/* Active Indicator Glow */}
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-cyan-400 rounded-r-full shadow-[0_0_15px_#22d3ee]" />
                  )}

                  <Icon className={cn(
                    "h-5 w-5 flex-shrink-0 transition-all duration-500",
                    isActive ? "text-cyan-400 scale-110 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" : "group-hover:text-cyan-400 group-hover:scale-110"
                  )} />

                  {!collapsed && (
                    <span className={cn(
                      "font-bold tracking-[0.05em] text-sm font-rajdhani uppercase transition-colors duration-300",
                      isActive ? "text-white" : "text-inherit"
                    )}>
                      {item.title}
                    </span>
                  )}

                  {/* Hover Ripple Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
                </NavLink>
              </div>
            );
          })}
        </nav>

        {/* Footer - Operator Context */}
        <div className="pt-6 mt-4 border-t border-white/5 relative">
          <div className={cn(
            "flex items-center gap-4 p-4 rounded-[1.75rem] border transition-all duration-500 group relative overflow-hidden bg-black/20 border-white/5 hover:border-white/10 hover:bg-white/[0.03]",
            collapsed && "justify-center p-2.5"
          )}>
            <div className="relative flex-shrink-0">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] flex items-center justify-center shadow-lg relative z-10 p-0.5">
                <div className="w-full h-full bg-[#0f172a] rounded-[10px] flex items-center justify-center font-black text-sm text-indigo-400 uppercase">
                  {user?.username?.[0] || "A"}
                </div>
              </div>
              <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-[3px] border-[#030712] rounded-full animate-pulse z-20 shadow-[0_0_10px_#10b981]" />
            </div>

            {!collapsed && (
              <div className="flex-1 min-w-0 pr-2">
                <p className="text-xs font-black text-white truncate font-rajdhani uppercase tracking-widest">{user?.username || "OPERATOR_01"}</p>
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[10px] text-emerald-400/80 font-black uppercase tracking-[0.15em] font-rajdhani">Status: Online</p>
                </div>
              </div>
            )}

            {!collapsed && (
              <Button
                variant="ghost"
                size="icon"
                onClick={logout}
                className="h-10 w-10 text-white/20 hover:text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all border border-transparent hover:border-rose-500/20"
              >
                <LogOut className="h-4.5 w-4.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Tactical Control Toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-4 top-1/2 -translate-y-1/2 h-8 w-8 bg-[#0f172a] text-cyan-400 rounded-full flex items-center justify-center z-50 hover:text-white transition-all border border-white/10 shadow-[0_0_20px_rgba(0,0,0,0.5)] group overflow-hidden"
        >
          <div className="absolute inset-0 bg-cyan-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          {collapsed ? <ChevronRight className="h-4 w-4 relative z-10" /> : <ChevronLeft className="h-4 w-4 relative z-10" />}
        </button>
      </div>
    </aside>
  );
}

