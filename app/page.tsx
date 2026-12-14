"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Plus, Download, Trash2, CheckCircle2 } from "lucide-react";

type AssetRecord = {
  id: string;
  date: string;
  bank: number;
  nisa: number;
  suica: number;
  creditCard: number;
};

type CategoryKey = "netWorth" | "nisa" | "bank" | "suica" | "creditCard";
type PeriodKey = "3M" | "1Y" | "3Y" | "ALL";

const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  netWorth: { label: "邏碑ｳ・肇", color: "#10b981" },
  nisa: { label: "NISA蜿｣蠎ｧ", color: "#3b82f6" },
  bank: { label: "譎ｮ騾夐宣≡", color: "#06b6d4" },
  suica: { label: "Suica", color: "#84cc16" },
  creditCard: { label: "繧ｯ繝ｬ繧ｫ雋蛯ｵ", color: "#f43f5e" },
};

export default function Home() {
  const [records, setRecords] = useState<AssetRecord[]>([]);
  const [cat, setCat] = useState<CategoryKey>("netWorth");
  const [period, setPeriod] = useState<PeriodKey>("ALL");
  const [toast, setToast] = useState<string | null>(null);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bank, setBank] = useState("");
  const [nisa, setNisa] = useState("");
  const [suica, setSuica] = useState("");
  const [card, setCard] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const saved = localStorage.getItem("asset_records_v1");
    const list: AssetRecord[] = saved ? JSON.parse(saved) : [];
    setRecords(list);
    if (list.length > 0) {
      const last = list[list.length - 1];
      setBank(String(last.bank));
      setNisa(String(last.nisa));
      setSuica(String(last.suica));
      setCard(String(last.creditCard));
    }
  }, []);

  const saveAll = (next: AssetRecord[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
    setRecords(sorted);
    localStorage.setItem("asset_records_v1", JSON.stringify(sorted));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item: AssetRecord = {
      id: crypto.randomUUID(),
      date,
      bank: Number(bank) || 0,
      nisa: Number(nisa) || 0,
      suica: Number(suica) || 0,
      creditCard: Number(card) || 0,
    };
    saveAll([...records.filter((r) => r.date !== date), item]);
    notify(`${date} 繧定ｨ倬鹸縺励∪縺励◆`);
  };

  const chartData = useMemo(() => {
    const now = new Date();
    const cutoff = new Date();
    if (period === "3M") cutoff.setMonth(now.getMonth() - 3);
    if (period === "1Y") cutoff.setFullYear(now.getFullYear() - 1);
    if (period === "3Y") cutoff.setFullYear(now.getFullYear() - 3);

    return records
      .filter((r) => period === "ALL" || new Date(r.date) >= cutoff)
      .map((r) => ({
        ...r,
        netWorth: r.bank + r.nisa + r.suica - r.creditCard,
      }));
  }, [records, period]);

  const latest = chartData.length > 0 ? chartData[chartData.length - 1][cat] : 0;
  const prev = chartData.length > 1 ? chartData[chartData.length - 2][cat] : latest;
  const diff = latest - prev;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `asset-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  return (
    <main className="mx-auto max-w-md min-h-screen bg-slate-950 text-slate-100 p-4 pb-20 space-y-5">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 bg-emerald-600 text-white text-xs px-4 py-2 rounded-full shadow-lg">
          <CheckCircle2 className="w-4 h-4" />
          {toast}
        </div>
      )}

      <header className="flex items-center justify-between pt-2">
        <h1 className="text-lg font-bold">雉・肇謗ｨ遘ｻ繧ｰ繝ｩ繝・/h1>
        <button onClick={exportJson} className="flex items-center gap-1 text-xs bg-slate-800 px-3 py-1.5 rounded-full text-slate-300">
          <Download className="w-3.5 h-3.5" />
          繝舌ャ繧ｯ繧｢繝・・
        </button>
      </header>

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(CATEGORIES) as CategoryKey[]).map((k) => (
          <button
            key={k}
            onClick={() => setCat(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              cat === k ? "bg-white text-slate-950" : "bg-slate-900 text-slate-400"
            }`}
          >
            {CATEGORIES[k].label}
          </button>
        ))}
      </div>

      <section className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-4">
        <div>
          <p className="text-xs text-slate-400">{CATEGORIES[cat].label}・域怙譁ｰ・・/p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold">ﾂ･{latest.toLocaleString()}</span>
            {chartData.length > 1 && (
              <span className={`text-xs font-medium ${diff >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {diff >= 0 ? "+" : ""}{diff.toLocaleString()}蜀・              </span>
            )}
          </div>
        </div>

        <div className="h-56 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              荳九・繝輔か繝ｼ繝縺九ｉ譛蛻昴・谿矩ｫ倥ｒ險倬鹸縺励※縺上□縺輔＞
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(v) => v.slice(2, 7)} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(v) => `${Math.round(v / 10000)}荳㌔} width={42} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", fontSize: "12px" }}
                  formatter={(v: any) => [`ﾂ･${v.toLocaleString()}`, CATEGORIES[cat].label]}
                />
                <Area type="monotone" dataKey={cat} stroke={CATEGORIES[cat].color} strokeWidth={2} fill={CATEGORIES[cat].color} fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {(["3M", "1Y", "3Y", "ALL"] as PeriodKey[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`py-1 rounded-lg text-xs font-medium ${
                period === p ? "bg-slate-700 text-white" : "bg-slate-950 text-slate-400"
              }`}
            >
              {p === "ALL" ? "蜈ｨ譛滄俣" : p}
            </button>
          ))}
        </div>
      </section>

      <form onSubmit={handleSubmit} className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">谿矩ｫ倥ｒ險倬鹸</h2>
          <span className="text-[11px] text-slate-400">窶ｻ蜑榊屓蛟､縺瑚・蜍募・蜉帶ｸ医∩</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="col-span-2">
            <label className="text-slate-400 block mb-1">險倬鹸譌･</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" required />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">譎ｮ騾夐宣≡ (蜀・</label>
            <input type="number" inputMode="numeric" value={bank} onChange={(e) => setBank(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" required />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">NISA蜿｣蠎ｧ (蜀・</label>
            <input type="number" inputMode="numeric" value={nisa} onChange={(e) => setNisa(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" required />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Suica (蜀・</label>
            <input type="number" inputMode="numeric" value={suica} onChange={(e) => setSuica(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" required />
          </div>
          <div>
            <label className="text-rose-400 block mb-1">繧ｯ繝ｬ繧ｫ雋蛯ｵ (蜀・</label>
            <input type="number" inputMode="numeric" value={card} onChange={(e) => setCard(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white" required />
          </div>
        </div>

        <button type="submit" className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 text-white font-medium text-sm py-2.5 rounded-xl">
          <Plus className="w-4 h-4" />
          縺薙・蜀・ｮｹ縺ｧ險倬鹸縺吶ｋ
        </button>
      </form>

      {records.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-400">險倬鹸螻･豁ｴ</h3>
          <div className="space-y-1.5">
            {[...records].reverse().map((r) => (
              <div key={r.id} className="flex items-center justify-between bg-slate-900/60 px-3 py-2 rounded-lg text-xs border border-slate-800/80">
                <div>
                  <span className="font-medium text-slate-200">{r.date}</span>
                  <span className="ml-3 text-emerald-400">
                    邏碑ｳ・肇 ﾂ･{(r.bank + r.nisa + r.suica - r.creditCard).toLocaleString()}
                  </span>
                </div>
                <button onClick={() => saveAll(records.filter((item) => item.id !== r.id))} className="text-slate-500 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
