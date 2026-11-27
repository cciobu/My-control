"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesCombined,
  CircleUserRound,
  ClipboardCheck,
  FileText,
  Goal,
  LayoutDashboard,
  Settings,
  Target,
  Users,
  WalletCards,
} from "lucide-react";

const navigation = [
  { href: "/dashboard", label: "Panou", icon: LayoutDashboard },
  { href: "/personal", label: "Personal", icon: CircleUserRound },
  { href: "/business", label: "Afacere", icon: BriefcaseBusiness },
  { href: "/clients", label: "Clienți", icon: Users },
  { href: "/projects", label: "Proiecte", icon: ClipboardCheck },
  { href: "/finances", label: "Finanțe", icon: WalletCards },
  { href: "/goals", label: "Obiective", icon: Goal },
  { href: "/planning", label: "Planificare", icon: CalendarDays },
  { href: "/habits", label: "Obiceiuri", icon: Target },
  { href: "/reports", label: "Rapoarte", icon: ChartNoAxesCombined },
  { href: "/documents", label: "Documente", icon: FileText },
  { href: "/settings", label: "Setări", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand" aria-label="MY CONTROL">
          <span className="brand-mark">MC</span>
          <span>MY CONTROL</span>
        </Link>
        <nav className="nav-list" aria-label="Navigare principală">
          {navigation.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link className={`nav-item ${active ? "active" : ""}`} href={item.href} key={item.href}>
                <Icon size={18} strokeWidth={1.8} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">CS</div>
          <div>
            <strong>Cristi&apos;s Space</strong>
            <span>Proprietar</span>
          </div>
        </div>
      </aside>

      <main className="main-area">
        {children}
      </main>

      <nav className="bottom-nav" aria-label="Navigare mobilă">
        {navigation.slice(0, 5).map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link className={active ? "active" : ""} href={item.href} key={item.href}>
              <Icon size={20} strokeWidth={1.8} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

