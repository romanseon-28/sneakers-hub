import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { fmt, CONDITIONS, BRANDS, PLATFORMS, euToUs, usToEu } from "@/lib/utils";
import { Search, X, Check, Camera, Zap, ChevronDown } from "lucide-react";

interface KicksProduct {
  id: string; title: string; brand: string; model: string;
  sku: string; image: string; avg_price: number; min_price: number;
}

// ── Autocomplete search ──────────────────────────────────────────
function QuickSearch({ onSelect }: { onSelect: (p: KicksProduct) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const { data, isFetching } = useQuery({
    queryKey: ["/api/kicks/search", q],
    queryFn: () => apiRequest("GET", `/api/kicks/search?q=${encodeURIComponent(q)}&limit=8`).then(r => r.json()),
    enabled: q.length >= 2,
    staleTime: 30_000,
  });
  const results: KicksProduct[] = data?.data || [];

  useEffect(() => { setOpen(q.length >= 2 && results.length > 0); }, [q, results]);
  useEffect(() => {
    const fn = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  return (
    <div ref={ref} className="relative">
      <div className="flex items-center gap-2.5 px-4 py-3.5 bg-[#EFF6FF] border-2 border-[#2563EB]/30 focus-within:border-[#2563EB] rounded-2xl transition-all">
        <Search size={16} className="text-[#2563EB] shrink-0" />
        <input value={q} onChange={e => setQ(e.target.value)}
          placeholder="Recherche rapide StockX (Jordan 1, Yeezy 350, Dunk…)"
          className="flex-1 bg-transparent text-[14px] text-gray-900 placeholder-[#93C5FD] outline-none" />
        {isFetching && <div className="w-4 h-4 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin shrink-0" />}
        {q && !isFetching && <button onClick={() => { setQ(""); setOpen(false); }}><X size={14} className="text-gray-400" /></button>}
      </div>
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-white border border-[#E2E6ED] rounded-2xl shadow-xl overflow-hidden max-h-80 overflow-y-auto">
          {results.map(r => {
            const p = r.avg_price || r.min_price;
            return (
              <button key={r.id} onClick={() => { onSelect(r); setQ(""); setOpen(false); }}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#F8F9FB] transition-colors text-left">
                <div className="w-12 h-12 shrink-0 rounded-xl bg-[#F0F2F5] overflow-hidden flex items-center justify-center border border-[#E2E6ED]">
                  {r.image && <img src={r.image} alt={r.title} className="w-full h-full object-contain p-0.5" onError={e => { (e.target as HTMLImageElement).style.display = "none"; }} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-bold text-gray-900 truncate">{r.title}</div>
                  <div className="text-[11px] text-gray-400 font-mono">{r.sku || "—"}</div>
                </div>
                {p > 0 && (
                  <div className="text-right shrink-0">
                    <div className="text-[12px] font-bold text-gray-900 tabnum">{fmt(p)}</div>
                    <div className="text-[10px] text-gray-400">marché</div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface FormData {
  brand: string; model: string; sku: string; colorway: string;
  sizeEu: string; sizeUs: string; condition: string;
  buyPrice: string; sellPrice: string; platform: string;
  buyDate: string; notes: string; imageUrl: string;
}

const empty = (): FormData => ({
  brand: "Nike", model: "", sku: "", colorway: "",
  sizeEu: "42", sizeUs: "8.5", condition: "neuf",
  buyPrice: "", sellPrice: "", platform: "",
  buyDate: new Date().toISOString().slice(0,10),
  notes: "", imageUrl: "",
});

export default function AddSneaker() {
  const [form, setForm] = useState<FormData>(empty());
  const [preview, setPreview] = useState<string | null>(null);
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const set = (k: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const v = e.target.value;
    setForm(p => {
      const next = { ...p, [k]: v };
      // Auto-convert sizes
      if (k === "sizeEu" && v) next.sizeUs = euToUs(parseFloat(v)).toString();
      if (k === "sizeUs" && v) next.sizeEu = usToEu(parseFloat(v)).toString();
      return next;
    });
  };

  const applyProduct = (p: KicksProduct) => {
    const price = p.avg_price || p.min_price;
    setForm(prev => ({
      ...prev,
      brand: p.brand || prev.brand,
      model: p.model || p.title,
      sku: p.sku || prev.sku,
      buyPrice: prev.buyPrice || (price > 0 ? Math.round(price).toString() : ""),
      sellPrice: prev.sellPrice || (price > 0 ? Math.round(price * 1.2).toString() : ""),
      imageUrl: p.image || prev.imageUrl,
    }));
    setPreview(p.image || null);
  };

  const addMut = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/sneakers", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] });
      toast({ title: "Paire ajoutée au stock ✓" });
      navigate("/stock");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.model || !form.buyPrice) return;
    addMut.mutate({
      brand: form.brand, model: form.model, sku: form.sku || null,
      colorway: form.colorway || null,
      sizeEu: parseFloat(form.sizeEu), sizeUs: parseFloat(form.sizeUs) || null,
      condition: form.condition,
      buyPrice: parseFloat(form.buyPrice),
      sellPrice: form.sellPrice ? parseFloat(form.sellPrice) : null,
      status: "stock", platform: form.platform || null,
      buyDate: form.buyDate, sellDate: null,
      imageUrl: form.imageUrl || null, notes: form.notes || null,
    });
  };

  const profit = form.buyPrice && form.sellPrice
    ? parseFloat(form.sellPrice) - parseFloat(form.buyPrice) : null;
  const profitPct = profit !== null && form.buyPrice
    ? Math.round((profit / parseFloat(form.buyPrice)) * 100) : null;

  const inputCls = "w-full px-3.5 py-3 text-[14px] border border-[#E2E6ED] rounded-xl bg-white focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-all";
  const labelCls = "text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5 block";

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Quick search */}
      <div className="bg-white rounded-2xl border border-[#E2E6ED] p-4 space-y-3">
        <div>
          <p className="text-[13px] font-bold text-gray-900 mb-0.5">Recherche rapide</p>
          <p className="text-[11px] text-gray-400">Tape un nom pour remplir automatiquement depuis StockX</p>
        </div>
        <QuickSearch onSelect={applyProduct} />
        {/* Preview */}
        {preview && (
          <div className="flex items-center gap-3 p-3 bg-[#F8F9FB] rounded-xl border border-[#E2E6ED]">
            <img src={preview} alt="preview" className="w-14 h-14 object-contain rounded-xl bg-white shrink-0" onError={() => setPreview(null)} />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-bold text-gray-900 truncate">{form.brand} {form.model}</div>
              {form.sku && <div className="text-[11px] text-gray-400 font-mono">{form.sku}</div>}
            </div>
            <button onClick={() => { setPreview(null); setForm(p => ({ ...p, imageUrl: "" })); }} className="text-gray-300 hover:text-gray-500">
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-[#E2E6ED] p-5 space-y-5">
        <p className="text-[13px] font-bold text-gray-900">Informations</p>

        {/* Marque + Modèle */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Marque *</label>
            <select value={form.brand} onChange={set("brand")} className={inputCls}>
              {BRANDS.map(b => <option key={b}>{b}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Modèle *</label>
            <input required value={form.model} onChange={set("model")} placeholder="Air Jordan 1 High OG" className={inputCls} />
          </div>
        </div>

        {/* SKU + Colorway */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>SKU</label>
            <input value={form.sku} onChange={set("sku")} placeholder="DD1391-100" className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>Colorway</label>
            <input value={form.colorway} onChange={set("colorway")} placeholder="Panda, Chicago…" className={inputCls} />
          </div>
        </div>

        {/* Taille EU + US + État */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Taille EU *</label>
            <input type="number" step="0.5" min="35" max="55" required value={form.sizeEu} onChange={set("sizeEu")} className={`${inputCls} tabnum`} />
          </div>
          <div>
            <label className={labelCls}>Taille US</label>
            <input type="number" step="0.5" value={form.sizeUs} onChange={set("sizeUs")} className={`${inputCls} tabnum`} />
          </div>
          <div>
            <label className={labelCls}>État</label>
            <select value={form.condition} onChange={set("condition")} className={inputCls}>
              {CONDITIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
        </div>

        <div className="border-t border-[#F0F2F5] pt-4">
          <p className="text-[13px] font-bold text-gray-900 mb-3">Prix</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Prix d'achat (€) *</label>
              <input required type="number" step="1" value={form.buyPrice} onChange={set("buyPrice")} placeholder="180" className={`${inputCls} tabnum text-[16px] font-bold`} />
            </div>
            <div>
              <label className={labelCls}>Prix de vente visé (€)</label>
              <input type="number" step="1" value={form.sellPrice} onChange={set("sellPrice")} placeholder="350" className={`${inputCls} tabnum text-[16px] font-bold`} />
            </div>
          </div>
          {/* Marge */}
          {profit !== null && (
            <div className={`mt-2 flex items-center gap-2 px-3 py-2.5 rounded-xl text-[12px] font-bold ${
              profit >= 0 ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-600"
            }`}>
              <Zap size={13} />
              Marge estimée : {profit >= 0 ? "+" : ""}{fmt(profit)} ({profitPct}%)
            </div>
          )}
        </div>

        <div className="border-t border-[#F0F2F5] pt-4">
          <p className="text-[13px] font-bold text-gray-900 mb-3">Détails</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Date d'entrée</label>
              <input type="date" value={form.buyDate} onChange={set("buyDate")} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Plateforme</label>
              <select value={form.platform} onChange={set("platform")} className={inputCls}>
                <option value="">—</option>
                {PLATFORMS.map(p => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-3">
            <label className={labelCls}>Notes</label>
            <textarea value={form.notes} onChange={set("notes")} rows={2}
              placeholder="Notes libres…"
              className={`${inputCls} resize-none`} />
          </div>
        </div>

        {/* Submit */}
        <button type="submit" disabled={addMut.isPending}
          className="w-full flex items-center justify-center gap-2.5 py-4 text-[15px] font-black text-white bg-[#2563EB] rounded-2xl hover:bg-[#1D4ED8] active:scale-98 disabled:opacity-60 transition-all shadow-lg shadow-blue-200">
          {addMut.isPending
            ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : <><Check size={18} /> Ajouter au stock</>}
        </button>
      </form>
    </div>
  );
}
