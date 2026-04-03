import { Link, useLocation } from "wouter";
import { LayoutDashboard, Package, CheckCircle2, Plus, FileSpreadsheet, CalendarDays, BookOpen, Menu, X, Bell } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";

const NAV = [
  { href: "/",         icon: LayoutDashboard, label: "Dashboard" },
  { href: "/stock",    icon: Package,          label: "En stock" },
  { href: "/sold",     icon: CheckCircle2,     label: "Vendues" },
  { href: "/add",      icon: Plus,             label: "Ajouter" },
  { href: "/csv",      icon: FileSpreadsheet,  label: "CSV" },
  { href: "/calendar", icon: CalendarDays,     label: "Calendrier" },
  { href: "/catalogue",icon: BookOpen,         label: "Catalogue" },
];
const BOTTOM_NAV = [
  { href: "/",      icon: LayoutDashboard, label: "Dashboard" },
  { href: "/stock", icon: Package,         label: "Stock" },
  { href: "/add",   icon: Plus,            label: "Ajouter",  primary: true },
  { href: "/sold",  icon: CheckCircle2,    label: "Vendues" },
  { href: "/csv",   icon: FileSpreadsheet, label: "CSV" },
];

const PAGE_TITLES: Record<string, { title: string; sub: string }> = {
  "/":          { title: "Dashboard",     sub: "Vue d'ensemble" },
  "/stock":     { title: "En stock",      sub: "Tes paires disponibles" },
  "/sold":      { title: "Vendues",       sub: "Historique des ventes" },
  "/add":       { title: "Ajouter",       sub: "Nouvelle paire" },
  "/csv":       { title: "Import / Export", sub: "Gérer en masse" },
  "/calendar":  { title: "Calendrier",    sub: "Drops programmés" },
  "/catalogue": { title: "Catalogue",     sub: "Base StockX" },
};

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { title, sub } = PAGE_TITLES[location] || { title: "Page", sub: "" };

  const { data: sneakers = [] } = useQuery<Sneaker[]>({
    queryKey: ["/api/sneakers"],
    queryFn: () => apiRequest("GET", "/api/sneakers").then(r => r.json()),
  });
  const stockCount = sneakers.filter(s => s.status === "stock").length;

  return (
    <div className="flex h-screen overflow-hidden bg-[#F0F2F5]">

      {/* ── Desktop sidebar ───────────────────────────────────── */}
      <aside className="hidden md:flex flex-col w-52 shrink-0 bg-white border-r border-[#E2E6ED]">
        <div className="px-5 py-4 border-b border-[#E2E6ED]">
          <div className="flex items-center gap-2">
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="7" fill="#2563EB"/>
              <path d="M7 18.5C7 18.5 9 14 14 13C17 12.5 20 14 21 15L21 17C21 17.8 20.3 18.5 19.5 18.5Z" fill="white"/>
              <path d="M7 18.5L7 17.5C7 16.7 7.7 16 8.5 16L14 16L14 18.5Z" fill="rgba(255,255,255,0.5)"/>
              <circle cx="10" cy="10" r="2.5" fill="white" opacity="0.9"/>
            </svg>
            <div>
              <div className="text-[13px] font-bold text-gray-900 leading-tight">Sneakers</div>
              <div className="text-[9px] text-[#2563EB] font-bold tracking-widest uppercase">HUB</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-0.5">
          {NAV.map(({ href, icon: Icon, label }) => {
            const active = location === href;
            const isAdd = href === "/add";
            return (
              <Link key={href} href={href}>
                <a className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
                  isAdd
                    ? "bg-[#2563EB] text-white hover:bg-[#1D4ED8] mt-1"
                    : active
                      ? "bg-[#EFF6FF] text-[#2563EB]"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                }`}>
                  <Icon size={15} strokeWidth={active || isAdd ? 2.5 : 2} />
                  <span className="flex-1">{label}</span>
                  {href === "/stock" && stockCount > 0 && (
                    <span className="text-[10px] font-bold bg-[#2563EB] text-white px-1.5 py-0.5 rounded-full">{stockCount}</span>
                  )}
                </a>
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-[#E2E6ED]">
          <div className="flex items-center gap-2 px-2">
            <div className="w-7 h-7 rounded-full bg-[#2563EB] flex items-center justify-center text-white text-[11px] font-bold">R</div>
            <div><div className="text-[12px] font-semibold text-gray-900">Roman</div><div className="text-[10px] text-gray-400">Reseller</div></div>
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-64 bg-white h-full shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2E6ED]">
              <span className="text-[15px] font-bold text-gray-900">Sneakers HUB</span>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg text-gray-400"><X size={18} /></button>
            </div>
            <nav className="flex-1 px-3 py-3 space-y-1">
              {NAV.map(({ href, icon: Icon, label }) => (
                <Link key={href} href={href}>
                  <a onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium transition-all ${
                      location === href ? "bg-[#EFF6FF] text-[#2563EB]" : "text-gray-600 hover:bg-gray-50"
                    }`}>
                    <Icon size={17} />{label}
                  </a>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-[#E2E6ED] shrink-0 md:px-6">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-1.5 rounded-lg text-gray-500" onClick={() => setMobileOpen(true)}>
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-[15px] font-semibold text-gray-900">{title}</h1>
              <p className="text-[11px] text-gray-400 hidden sm:block">{sub}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="relative p-2 rounded-lg text-gray-400 hover:bg-gray-50">
              <Bell size={16} />
            </button>
            <div className="w-7 h-7 rounded-full bg-[#2563EB] flex items-center justify-center text-white text-[11px] font-bold">R</div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 pb-24 md:pb-6">
          {children}
        </main>

        {/* Bottom nav mobile */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#E2E6ED] flex items-center">
          {BOTTOM_NAV.map(({ href, icon: Icon, label, primary }) => {
            const active = location === href;
            if (primary) return (
              <Link key={href} href={href}>
                <a className="flex-1 flex flex-col items-center py-1.5">
                  <div className="w-11 h-11 rounded-full bg-[#2563EB] flex items-center justify-center shadow-lg -mt-5">
                    <Icon size={22} className="text-white" strokeWidth={2.5} />
                  </div>
                  <span className="text-[9px] font-semibold text-[#2563EB] mt-0.5">{label}</span>
                </a>
              </Link>
            );
            return (
              <Link key={href} href={href}>
                <a className={`flex-1 flex flex-col items-center py-2.5 gap-0.5 ${active ? "text-[#2563EB]" : "text-gray-400"}`}>
                  <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
                  <span className="text-[9px] font-semibold">{label}</span>
                </a>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
