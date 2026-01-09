"use client";

import { useAuth } from "@/context/AuthContext";
import { useSidebar } from "@/context/SidebarContext";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, User, X, School, FileText, History, Book, AlertCircle, BarChart3, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
  roles?: string[];
}

export function Sidebar() {
  const { profile } = useAuth();
  const { isOpen, isCollapsed, close } = useSidebar();
  const pathname = usePathname();
  const isFirstRender = useRef(true);

  // Close sidebar on route change (mobile) - but not on initial mount
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    close();
  }, [pathname, close]);

  // Debug log
  useEffect(() => {
    console.log("Sidebar isOpen state:", isOpen);
  }, [isOpen]);

  const navItems: NavItem[] = [
    {
      title: "Inicio",
      href: "/dashboard",
      icon: Home,
    },
    {
      title: "Mi Perfil",
      href: "/profile",
      icon: User,
    },
  ];

  // Add school management navigation for ADMIN and SUPER_ADMIN only
  if (profile && (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN")) {
    navItems.push({
      title: "Colegios",
      href: "/schools",
      icon: School,
      roles: ["ADMIN", "SUPER_ADMIN"],
    });
  }

  // Add user management navigation for ADMIN, SUPER_ADMIN, and DIRECTOR (only if director has school assigned)
  if (profile) {
    const canAccessUsers = 
      profile.role === "ADMIN" || 
      profile.role === "SUPER_ADMIN" || 
      (profile.role === "DIRECTOR" && profile.schoolId);
    
    if (canAccessUsers) {
      navItems.push({
        title: "Usuarios",
        href: "/users",
        icon: Users,
        roles: ["ADMIN", "SUPER_ADMIN", "DIRECTOR"],
      });
    }
  }

  // Add school info navigation for DIRECTOR and PROFESOR (their own school)
  if (profile && profile.schoolId && (profile.role === "DIRECTOR" || profile.role === "PROFESOR")) {
    navItems.push({
      title: "Mi Colegio",
      href: `/schools/${profile.schoolId}`,
      icon: School,
      roles: ["DIRECTOR", "PROFESOR"],
    });
  }

  // Add cases navigation for all roles except USER and external roles
  if (profile && ["DIRECTOR", "PROFESOR", "PSICOLOGO_CAP", "DDE_ANALYST", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"].includes(profile.role)) {
    navItems.push({
      title: "Casos",
      href: "/cases",
      icon: FileText,
      roles: ["DIRECTOR", "PROFESOR", "PSICOLOGO_CAP", "DDE_ANALYST", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"],
    });
  }

  // Add alerts navigation for roles that can manage alerts
  if (profile && ["DIRECTOR", "PSICOLOGO_CAP", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"].includes(profile.role)) {
    navItems.push({
      title: "Alertas",
      href: "/alerts",
      icon: AlertCircle,
      roles: ["DIRECTOR", "PSICOLOGO_CAP", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"],
    });
  }

  // Add reports navigation for DDE roles and admins
  if (profile && ["DDE_ANALYST", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"].includes(profile.role)) {
    navItems.push({
      title: "Reportes",
      href: "/reports",
      icon: BarChart3,
      roles: ["DDE_ANALYST", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"],
    });
  }

  // Add audit logs navigation for ADMIN and SUPER_ADMIN only
  if (profile && (profile.role === "ADMIN" || profile.role === "SUPER_ADMIN")) {
    navItems.push({
      title: "Auditoría",
      href: "/audit-logs",
      icon: History,
      roles: ["ADMIN", "SUPER_ADMIN"],
    });
  }

  // Add referrals navigation for external roles
  if (profile && ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"].includes(profile.role)) {
    navItems.push({
      title: "Derivaciones",
      href: "/external/referrals",
      icon: Inbox,
      roles: ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"],
    });
  }

  // Add library navigation for ADMIN, SUPER_ADMIN, DIRECTOR, PROFESOR, and PSICOLOGO_CAP
  if (profile && ["ADMIN", "SUPER_ADMIN", "DIRECTOR", "PROFESOR", "PSICOLOGO_CAP"].includes(profile.role)) {
    navItems.push({
      title: "Biblioteca",
      href: "/library",
      icon: Book,
      roles: ["ADMIN", "SUPER_ADMIN", "DIRECTOR", "PROFESOR", "PSICOLOGO_CAP"],
    });
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={close}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "shrink-0 border-r bg-background transition-all duration-300",
          // Mobile: fixed overlay
          "fixed inset-y-0 left-0 z-50 w-64",
          // Desktop: sticky positioning
          "md:sticky md:top-0 md:h-screen md:z-auto",
          // Mobile: slide in/out
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          // Desktop: expand/collapse width
          isCollapsed ? "md:w-16" : "md:w-64"
        )}
      >
        {/* Sidebar content container - scrollable if needed */}
        <div className="flex flex-col h-full">
          {/* Branding header - visible on desktop, replaced with close button on mobile */}
          <div className="flex h-16 items-center justify-between px-4 shrink-0 border-b">
            <div className={cn(
              "hidden md:flex items-center gap-2 transition-opacity duration-300",
              isCollapsed ? "opacity-0 w-0" : "opacity-100"
            )}>
              <h1 className="text-xl font-bold whitespace-nowrap">PIES</h1>
            </div>

            {/* Mobile close button */}
            <div className="flex md:hidden items-center justify-between w-full">
              <h2 className="text-lg font-semibold">Menu</h2>
              <Button
                variant="ghost"
                size="icon"
                onClick={close}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* Scrollable navigation */}
          <nav className="flex-1 overflow-y-auto overflow-x-hidden space-y-1 p-4">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                    isCollapsed && "md:justify-center"
                  )}
                  aria-current={isActive ? "page" : undefined}
                  title={isCollapsed ? item.title : undefined}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className={cn(
                    "transition-opacity duration-300",
                    isCollapsed ? "md:hidden" : "block"
                  )}>
                    {item.title}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
