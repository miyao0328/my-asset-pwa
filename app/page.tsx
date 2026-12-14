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
  netWorth: { label: "純資産", color: "#10b981" },
  nisa: { label: "NISA口座", color: "#3b82f6" },
  bank: { label: "普通預金", color: "#06b6d4" },
  suica: { label: "Suica", color: "#84cc16" },
  creditCard: { label: "クレカ負債", color: "#f43f5e" },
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
    notify(`${date} を記録しました`);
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

  const e = React.createElement;
  return e("main", { className: "mx-auto max-w-md min-h-screen bg-slate-950 text-slate-100 p-4 pb-20 space-y-5" },
    toast && e("div", { className: "fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs px-4 py-2 rounded-full shadow-lg" }, toast),
    e("header", { className: "flex items-center justify-between pt-2" },
      e("h1", { className: "text-lg font-bold" }, "資産推移グラフ"),
      e("button", { onClick: exportJson, className: "text-xs bg-slate-800 px-3 py-1.5 rounded-full text-slate-300" }, "バックアップ")
    ),
    e("div", { className: "flex gap-1.5 overflow-x-auto pb-1" },
      (Object.keys(CATEGORIES) as CategoryKey[]).map((k) =>
        e("button", {
          key: k,
          onClick: () => setCat(k),
          className: `px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${cat === k ? "bg-white text-slate-950" : "bg-slate-900 text-slate-400"}`
        }, CATEGORIES[k].label)
      )
    ),
    e("section", { className: "bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-4" },
      e("div", null,
        e("p", { className: "text-xs text-slate-400" }, `${CATEGORIES[cat].label}（最新）`),
        e("div", { className: "flex items-baseline gap-2 mt-1" },
          e("span", { className: "text-2xl font-bold" }, `¥${latest.toLocaleString()}`),
          chartData.length > 1 && e("span", { className: `text-xs font-medium ${diff >= 0 ? "text-emerald-400" : "text-rose-400"}` }, `${diff >= 0 ? "+" : ""}${diff.toLocaleString()}円`)
        )
      ),
      e("div", { className: "w-full", style: { height: "220px" } },
        chartData.length === 0
          ? e("div", { className: "h-full flex items-center justify-center text-xs text-slate-500" }, "下のフォームから最初の残高を記録してください")
          : e(ResponsiveContainer, { width: "100%", height: 220 },
              e(AreaChart, { data: chartData, margin: { top: 10, right: 10, left: 0, bottom: 0 } },
                e(CartesianGrid, { strokeDasharray: "3 3", stroke: "#1e293b" }),
                e(XAxis, { dataKey: "date", tick: { fontSize: 10, fill: "#94a3b8" }, tickFormatter: (v: string) => v.slice(2, 7) }),
                e(YAxis, { tick: { fontSize: 10, fill: "#94a3b8" }, tickFormatter: (v: number) => `${Math.round(v / 10000)}万`, width: 42 }),
                e(Tooltip, { contentStyle: { backgroundColor: "#0f172a", borderColor: "#334155", fontSize: "12px" }, formatter: (v: any) => [`¥${Number(v).toLocaleString()}`, CATEGORIES[cat].label] }),
                e(Area, { type: "monotone", dataKey: cat, stroke: CATEGORIES[cat].color, strokeWidth: 2, fill: CATEGORIES[cat].color, fillOpacity: 0.2, dot: { r: 4, fill: CATEGORIES[cat].color } })
              )
            )
      ),
      e("div", { className: "grid grid-cols-4 gap-2 pt-1" },
        (["3M", "1Y", "3Y", "ALL"] as PeriodKey[]).map((p) =>
          e("button", { key: p, onClick: () => setPeriod(p), className: `py-1 rounded-lg text-xs font-medium ${period === p ? "bg-slate-700 text-white" : "bg-slate-950 text-slate-400"}` }, p === "ALL" ? "全期間" : p)
        )
      )
    ),
    e("form", { onSubmit: handleSubmit, className: "bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3" },
      e("div", { className: "flex items-center justify-between" },
        e("h2", { className: "text-sm font-semibold" }, "残高を記録"),
        e("span", { className: "text-[11px] text-slate-400" }, "※前回値が自動入力済み")
      ),
      e("div", { className: "grid grid-cols-2 gap-2.5 text-xs" },
        e("div", { className: "col-span-2" },
          e("label", { className: "text-slate-400 block mb-1" }, "記録日"),
          e("input", { type: "date", value: date, onChange: (ev: any) => setDate(ev.target.value), className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white", required: true })
        ),
        e("div", null,
          e("label", { className: "text-slate-400 block mb-1" }, "普通預金 (円)"),
          e("input", { type: "number", inputMode: "numeric", value: bank, onChange: (ev: any) => setBank(ev.target.value), className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white", required: true })
        ),
        e("div", null,
          e("label", { className: "text-slate-400 block mb-1" }, "NISA口座 (円)"),
          e("input", { type: "number", inputMode: "numeric", value: nisa, onChange: (ev: any) => setNisa(ev.target.value), className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white", required: true })
        ),
        e("div", null,
          e("label", { className: "text-slate-400 block mb-1" }, "Suica (円)"),
          e("input", { type: "number", inputMode: "numeric", value: suica, onChange: (ev: any) => setSuica(ev.target.value), className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white", required: true })
        ),
        e("div", null,
          e("label", { className: "text-rose-400 block mb-1" }, "クレカ負債 (円)"),
          e("input", { type: "number", inputMode: "numeric", value: card, onChange: (ev: any) => setCard(ev.target.value), className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white", required: true })
        )
      ),
      e("button", { type: "submit", className: "w-full bg-emerald-600 text-white font-medium text-sm py-2.5 rounded-xl" }, "＋ この内容で記録する")
    ),
    records.length > 0 && e("section", { className: "space-y-2" },
      e("h3", { className: "text-xs font-semibold text-slate-400" }, "記録履歴"),
      e("div", { className: "space-y-1.5" },
        [...records].reverse().map((r) =>
          e("div", { key: r.id, className: "flex items-center justify-between bg-slate-900/60 px-3 py-2 rounded-lg text-xs border border-slate-800/80" },
            e("div", null,
              e("span", { className: "font-medium text-slate-200" }, r.date),
              e("span", { className: "ml-3 text-emerald-400" }, `純資産 ¥${(r.bank + r.nisa + r.suica - r.creditCard).toLocaleString()}`)
            ),
            e("button", { onClick: () => saveAll(records.filter((item) => item.id !== r.id)), className: "text-slate-500 hover:text-rose-400 px-2 py-1" }, "削除")
          )
        )
      )
    )
  );
}
