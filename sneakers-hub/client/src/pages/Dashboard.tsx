import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Sneaker, Drop } from "@shared/schema";
import { fmt, fmtDate } from "@/lib/utils";
import { TrendingUp, Package, DollarSign, Target, ArrowUpRight, Clock, ShoppingBag, Zap, CheckCircle2, Plus } from "lucide-react";
import { useLocation } from "wouter";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";

const PIE_COLORS = ["#2563EB", "#16A34A", "#D97706"];

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: sneakers = [] } = useQuery<Sneaker[]>({
    queryKey: ["/api/sneakers"],
    queryFn: () => apiRequest("GET", "/api/sneakers").then(r => r.json()),
  });
  const { data: drops = [] } = useQuery<Drop[]>({
    queryKey: ["/api/drops"],
    queryFn: () => apiRequest("GET", "/api/drops").then(r => r.json()),
  });

  const sold = sneakers.filter(s => s.status === "vendu");
  const stock = sneakers.filter(s => s.status === "stock");
  const totalProfit = sold.reduce((acc, s) => acc + (s.sellPrice ? s.sellPrice - s.buyPrice : 0), 0);
  const totalRevenue = sold.reduce((acc, s) => acc + (s.sellPrice || 0), 0);
  const stockValue = stock.reduce((acc, s) => acc + s.buyPrice, 0);
  const avgMargin = sold.filter(s => s.sellPrice).length > 0
    ? Math.round(sold.filter(s => s.sellPrice).reduce((acc, s) => acc + ((s.sellPrice! - s.buyPrice) / s.buyPrice * 100), 0) / sold.filter(s => s.sellPrice).length)
    : 0;

  // Monthly data
  const byMonth: Record<string, number> = {};
  sold.forEach(s => {
    if (!s.sellDate) return;
    const m = s.sellDate.slice(0, 7);
    byMonth[m] = (byMonth[m] || 0) + (s.sellPrice ? s.sellPrice - s.buyPrice : 0);
  });
  const monthlyData = Object.keys(byMonth).sort().slice(-6).map(m => ({
    name: new Date(m + "-01").toLocaleDateString("fr-FR", { month: "short" }),
    profit: Math.round(byMonth[m]),
  }));

  const pieData = [
    { name: "En stock", value: stock.length },
    { name: "Vendus", value: sold.length },
  ].filter(d => d.value > 0);

  const recentStock = [...stock].sort((a, b) => b.id - a.id).slice(0, 4);
  const recentSold = [...sold].sort((a, b) => (b.sellDate || "").localeCompare(a.sellDate || "")).slice(0, 3);
  const upcomingDrops = drops.filter(d => d.status === "upcoming" || d.status === "live").slice(0, 3);

  const tooltipStyle = { fontSize: 11, backgroundColor: "#fff", border: "1px solid #E2E6ED", borderRadius: 10, padding: "6px 10px" };

  return (
    <div className="space-y-5 max-w-[1280px]">
      {/* ── KPIs ─────────────────────────────────────────────── */}
      <div className="flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:overflow-visible md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
        {[
          { title: "Profit net", value: fmt(totalProfit), sub: `${sold.length} ventes`, delta: `Marge moy. +${avgMargin}%`, icon: TrendingUp, color: "bg-green-50 text-green-600", pos: true },
          { title: "CA total", value: fmt(totalRevenue), sub: "Encaissé", delta: null, icon: DollarSign, color: "bg-[#EFF6FF] text-[#2563EB]", pos: true },
          { title: "En stock", value: `${stock.length}`, sub: `Valeur ${fmt(stockValue)}`, delta: null, icon: Package, color: "bg-amber-50 text-amber-600", pos: false },
          { title: "Taux de vente", value: `${sneakers.length > 0 ? Math.round(sold.length/sneakers.length*100) : 0}%`, sub: `${sold.length} / ${sneakers.length}`, delta: null, icon: Target, color: "bg-purple-50 text-purple-600", pos: false },
        ].map(({ title, value, sub, delta, icon: Icon, color, pos }) => (
          <div key={title} className="bg-white rounded-2xl border border-[#E2E6ED] p-4 flex flex-col gap-2 min-w-[150px] md:min-w-0">
            <div className="flex items-start justify-between">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">{title}</span>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}><Icon size={14} strokeWidth={2.5} /></div>
            </div>
            <div className="text-[22px] font-black text-gray-900 tabnum leading-tight">{value}</div>
            <div className="text-[11px] text-gray-400">{sub}</div>
            {delta && <div className="flex items-center gap-0.5 text-[11px] font-semibold text-green-600"><ArrowUpRight size={11} />{delta}</div>}
          </div>
        ))}
      </div>

      {/* ── Actions rapides ───────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Ajouter une paire", href: "/add", icon: Plus, cls: "bg-[#2563EB] text-white hover:bg-[#1D4ED8]" },
          { label: "Voir le stock", href: "/stock", icon: Package, cls: "bg-white text-gray-700 border border-[#E2E6ED] hover:bg-gray-50" },
          { label: "Historique ventes", href: "/sold", icon: CheckCircle2, cls: "bg-white text-gray-700 border border-[#E2E6ED] hover:bg-gray-50" },
          { label: "Import CSV", href: "/csv", icon: ArrowUpRight, cls: "bg-white text-gray-700 border border-[#E2E6ED] hover:bg-gray-50" },
        ].map(({ label, href, icon: Icon, cls }) => (
          <button key={href} onClick={() => navigate(href)}
            className={`flex items-center gap-2.5 px-4 py-3.5 rounded-2xl text-[13px] font-bold transition-all ${cls}`}>
            <Icon size={16} />{label}
          </button>
        ))}
      </div>

      {/* ── Graphiques ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-white rounded-2xl border border-[#E2E6ED] p-5">
          <h2 className="text-[13px] font-bold text-gray-900 mb-4">Profit mensuel (€)</h2>
          {monthlyData.length > 0 ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "#9CA3AF" }} axisLine={false} tickLine={false} tickFormatter={v => fmt(v)} width={58} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [fmt(v), "Profit"]} />
                  <Bar dataKey="profit" fill="#2563EB" radius={[6,6,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center">
              <div className="text-center">
                <p className="text-[13px] font-semibold text-gray-400">Aucune vente enregistrée</p>
                <button onClick={() => navigate("/add")} className="mt-2 text-[12px] text-[#2563EB] font-semibold">Ajouter une paire →</button>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E6ED] p-5">
          <h2 className="text-[13px] font-bold text-gray-900 mb-1">Répartition</h2>
          <p className="text-[11px] text-gray-400 mb-2">{sneakers.length} paires</p>
          {pieData.length > 0 ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                    {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]} />)}
                  </Pie>
                  <Legend iconType="circle" iconSize={8} formatter={(v: string, e: any) => <span style={{ fontSize: 11, color: "#6B7280" }}>{v} ({e.payload.value})</span>} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number, n: string) => [v + " paires", n]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-44 flex items-center justify-center text-[12px] text-gray-400">Aucune paire</div>
          )}
        </div>
      </div>

      {/* ── Stock + Ventes récentes + Drops ──────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Stock récent */}
        <div className="bg-white rounded-2xl border border-[#E2E6ED] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0F2F5]">
            <h2 className="text-[13px] font-bold text-gray-900">Stock récent</h2>
            <button onClick={() => navigate("/stock")} className="text-[11px] text-[#2563EB] font-semibold">Tout voir →</button>
          </div>
          <div className="divide-y divide-[#F5F6F8]">
            {recentStock.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-[12px] text-gray-400">Stock vide</p>
                <button onClick={() => navigate("/add")} className="mt-1 text-[11px] text-[#2563EB] font-semibold">+ Ajouter</button>
              </div>
            ) : recentStock.map(s => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#F8F9FB] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[#F0F2F5] overflow-hidden flex items-center justify-center shrink-0">
                  {s.imageUrl ? <img src={s.imageUrl} alt={s.model} className="w-full h-full object-contain" onError={e => { (e.target as HTMLImageElement).style.display="none"; }} />
                    : <ShoppingBag size={16} className="text-gray-300" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-bold text-gray-900 truncate">{s.brand} {s.model}</div>
                  <div className="text-[10px] text-gray-400">EU {s.sizeEu}</div>
                </div>
                <div className="text-right">
                  <div className="text-[12px] font-bold text-gray-900 tabnum">{fmt(s.buyPrice)}</div>
                  {s.sellPrice && <div className="text-[10px] text-green-600 font-semibold">cible {fmt(s.sellPrice)}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Ventes récentes */}
        <div className="bg-white rounded-2xl border border-[#E2E6ED] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0F2F5]">
            <h2 className="text-[13px] font-bold text-gray-900">Ventes récentes</h2>
            <button onClick={() => navigate("/sold")} className="text-[11px] text-[#2563EB] font-semibold">Tout voir →</button>
          </div>
          <div className="divide-y divide-[#F5F6F8]">
            {recentSold.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-gray-400">Aucune vente</div>
            ) : recentSold.map(s => {
              const profit = s.sellPrice ? s.sellPrice - s.buyPrice : null;
              return (
                <div key={s.id} className="flex items-center gap-3 px-4 py-3 hover:bg-[#F8F9FB] transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-[#F0F2F5] overflow-hidden flex items-center justify-center shrink-0">
                    {s.imageUrl ? <img src={s.imageUrl} alt={s.model} className="w-full h-full object-contain" onError={e => { (e.target as HTMLImageElement).style.display="none"; }} />
                      : <ShoppingBag size={16} className="text-gray-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-bold text-gray-900 truncate">{s.brand} {s.model}</div>
                    <div className="text-[10px] text-gray-400">{fmtDate(s.sellDate)}</div>
                  </div>
                  {profit !== null && (
                    <div className={`text-[13px] font-black tabnum ${profit >= 0 ? "text-green-600" : "text-red-500"}`}>
                      {profit >= 0 ? "+" : ""}{fmt(profit)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Prochains drops */}
        <div className="bg-white rounded-2xl border border-[#E2E6ED] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0F2F5]">
            <h2 className="text-[13px] font-bold text-gray-900">Prochains drops</h2>
            <button onClick={() => navigate("/calendar")} className="text-[11px] text-[#2563EB] font-semibold">Calendrier →</button>
          </div>
          <div className="divide-y divide-[#F5F6F8]">
            {upcomingDrops.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-gray-400">Aucun drop à venir</div>
            ) : upcomingDrops.map(d => {
              const margin = d.resellEstimate && d.retailPrice ? Math.round(((d.resellEstimate - d.retailPrice) / d.retailPrice) * 100) : null;
              return (
                <div key={d.id} className="px-4 py-3 hover:bg-[#F8F9FB] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        {d.status === "live" && <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />}
                        <span className="text-[10px] font-bold text-gray-400 uppercase">{d.brand}</span>
                      </div>
                      <div className="text-[12px] font-bold text-gray-900 truncate">{d.model}</div>
                      <div className="flex items-center gap-1 text-[10px] text-gray-400 mt-0.5">
                        <Clock size={9} />
                        {new Date(d.dropDate).toLocaleDateString("fr-FR", { day:"numeric", month:"short" })} · {d.platform}
                      </div>
                    </div>
                    {margin !== null && (
                      <div className="text-right shrink-0">
                        <div className="text-[13px] font-black text-green-600 tabnum">+{margin}%</div>
                        {d.resellEstimate && <div className="text-[10px] text-gray-400 tabnum">{fmt(d.resellEstimate)}</div>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
