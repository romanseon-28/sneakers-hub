import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Sneaker } from "@shared/schema";
import { Download, Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CSV_HEADERS = ["brand","model","sku","colorway","sizeEu","sizeUs","condition","buyPrice","sellPrice","status","buyDate","sellDate","platform","notes","imageUrl"];
const CSV_HEADER_FR = ["Marque","Modèle","SKU","Colorway","Taille EU","Taille US","État","Prix achat","Prix vente","Statut","Date achat","Date vente","Plateforme","Notes","Image URL"];

function escCsv(v: any): string {
  if (v == null) return "";
  const s = String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function sneakerToRow(s: Sneaker): string {
  return CSV_HEADERS.map(h => escCsv((s as any)[h])).join(",");
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.trim().split("\n").filter(l => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, "").toLowerCase());
  return lines.slice(1).map(line => {
    const cells: string[] = [];
    let cur = "", inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (ch === "," && !inQ) { cells.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    cells.push(cur.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = (cells[i] || "").replace(/^"|"$/g, ""); });
    return row;
  });
}

// Map CSV column names (FR or EN) to schema keys
const COL_MAP: Record<string, string> = {
  "marque":"brand","modèle":"model","modele":"model","sku":"sku",
  "colorway":"colorway","couleur":"colorway",
  "taille eu":"sizeeu","taille_eu":"sizeeu","size eu":"sizeeu","sizeu":"sizeeu","tailleeu":"sizeeu",
  "taille us":"sizeus","size us":"sizeus",
  "état":"condition","etat":"condition","condition":"condition",
  "prix achat":"buyprice","prixachat":"buyprice","buy price":"buyprice","buyprice":"buyprice","achat":"buyprice",
  "prix vente":"sellprice","prixvente":"sellprice","sell price":"sellprice","sellprice":"sellprice","vente":"sellprice",
  "statut":"status","status":"status",
  "date achat":"buydate","dateachat":"buydate","buy date":"buydate","buydate":"buydate",
  "date vente":"selldate","datesell":"selldate","sell date":"selldate","selldate":"selldate",
  "plateforme":"platform","platform":"platform",
  "notes":"notes","image url":"imageurl","imageurl":"imageurl","image":"imageurl",
  "brand":"brand","model":"model",
};

export default function CsvPage() {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importRows, setImportRows] = useState<any[] | null>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  const { data: sneakers = [] } = useQuery<Sneaker[]>({
    queryKey: ["/api/sneakers"],
    queryFn: () => apiRequest("GET", "/api/sneakers").then(r => r.json()),
  });

  // ── Export ────────────────────────────────────────────────────
  const exportCsv = (filter: "all" | "stock" | "vendu") => {
    const rows = filter === "all" ? sneakers : sneakers.filter(s => s.status === filter);
    const csv = [CSV_HEADER_FR.join(","), ...rows.map(sneakerToRow)].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `sneakers-hub-${filter}-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast({ title: `Export CSV — ${rows.length} ligne${rows.length > 1 ? "s" : ""}` });
  };

  // ── Download template ─────────────────────────────────────────
  const downloadTemplate = () => {
    const example = [
      CSV_HEADER_FR.join(","),
      "Nike,Air Jordan 1 High OG,DZ5485-612,Chicago Lost & Found,42,8.5,neuf,170,350,stock,2025-01-15,,StockX,Bonne paire,",
      "Adidas,Yeezy 350 V2,CP9654,Zebra,43,9.5,neuf,220,280,stock,2025-02-01,,,,"
    ].join("\n");
    const blob = new Blob(["\uFEFF" + example], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "sneakers-hub-modele.csv"; a.click();
  };

  // ── Parse import file ─────────────────────────────────────────
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const rawRows = parseCsv(text);
      const errors: string[] = [];
      const parsed = rawRows.map((row, i) => {
        // Normalize keys
        const normalized: Record<string, string> = {};
        Object.entries(row).forEach(([k, v]) => {
          const mapped = COL_MAP[k.toLowerCase().trim()] || k.toLowerCase().trim();
          normalized[mapped] = v;
        });
        const lineNum = i + 2;
        if (!normalized.brand) errors.push(`Ligne ${lineNum}: Marque manquante`);
        if (!normalized.model) errors.push(`Ligne ${lineNum}: Modèle manquant`);
        if (!normalized.buyprice || isNaN(parseFloat(normalized.buyprice))) errors.push(`Ligne ${lineNum}: Prix d'achat invalide`);
        if (!normalized.sizeeu || isNaN(parseFloat(normalized.sizeeu))) errors.push(`Ligne ${lineNum}: Taille EU invalide`);
        return normalized;
      });
      setImportRows(parsed);
      setImportErrors(errors);
    };
    reader.readAsText(file, "UTF-8");
    e.target.value = "";
  };

  // ── Execute import ────────────────────────────────────────────
  const executeImport = async () => {
    if (!importRows) return;
    const valid = importRows.filter((_, i) => {
      const lineNum = i + 2;
      return !importErrors.some(e => e.startsWith(`Ligne ${lineNum}:`));
    });
    setImporting(true);
    let success = 0, fail = 0;
    for (const row of valid) {
      try {
        await apiRequest("POST", "/api/sneakers", {
          brand: row.brand, model: row.model, sku: row.sku || null,
          colorway: row.colorway || null,
          sizeEu: parseFloat(row.sizeeu || row.sizeeu || "42"),
          sizeUs: row.sizeus ? parseFloat(row.sizeus) : null,
          condition: row.condition || "neuf",
          buyPrice: parseFloat(row.buyprice),
          sellPrice: row.sellprice ? parseFloat(row.sellprice) : null,
          status: row.status || "stock",
          buyDate: row.buydate || new Date().toISOString().slice(0,10),
          sellDate: row.selldate || null,
          platform: row.platform || null,
          imageUrl: row.imageurl || null,
          notes: row.notes || null,
        });
        success++;
      } catch { fail++; }
    }
    queryClient.invalidateQueries({ queryKey: ["/api/sneakers"] });
    setImporting(false);
    setImportRows(null);
    setImportErrors([]);
    toast({ title: `Import terminé : ${success} ajoutée${success > 1 ? "s" : ""}${fail > 0 ? `, ${fail} erreur${fail > 1 ? "s" : ""}` : ""}` });
  };

  const btnCls = "flex items-center gap-2 px-4 py-3 text-[13px] font-bold rounded-xl transition-all";

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Export */}
      <div className="bg-white rounded-2xl border border-[#E2E6ED] p-5 space-y-4">
        <div>
          <h2 className="text-[15px] font-bold text-gray-900 mb-0.5">Export CSV</h2>
          <p className="text-[12px] text-gray-400">Télécharge ton inventaire au format Excel/Google Sheets</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button onClick={() => exportCsv("all")}
            className={`${btnCls} bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] justify-center`}>
            <Download size={15} /> Tout exporter
            <span className="ml-auto text-[11px] opacity-60">{sneakers.length}</span>
          </button>
          <button onClick={() => exportCsv("stock")}
            className={`${btnCls} bg-amber-50 text-amber-700 hover:bg-amber-100 justify-center`}>
            <Download size={15} /> En stock
            <span className="ml-auto text-[11px] opacity-60">{sneakers.filter(s=>s.status==="stock").length}</span>
          </button>
          <button onClick={() => exportCsv("vendu")}
            className={`${btnCls} bg-green-50 text-green-700 hover:bg-green-100 justify-center`}>
            <Download size={15} /> Vendues
            <span className="ml-auto text-[11px] opacity-60">{sneakers.filter(s=>s.status==="vendu").length}</span>
          </button>
        </div>
      </div>

      {/* Import */}
      <div className="bg-white rounded-2xl border border-[#E2E6ED] p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-[15px] font-bold text-gray-900 mb-0.5">Import CSV</h2>
            <p className="text-[12px] text-gray-400">Ajoute plusieurs paires en une seule fois</p>
          </div>
          <button onClick={downloadTemplate}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px] font-semibold text-[#2563EB] bg-[#EFF6FF] rounded-xl hover:bg-[#DBEAFE] transition-all">
            <FileSpreadsheet size={13} /> Modèle CSV
          </button>
        </div>

        {/* Upload zone */}
        {!importRows && (
          <div
            onClick={() => fileRef.current?.click()}
            className="border-2 border-dashed border-[#E2E6ED] hover:border-[#2563EB] rounded-2xl p-8 text-center cursor-pointer transition-all hover:bg-[#F8F9FF] group">
            <input ref={fileRef} type="file" accept=".csv,.txt" onChange={handleFile} className="hidden" />
            <Upload size={32} className="mx-auto mb-3 text-gray-300 group-hover:text-[#2563EB] transition-all" />
            <p className="text-[14px] font-semibold text-gray-700">Glisse ou clique pour importer</p>
            <p className="text-[12px] text-gray-400 mt-1">Fichier CSV — UTF-8 recommandé</p>
          </div>
        )}

        {/* Preview */}
        {importRows && (
          <div className="space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-green-500" />
                <span className="text-[13px] font-bold text-gray-900">{importRows.length} ligne{importRows.length > 1 ? "s" : ""} détectée{importRows.length > 1 ? "s" : ""}</span>
                {importErrors.length > 0 && (
                  <span className="flex items-center gap-1 text-[12px] font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                    <AlertTriangle size={11} /> {importErrors.length} erreur{importErrors.length > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <button onClick={() => { setImportRows(null); setImportErrors([]); }} className="p-1 text-gray-400 hover:text-gray-600">
                <X size={16} />
              </button>
            </div>

            {/* Erreurs */}
            {importErrors.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                {importErrors.map((e, i) => (
                  <p key={i} className="text-[11px] text-amber-700">⚠ {e}</p>
                ))}
              </div>
            )}

            {/* Preview table */}
            <div className="overflow-x-auto rounded-xl border border-[#E2E6ED] max-h-64 overflow-y-auto">
              <table className="w-full text-[11px]">
                <thead className="bg-[#F8F9FB] sticky top-0">
                  <tr>{["Marque","Modèle","SKU","EU","Achat","Statut"].map(h => (
                    <th key={h} className="px-3 py-2 text-left font-bold text-gray-400 uppercase tracking-wide">{h}</th>
                  ))}</tr>
                </thead>
                <tbody className="divide-y divide-[#F5F6F8]">
                  {importRows.map((r, i) => (
                    <tr key={i} className="hover:bg-[#F8F9FB]">
                      <td className="px-3 py-2 font-semibold text-gray-900">{r.brand || "—"}</td>
                      <td className="px-3 py-2 text-gray-700">{r.model || "—"}</td>
                      <td className="px-3 py-2 font-mono text-gray-500">{r.sku || "—"}</td>
                      <td className="px-3 py-2 text-gray-700">{r.sizeeu || "—"}</td>
                      <td className="px-3 py-2 text-gray-700">{r.buyprice ? `${r.buyprice} €` : "—"}</td>
                      <td className="px-3 py-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${r.status === "vendu" ? "badge-vendu" : "badge-stock"}`}>
                          {r.status === "vendu" ? "Vendu" : "Stock"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button onClick={executeImport} disabled={importing || importErrors.length === importRows.length}
              className="w-full flex items-center justify-center gap-2 py-3.5 text-[14px] font-bold text-white bg-[#2563EB] rounded-xl hover:bg-[#1D4ED8] disabled:opacity-50 transition-all">
              {importing
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <><Upload size={15} /> Importer {importRows.length - importErrors.length} paire{importRows.length - importErrors.length > 1 ? "s" : ""}</>}
            </button>
          </div>
        )}
      </div>

      {/* Format guide */}
      <div className="bg-white rounded-2xl border border-[#E2E6ED] p-5">
        <h3 className="text-[13px] font-bold text-gray-900 mb-3">Colonnes attendues</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {[
            { col: "Marque", req: true }, { col: "Modèle", req: true },
            { col: "SKU", req: false }, { col: "Colorway", req: false },
            { col: "Taille EU", req: true }, { col: "Taille US", req: false },
            { col: "État", req: false }, { col: "Prix achat", req: true },
            { col: "Prix vente", req: false }, { col: "Statut", req: false },
            { col: "Date achat", req: false }, { col: "Plateforme", req: false },
          ].map(({ col, req }) => (
            <div key={col} className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${req ? "bg-[#2563EB]" : "bg-gray-300"}`} />
              <span className="text-[11px] text-gray-600">{col}</span>
              {req && <span className="text-[9px] text-[#2563EB] font-bold">REQ</span>}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-gray-400 mt-3">
          Statut : <code className="bg-[#F0F2F5] px-1 rounded">stock</code> ou <code className="bg-[#F0F2F5] px-1 rounded">vendu</code> ·
          État : <code className="bg-[#F0F2F5] px-1 rounded">neuf</code>, <code className="bg-[#F0F2F5] px-1 rounded">vnds</code>, <code className="bg-[#F0F2F5] px-1 rounded">tres_bon</code>, <code className="bg-[#F0F2F5] px-1 rounded">bon</code>
        </p>
      </div>
    </div>
  );
}
