import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";
import { fmt, fmtDate, CONDITION_LABEL } from "@/lib/utils";
import { Search, X, TrendingUp, DollarSign, BarChart2, Trash2, ShoppingBag, ArrowUpRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Sold() {
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const { data: sneakers = [] } = useQuery<Sneaker[]>({
    queryKey: ["/api/sneakers"],
    queryFn: () => apiRequest("GET", "/api/sneakers").then(r => r.json()),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/sneakers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] }); toast({ title: "Supprimé" }); },
  });

  // Remettre en stock
  const restoreMut = useMutation({
    mutationFn: (id: number) => apiRequest("PATCH", `/api/sneakers/${id}`, { status: "stock", sellDate: null, sellPrice: null }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] }); toast({ title: "Remise en stock ✓" }); },
  });

  const sold = sneakers
    .filter(s => s.status === "vendu")
    .filter(s => !search || [s.brand, s.model, s.colorway || "", s.sku || ""].some(f => f.toLowerCase().includes(search.toLowerCase())))
    .sort((a, b) => (b.sellDate || "").localeCompare(a.sellDate || ""));

  const totalProfit = sold.reduce((acc, s) => acc + (s.sellPrice ? s.sellPrice - s.buyPrice : 0), 0);
  const totalRevenue = sold.reduce((acc, s) => acc + (s.sellPrice || 0), 0);
  const avgMargin = sold.filter(s => s.sellPrice).length > 0
    ? Math.round(sold.filter(s => s.sellPrice).reduce((acc, s) => acc + ((s.sellPrice! - s.buyPrice) / s.buyPrice * 100), 0) / sold.filter(s => s.sellPrice).length)
    : 0;

  return (
    <div className="space-y-4 max-w-[1280px]">
      {/* KPIs rapides */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-[#E2E6ED] p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={14} className="text-green-500" />
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Profit net</span>
          </div>
          <div className={`text-[20px] font-black tabnum ${totalProfit >= 0 ? "text-green-600" : "text-red-500"}`}>{totalProfit >= 0 ? "+" : ""}{fmt(totalProfit)}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">{sold.length} vente{sold.length > 1 ? "s" : ""}</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E6ED] p-4">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign size={14} className="text-[#2563EB]" />
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">CA total</span>
          </div>
          <div className="text-[20px] font-black text-gray-900 tabnum">{fmt(totalRevenue)}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">encaissé</div>
        </div>
        <div className="bg-white rounded-2xl border border-[#E2E6ED] p-4">
          <div className="flex items-center gap-2 mb-1">
            <BarChart2 size={14} className="text-purple-500" />
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Marge moy.</span>
          </div>
          <div className="text-[20px] font-black text-gray-900 tabnum">+{avgMargin}%</div>
          <div className="text-[11px] text-gray-400 mt-0.5">en moyenne</div>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…"
          className="w-full pl-9 pr-8 py-2.5 text-[13px] bg-white border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] transition-all" />
        {search && <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2"><X size={13} className="text-gray-400" /></button>}
      </div>

      {/* Empty */}
      {sold.length === 0 && (
        <div className="flex flex-col items-center py-16 gap-3">
          <div className="w-14 h-14 rounded-full bg-[#F0F2F5] flex items-center justify-center">
            <ShoppingBag size={22} className="text-gray-300" />
          </div>
          <p className="text-[13px] font-semibold text-gray-600">Aucune paire vendue</p>
          <p className="text-[11px] text-gray-400">Marque une paire comme vendue depuis le stock</p>
        </div>
      )}

      {/* Table */}
      {sold.length > 0 && (
        <div className="bg-white rounded-2xl border border-[#E2E6ED] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-[#F0F2F5]">
                  {["", "Paire", "SKU", "Taille", "Achat", "Vente", "Profit", "Plateforme", "Date vente", ""].map((h,i) => (
                    <th key={i} className="px-4 py-3 text-left text-[10px] font-bold text-gray-400 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sold.map(s => {
                  const profit = s.sellPrice ? s.sellPrice - s.buyPrice : null;
                  const pct = profit !== null ? Math.round((profit / s.buyPrice) * 100) : null;
                  return (
                    <tr key={s.id} className="border-b border-[#F5F6F8] last:border-0 hover:bg-[#F8F9FB] transition-colors">
                      <td className="px-3 py-3">
                        <div className="w-10 h-10 rounded-xl bg-[#F0F2F5] overflow-hidden flex items-center justify-center shrink-0">
                          {s.imageUrl
                            ? <img src={s.imageUrl} alt={s.model} className="w-full h-full object-contain" onError={e => { (e.target as HTMLImageElement).style.display="none"; }} />
                            : <ShoppingBag size={16} className="text-gray-300" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[13px] font-bold text-gray-900 whitespace-nowrap">{s.brand} {s.model}</div>
                        <div className="text-[11px] text-gray-400">{s.colorway || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono text-gray-500 whitespace-nowrap">{s.sku || "—"}</td>
                      <td className="px-4 py-3 text-[12px] font-semibold text-gray-700 tabnum">EU {s.sizeEu}</td>
                      <td className="px-4 py-3 text-[13px] tabnum text-gray-700">{fmt(s.buyPrice)}</td>
                      <td className="px-4 py-3 text-[13px] tabnum text-gray-700">{s.sellPrice ? fmt(s.sellPrice) : "—"}</td>
                      <td className="px-4 py-3">
                        {profit !== null ? (
                          <div className={`flex items-center gap-1 ${profit >= 0 ? "text-green-600" : "text-red-500"}`}>
                            {profit >= 0 && <ArrowUpRight size={12} />}
                            <span className="text-[13px] font-black tabnum">{profit >= 0 ? "+" : ""}{fmt(profit)}</span>
                            <span className="text-[10px] opacity-60">({pct}%)</span>
                          </div>
                        ) : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-gray-500">{s.platform || "—"}</td>
                      <td className="px-4 py-3 text-[12px] text-gray-500 whitespace-nowrap">{fmtDate(s.sellDate)}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => restoreMut.mutate(s.id)}
                            title="Remettre en stock"
                            className="p-1.5 rounded-lg text-gray-300 hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-all text-[10px] font-bold">
                            ↩
                          </button>
                          <button onClick={() => deleteMut.mutate(s.id)}
                            className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
