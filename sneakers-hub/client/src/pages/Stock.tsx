import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";
import { fmt, fmtDate, CONDITION_LABEL } from "@/lib/utils";
import { CheckCircle2, Trash2, Pencil, Search, X, SlidersHorizontal, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { SellModal } from "@/components/SellModal";
import { EditModal } from "@/components/EditModal";

export default function Stock() {
  const [search, setSearch] = useState("");
  const [filterBrand, setFilterBrand] = useState("all");
  const [filterSize, setFilterSize] = useState("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sellTarget, setSellTarget] = useState<Sneaker | null>(null);
  const [editTarget, setEditTarget] = useState<Sneaker | null>(null);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: sneakers = [], isLoading } = useQuery<Sneaker[]>({
    queryKey: ["/api/sneakers"],
    queryFn: () => apiRequest("GET", "/api/sneakers").then(r => r.json()),
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/sneakers/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] }); toast({ title: "Paire supprimée" }); },
  });

  const stock = sneakers.filter(s => s.status === "stock");
  const brands = ["all", ...Array.from(new Set(stock.map(s => s.brand))).sort()];
  const sizes = ["all", ...Array.from(new Set(stock.map(s => s.sizeEu.toString()))).sort((a,b) => parseFloat(a)-parseFloat(b))];

  const filtered = stock
    .filter(s => filterBrand === "all" || s.brand === filterBrand)
    .filter(s => filterSize === "all" || s.sizeEu.toString() === filterSize)
    .filter(s => !search || [s.brand, s.model, s.colorway || "", s.sku || ""].some(f => f.toLowerCase().includes(search.toLowerCase())));

  if (isLoading) return <div className="flex items-center justify-center h-48 text-gray-400 text-[13px]">Chargement…</div>;

  return (
    <div className="space-y-4 max-w-[1280px]">
      {/* Top bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Rechercher…"
              className="w-full pl-9 pr-8 py-2.5 text-[13px] bg-white border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] transition-all" />
            {search && <button onClick={() => setSearch("")} className="absolute right-2.5 top-1/2 -translate-y-1/2"><X size={13} className="text-gray-400" /></button>}
          </div>
          <select value={filterBrand} onChange={e => setFilterBrand(e.target.value)}
            className="px-3 py-2.5 text-[12px] bg-white border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] text-gray-600">
            {brands.map(b => <option key={b} value={b}>{b === "all" ? "Toutes marques" : b}</option>)}
          </select>
          <select value={filterSize} onChange={e => setFilterSize(e.target.value)}
            className="px-3 py-2.5 text-[12px] bg-white border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] text-gray-600">
            {sizes.map(s => <option key={s} value={s}>{s === "all" ? "Toutes tailles" : `EU ${s}`}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-gray-400">{filtered.length} paire{filtered.length > 1 ? "s" : ""}</span>
          <button onClick={() => navigate("/add")}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-bold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] transition-all">
            + Ajouter
          </button>
        </div>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-16 h-16 rounded-full bg-[#F0F2F5] flex items-center justify-center">
            <ShoppingBag size={24} className="text-gray-300" />
          </div>
          <div className="text-center">
            <p className="text-[14px] font-semibold text-gray-700">{search ? "Aucune paire trouvée" : "Stock vide"}</p>
            <p className="text-[12px] text-gray-400 mt-0.5">{search ? "Essaie un autre terme" : "Ajoute ta première paire"}</p>
          </div>
          {!search && (
            <button onClick={() => navigate("/add")}
              className="px-5 py-2.5 text-[13px] font-bold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] transition-all">
              + Ajouter une paire
            </button>
          )}
        </div>
      )}

      {/* Grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(s => (
            <SneakerCard key={s.id} sneaker={s}
              onSell={() => setSellTarget(s)}
              onEdit={() => setEditTarget(s)}
              onDelete={() => deleteMut.mutate(s.id)} />
          ))}
        </div>
      )}

      {sellTarget && <SellModal sneaker={sellTarget} onClose={() => setSellTarget(null)} />}
      {editTarget && <EditModal sneaker={editTarget} onClose={() => setEditTarget(null)} />}
    </div>
  );
}

function SneakerCard({ sneaker: s, onSell, onEdit, onDelete }: {
  sneaker: Sneaker; onSell: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const stockValue = s.sellPrice ? s.sellPrice - s.buyPrice : null;
  return (
    <div className="bg-white rounded-2xl border border-[#E2E6ED] overflow-hidden hover:shadow-md transition-all group flex flex-col">
      {/* Photo */}
      <div className="relative bg-[#F8F9FB] h-44 flex items-center justify-center overflow-hidden">
        {s.imageUrl ? (
          <img src={s.imageUrl} alt={s.model}
            className="h-full w-full object-contain p-3 group-hover:scale-105 transition-transform duration-300"
            onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />
        ) : (
          <div className="flex flex-col items-center gap-2 text-gray-300">
            <ShoppingBag size={32} />
            <span className="text-[11px]">Pas de photo</span>
          </div>
        )}
        {/* Condition badge */}
        <span className="absolute top-2 left-2 bg-white/90 border border-[#E2E6ED] text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-sm">
          {CONDITION_LABEL[s.condition] || s.condition}
        </span>
        {/* Edit */}
        <button onClick={onEdit}
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 border border-[#E2E6ED] flex items-center justify-center text-gray-400 opacity-0 group-hover:opacity-100 transition-all hover:text-[#2563EB]">
          <Pencil size={12} />
        </button>
      </div>

      {/* Info */}
      <div className="p-3.5 flex flex-col gap-2 flex-1">
        <div>
          <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">{s.brand}</div>
          <div className="text-[14px] font-bold text-gray-900 leading-tight truncate">{s.model}</div>
          {s.colorway && <div className="text-[11px] text-gray-400 truncate">{s.colorway}</div>}
        </div>

        {/* SKU + taille */}
        <div className="flex items-center gap-2 text-[11px] text-gray-500">
          {s.sku && <span className="font-mono bg-[#F0F2F5] px-1.5 py-0.5 rounded">{s.sku}</span>}
          <span className="bg-[#F0F2F5] px-1.5 py-0.5 rounded font-semibold">EU {s.sizeEu}</span>
          {s.sizeUs && <span className="text-gray-400">/ US {s.sizeUs}</span>}
        </div>

        {/* Prix */}
        <div className="flex items-center justify-between mt-auto pt-1 border-t border-[#F0F2F5]">
          <div>
            <div className="text-[10px] text-gray-400">Achat</div>
            <div className="text-[14px] font-bold text-gray-900 tabnum">{fmt(s.buyPrice)}</div>
          </div>
          {s.sellPrice && (
            <div className="text-right">
              <div className="text-[10px] text-gray-400">Prix cible</div>
              <div className="text-[14px] font-bold text-gray-900 tabnum">{fmt(s.sellPrice)}</div>
            </div>
          )}
          {s.sellPrice && (
            <div className="text-right">
              <div className="text-[10px] text-gray-400">Marge est.</div>
              <div className={`text-[13px] font-bold tabnum ${(s.sellPrice - s.buyPrice) >= 0 ? "text-green-600" : "text-red-500"}`}>
                +{fmt(s.sellPrice - s.buyPrice)}
              </div>
            </div>
          )}
        </div>

        {/* SELL BUTTON — action principale */}
        <button onClick={onSell}
          className="w-full flex items-center justify-center gap-2 py-3 text-[13px] font-bold text-white bg-green-500 rounded-xl hover:bg-green-600 active:scale-95 transition-all shadow-sm shadow-green-200">
          <CheckCircle2 size={16} />
          Vendre
        </button>

        {/* Secondary actions */}
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-gray-400">{fmtDate(s.buyDate)}</span>
          <button onClick={onDelete} className="p-1.5 text-gray-300 hover:text-red-400 transition-all">
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
