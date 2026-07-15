"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  Radar,
  Search,
  LogOut,
  Settings,
  LayoutDashboard,
  LineChart,
  Users2,
  MessageSquare,
  ScrollText,
  Wallet,
  Building2,
  CalendarDays,
  Bot,
} from "lucide-react";
import { getInitials, cn } from "@/lib/utils";
import {
  canManageUsers,
  canViewActivityLog,
  canViewFinance,
  canUseAiAssistant,
  isRole,
  type Role,
} from "@/lib/permissions";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notification-bell";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Header({
  search,
  onSearchChange,
  agencyName = "Atlas Traffic",
  actions,
}: {
  search?: string;
  onSearchChange?: (value: string) => void;
  agencyName?: string;
  actions?: React.ReactNode;
}) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const user = session?.user;
  const rawRole = (user as { role?: string })?.role ?? "";
  const role: Role = isRole(rawRole) ? rawRole : "EMPLOYEE";

  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/analytics", label: "Аналитика", icon: LineChart },
    { href: "/clients", label: "Клиенты", icon: Building2 },
    { href: "/calendar", label: "Календарь", icon: CalendarDays },
    { href: "/chat", label: "Чат", icon: MessageSquare },
    ...(canViewFinance(role) ? [{ href: "/finance", label: "Финансы", icon: Wallet }] : []),
    ...(canManageUsers(role) ? [{ href: "/employees", label: "Сотрудники", icon: Users2 }] : []),
    ...(canUseAiAssistant(role) ? [{ href: "/ai", label: "AI", icon: Bot }] : []),
    ...(canViewActivityLog(role) ? [{ href: "/activity", label: "Журнал", icon: ScrollText }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-background/70 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-500 shadow-md shadow-blue-500/30">
              <Radar className="h-4 w-4 text-white" />
            </div>
            <span className="hidden font-display text-base font-semibold sm:block">{agencyName}</span>
          </Link>

          <nav className="hidden items-center gap-0.5 overflow-x-auto no-scrollbar xl:flex">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors",
                  pathname === item.href
                    ? "bg-white/[0.06] text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-white/[0.03]"
                )}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {onSearchChange && (
          <div className="relative hidden flex-1 max-w-sm md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="project-search-input"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Поиск проектов... (нажмите /)"
              className="pl-9"
            />
          </div>
        )}

        <div className="flex items-center gap-1">
          {actions}
          <NotificationBell />
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="ml-1 flex items-center rounded-full ring-offset-background transition-shadow hover:ring-2 hover:ring-white/10 hover:ring-offset-2">
                <Avatar>
                  <AvatarImage src={user?.image ?? undefined} alt={user?.name ?? "User"} />
                  <AvatarFallback>{getInitials(user?.name ?? "У А")}</AvatarFallback>
                </Avatar>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>
                <p className="truncate">{user?.name}</p>
                <p className="truncate text-xs font-normal text-muted-foreground">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {nav.map((item) => (
                <DropdownMenuItem key={item.href} asChild className="xl:hidden">
                  <Link href={item.href}>
                    <item.icon className="h-4 w-4 mr-2" /> {item.label}
                  </Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator className="xl:hidden" />
              <DropdownMenuItem asChild>
                <Link href="/settings">
                  <Settings className="h-4 w-4 mr-2" /> Настройки
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })} className="text-red-400 focus:text-red-400">
                <LogOut className="h-4 w-4 mr-2" /> Выйти
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
