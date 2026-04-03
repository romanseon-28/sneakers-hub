import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";
import { CONDITIONS, BRANDS, PLATFORMS, fmt } from "@/lib/utils";
import { X, Check, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function EditModal({ sneaker: s, onClose }: { sneaker: Sneaker; onClose: () => void }) {
  const [form, setForm] = useState({
    brand: s.brand, model: s.model, sku: s.sku || "", colorway: s.colorway || "",
    sizeEu: s.sizeEu.toString(), sizeUs: s.sizeUs?.toString() || "",
    condition: s.condition, buyPrice: s.buyPrice.toString(),
    sellPrice: s.sellPrice?.toString() || "", platform: s.platform || "",
    buyDate: s.buyDate, notes: s.notes || "", imageUrl: s.imageUrl || "",
  });
  const { toast } = useToast();
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>) =>
    setForm(p => ({ ...p, [k]: e.target.value }));

  const mut = useMutation({
    mutationFn: () => apiRequest("PATCH", `/api/sneakers/${s.id}`, {
      brand: form.brand, model: form.model, sku: form.sku || null,
      colorway: form.colorway || null, sizeEu: parseFloat(form.sizeEu),
      sizeUs: form.sizeUs ? parseFloat(form.sizeUs) : null, condition: form.condition,
      buyPrice: parseFloat(form.buyPrice), sellPrice: form.sellPrice ? parseFloat(form.sellPrice) : null,
      platform: form.platform || null, buyDate: form.buyDate,
      imageUrl: form.imageUrl || null, notes: form.notes || null,
    }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] }); toast({ title: "Mis à jour ✓" }); onClose(); },
  });

  const inputCls = "w-full px-3 py-2.5 text-[13px] border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] transition-all";
  const labelCls = "text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1 block";

  const profit = form.buyPrice && form.sellPrice ? parseFloat(form.sellPrice) - parseFloat(form.buyPrice) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full md:max-w-lg md:rounded-2xl rounded-t-3xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="md:hidden flex justify-center pt-3 pb-1"><div className="w-10 h-1 bg-gray-200 rounded-full" /></div>
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#F0F2F5]">
          <h2 className="text-[15px] font-bold text-gray-900">Modifier la paire</h2>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Marque</label>
              <select value={form.brand} onChange={set("brand")} className={inputCls}>{BRANDS.map(b => <option key={b}>{b}</option>)}</select></div>
            <div><label className={labelCls}>Modèle *</label>
              <input required value={form.model} onChange={set("model")} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>SKU</label>
              <input value={form.sku} onChange={set("sku")} className={`${inputCls} font-mono`} /></div>
            <div><label className={labelCls}>Colorway</label>
              <input value={form.colorway} onChange={set("colorway")} className={inputCls} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className={labelCls}>EU</label>
              <input type="number" step="0.5" value={form.sizeEu} onChange={set("sizeEu")} className={inputCls} /></div>
            <div><label className={labelCls}>US</label>
              <input type="number" step="0.5" value={form.sizeUs} onChange={set("sizeUs")} className={inputCls} /></div>
            <div><label className={labelCls}>État</label>
              <select value={form.condition} onChange={set("condition")} className={inputCls}>{CONDITIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Prix achat (€) *</label>
              <input required type="number" step="1" value={form.buyPrice} onChange={set("buyPrice")} className={`${inputCls} font-bold`} /></div>
            <div><label className={labelCls}>Prix vente (€)</label>
              <input type="number" step="1" value={form.sellPrice} onChange={set("sellPrice")} className={`${inputCls} font-bold`} /></div>
          </div>
          {profit !== null && (
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl text-[12px] font-bold ${profit >= 0 ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-600"}`}>
              <Zap size={12} /> Marge : {profit >= 0 ? "+" : ""}{fmt(profit)} ({Math.round((profit/parseFloat(form.buyPrice))*100)}%)
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Date entrée</label>
              <input type="date" value={form.buyDate} onChange={set("buyDate")} className={inputCls} /></div>
            <div><label className={labelCls}>Plateforme</label>
              <select value={form.platform} onChange={set("platform")} className={inputCls}>
                <option value="">—</option>{PLATFORMS.map(p => <option key={p}>{p}</option>)}</select></div>
          </div>
          <div><label className={labelCls}>URL image</label>
            <input value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://…" className={inputCls} /></div>
          <div><label className={labelCls}>Notes</label>
            <textarea value={form.notes} onChange={set("notes")} rows={2} className={`${inputCls} resize-none`} /></div>
        </div>
        <div className="flex gap-3 px-5 pb-6">
          <button onClick={onClose} className="flex-1 py-3 text-[13px] font-semibold text-gray-600 bg-[#F0F2F5] rounded-xl hover:bg-[#E5E7EB]">Annuler</button>
          <button onClick={() => mut.mutate()} disabled={mut.isPending}
            className="flex-1 py-3 text-[13px] font-bold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-60 flex items-center justify-center gap-1.5">
            <Check size={14} /> Sauvegarder
          </button>
        </div>
      </div>
    </div>
  );
}
