import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSneakerSchema, insertDropSchema } from "@shared/schema";

const KICKS_API = "https://api.kicks.dev";
const KICKS_KEY = "KICKS-8C2D-7329-8CA6-84B53942276B";

let EUR_RATE = 0.862;
let lastRateUpdate = 0;
async function getEurRate(): Promise<number> {
  if (Date.now() - lastRateUpdate < 3_600_000) return EUR_RATE;
  try {
    const r = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
    const d = await r.json();
    EUR_RATE = d.rates.EUR;
    lastRateUpdate = Date.now();
  } catch {}
  return EUR_RATE;
}
function convertPrices(product: any, rate: number) {
  const conv = (v: number) => v > 0 ? Math.round(v * rate) : 0;
  return {
    ...product,
    min_price: conv(product.min_price),
    max_price: conv(product.max_price),
    avg_price: product.avg_price > 0 ? Math.round(product.avg_price * rate) : 0,
    currency: "EUR",
  };
}
async function kicksFetch(path: string) {
  const res = await fetch(`${KICKS_API}${path}`, {
    headers: { "Authorization": `Bearer ${KICKS_KEY}`, "Accept": "application/json" },
  });
  if (!res.ok) throw new Error(`KicksDB ${res.status}`);
  return res.json();
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Seed demo
  if (storage.getAllSneakers().length === 0) {
    const demo = [
      { brand:"Jordan", model:"Air Jordan 1 Retro High OG", sku:"DZ5485-612", colorway:"Chicago Lost & Found", sizeEu:42, sizeUs:8.5, condition:"neuf", buyPrice:170, sellPrice:420, status:"vendu", buyDate:"2024-11-12", sellDate:"2024-11-28", platform:"StockX", imageUrl:"https://images.stockx.com/images/Air-Jordan-1-Retro-High-OG-Chicago-Lost-and-Found.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
      { brand:"Nike", model:"Dunk Low", sku:"DD1391-100", colorway:"Panda", sizeEu:43, sizeUs:9.5, condition:"neuf", buyPrice:110, sellPrice:165, status:"vendu", buyDate:"2024-12-01", sellDate:"2024-12-15", platform:"Vinted", imageUrl:"https://images.stockx.com/images/Nike-Dunk-Low-White-Black-2021.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
      { brand:"Adidas", model:"Yeezy Boost 350 V2", sku:"CP9654", colorway:"Zebra", sizeEu:42.5, sizeUs:9, condition:"neuf", buyPrice:220, sellPrice:null, status:"stock", buyDate:"2025-01-10", sellDate:null, platform:null, imageUrl:"https://images.stockx.com/images/Adidas-Yeezy-Boost-350-V2-Zebra.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:"Attente hausse prix" },
      { brand:"Nike", model:"Air Max 90", sku:"CT1685-100", colorway:"Infrared", sizeEu:42, sizeUs:8.5, condition:"neuf", buyPrice:130, sellPrice:190, status:"vendu", buyDate:"2025-01-20", sellDate:"2025-02-05", platform:"eBay", imageUrl:"https://images.stockx.com/images/Nike-Air-Max-90-Infrared-2020.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
      { brand:"New Balance", model:"990v6", sku:"M990GL6", colorway:"Grey", sizeEu:42, sizeUs:8.5, condition:"neuf", buyPrice:185, sellPrice:null, status:"stock", buyDate:"2025-02-14", sellDate:null, platform:null, imageUrl:"https://images.stockx.com/images/New-Balance-990v6-Grey.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:"Réservé acheteur" },
      { brand:"Jordan", model:"Air Jordan 4 Retro", sku:"DH6927-111", colorway:"Military Black", sizeEu:44, sizeUs:10, condition:"neuf", buyPrice:210, sellPrice:null, status:"stock", buyDate:"2025-03-01", sellDate:null, platform:null, imageUrl:"https://images.stockx.com/images/Air-Jordan-4-Retro-Military-Black.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
      { brand:"Adidas", model:"Samba OG", sku:"B75806", colorway:"Cloud White", sizeEu:41, sizeUs:7.5, condition:"neuf", buyPrice:100, sellPrice:155, status:"vendu", buyDate:"2025-03-10", sellDate:"2025-03-22", platform:"Vinted", imageUrl:"https://images.stockx.com/images/Adidas-Samba-OG-White-Black.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
      { brand:"Nike", model:"Air Force 1 Low '07", sku:"CW2288-111", colorway:"Triple White", sizeEu:43, sizeUs:9.5, condition:"neuf", buyPrice:95, sellPrice:null, status:"stock", buyDate:"2025-03-28", sellDate:null, platform:null, imageUrl:"https://images.stockx.com/images/Nike-Air-Force-1-Low-White-07.jpg?fit=fill&bg=FFFFFF&w=700&h=500&fm=webp&auto=compress&q=90", notes:null },
    ];
    for (const s of demo) storage.createSneaker(s as any);

    const demoDrops = [
      { brand:"Jordan", model:"Air Jordan 1 Retro High OG", colorway:"Bred Reimagined", dropDate:"2025-04-10", retailPrice:180, resellEstimate:380, platform:"Nike SNKRS", status:"upcoming", link:"https://nike.com", imageUrl:null, notes:null },
      { brand:"Adidas", model:"Yeezy 700 V3", colorway:"Alvah", dropDate:"2025-04-05", retailPrice:200, resellEstimate:280, platform:"Adidas", status:"upcoming", link:"https://adidas.com", imageUrl:null, notes:null },
      { brand:"New Balance", model:"1906R", colorway:"Protection Pack", dropDate:"2025-04-15", retailPrice:160, resellEstimate:220, platform:"New Balance", status:"upcoming", link:null, imageUrl:null, notes:null },
    ];
    for (const d of demoDrops) storage.createDrop(d as any);
  }

  // ── KicksDB proxy ─────────────────────────────────────────────────
  app.get("/api/kicks/search", async (req, res) => {
    try {
      const { q = "", category = "", limit = "20", page = "1" } = req.query as any;
      let path = `/v3/stockx/products?limit=${limit}&page=${page}`;
      if (q) path += `&query=${encodeURIComponent(q)}`;
      if (category && category !== "all") path += `&category=${encodeURIComponent(category)}`;
      const [data, rate] = await Promise.all([kicksFetch(path), getEurRate()]);
      res.json({ ...data, data: (data.data || []).map((p: any) => convertPrices(p, rate)), eur_rate: rate });
    } catch (e: any) { res.status(500).json({ error: e.message }); }
  });

  // ── Sneakers CRUD ─────────────────────────────────────────────────
  app.get("/api/sneakers", (_req, res) => res.json(storage.getAllSneakers()));

  app.post("/api/sneakers", (req, res) => {
    const result = insertSneakerSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ error: result.error });
    res.status(201).json(storage.createSneaker(result.data));
  });

  app.patch("/api/sneakers/:id", (req, res) => {
    const updated = storage.updateSneaker(parseInt(req.params.id), req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  // Sell endpoint — 1 clic
  app.post("/api/sneakers/:id/sell", (req, res) => {
    const id = parseInt(req.params.id);
    const { sellPrice } = req.body;
    const updated = storage.updateSneaker(id, {
      status: "vendu",
      sellDate: new Date().toISOString().slice(0, 10),
      ...(sellPrice ? { sellPrice: parseFloat(sellPrice) } : {}),
    });
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.delete("/api/sneakers/:id", (req, res) => {
    storage.deleteSneaker(parseInt(req.params.id));
    res.status(204).send();
  });

  // ── Drops CRUD ────────────────────────────────────────────────────
  app.get("/api/drops", (_req, res) => res.json(storage.getAllDrops()));
  app.post("/api/drops", (req, res) => {
    const result = insertDropSchema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ error: result.error });
    res.status(201).json(storage.createDrop(result.data));
  });
  app.patch("/api/drops/:id", (req, res) => {
    const updated = storage.updateDrop(parseInt(req.params.id), req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });
  app.delete("/api/drops/:id", (req, res) => {
    storage.deleteDrop(parseInt(req.params.id));
    res.status(204).send();
  });

  return httpServer;
}
