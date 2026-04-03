import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";
import { fmt, PLATFORMS } from "@/lib/utils";
import { X, CheckCircle2, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function SellModal({ sneaker, onClose }: { sneaker: Sneaker; onClose: () => void }) {
  const [sellPrice, setSellPrice] = useState(sneaker.sellPrice?.toString() || "");
  const [platform, setPlatform] = useState(sneaker.platform || "");
  const { toast } = useToast();

  const sellMut = useMutation({
    mutationFn: () => apiRequest("POST", `/api/sneakers/${sneaker.id}/sell`, {
      sellPrice: sellPrice ? parseFloat(sellPrice) : undefined,
      platform: platform || undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] });
      toast({ title: `✓ ${sneaker.brand} ${sneaker.model} vendu !` });
      onClose();
    },
  });

  const profit = sellPrice ? parseFloat(sellPrice) - sneaker.buyPrice : null;
  const profitPct = profit !== null ? Math.round((profit / sneaker.buyPrice) * 100) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full md:max-w-sm md:rounded-2xl rounded-t-3xl shadow-2xl overflow-hidden">
        {/* Handle */}
        <div className="md:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-200 rounded-full" />
        </div>

        {/* Header */}
        <div className="px-5 pt-4 pb-3 border-b border-[#F0F2F5] flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wide">{sneaker.brand}</div>
            <div className="text-[15px] font-black text-gray-900">{sneaker.model}</div>
            <div className="text-[11px] text-gray-400">{sneaker.colorway} · EU {sneaker.sizeEu}</div>
          </div>
          {sneaker.imageUrl && (
            <img src={sneaker.imageUrl} alt={sneaker.model} className="w-14 h-14 object-contain rounded-xl bg-[#F8F9FB] shrink-0" />
          )}
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 shrink-0"><X size={16} /></button>
        </div>

        <div className="p-5 space-y-4">
          {/* Prix achat rappel */}
          <div className="bg-[#F8F9FB] rounded-xl p-3 flex items-center justify-between">
            <span className="text-[12px] text-gray-500">Prix d'achat</span>
            <span className="text-[14px] font-bold text-gray-900 tabnum">{fmt(sneaker.buyPrice)}</span>
          </div>

          {/* Prix de vente */}
          <div>
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">
              Prix de vente (€)
            </label>
            <input type="number" step="1" value={sellPrice} onChange={e => setSellPrice(e.target.value)}
              placeholder={sneaker.sellPrice ? sneaker.sellPrice.toString() : "Ex: 250"}
              className="w-full px-4 py-3 text-[16px] font-bold border-2 border-[#E2E6ED] rounded-xl focus:outline-none focus:border-green-500 transition-all tabnum"
              autoFocus />
          </div>

          {/* Marge calculée en live */}
          {profit !== null && (
            <div className={`flex items-center justify-between px-4 py-3 rounded-xl text-[13px] font-bold ${
              profit >= 0 ? "bg-green-50 border border-green-200 text-green-700" : "bg-red-50 border border-red-200 text-red-600"
            }`}>
              <div className="flex items-center gap-2">
                <Zap size={14} />
                <span>Profit net</span>
              </div>
              <div className="text-right">
                <span className="text-[16px] font-black">{profit >= 0 ? "+" : ""}{fmt(profit)}</span>
                <span className="ml-1.5 text-[11px] opacity-70">({profitPct}%)</span>
              </div>
            </div>
          )}

          {/* Plateforme optionnelle */}
          <div>
            <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wide mb-1.5 block">
              Plateforme (optionnel)
            </label>
            <select value={platform} onChange={e => setPlatform(e.target.value)}
              className="w-full px-3 py-2.5 text-[13px] border border-[#E2E6ED] rounded-xl focus:outline-none focus:border-[#2563EB] transition-all text-gray-700">
              <option value="">— Sélectionner —</option>
              {PLATFORMS.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>

        {/* CTA */}
        <div className="px-5 pb-6 pt-0">
          <button onClick={() => sellMut.mutate()} disabled={sellMut.isPending}
            className="w-full flex items-center justify-center gap-2.5 py-4 text-[15px] font-black text-white bg-green-500 rounded-2xl hover:bg-green-600 active:scale-98 disabled:opacity-60 transition-all shadow-lg shadow-green-200">
            {sellMut.isPending
              ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <><CheckCircle2 size={20} /> Confirmer la vente</>}
          </button>
          <p className="text-center text-[11px] text-gray-400 mt-2">Date de vente enregistrée automatiquement</p>
        </div>
      </div>
    </div>
  );
}
