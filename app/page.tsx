"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Plus, Download, Trash2, CheckCircle2, Upload, X } from "lucide-react";

type AssetRecord = {
  id: string;
  date: string;
  nisa: number;
  auBank: number;
  mizuho: number;
  suica: number;
  auCard: number;
  eposCard: number;
};

type CategoryKey =
  | "netWorth"
  | "nisa"
  | "auBank"
  | "mizuho"
  | "suica"
  | "auCard"
  | "eposCard";

type PeriodKey = "3M" | "1Y" | "3Y" | "ALL";

const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  netWorth: { label: "純資産", color: "#10b981" },
  nisa: { label: "新NISA", color: "#3b82f6" },
  auBank: { label: "auじぶん銀行", color: "#f97316" },
  mizuho: { label: "MIZUHO", color: "#06b6d4" },
  suica: { label: "通勤用Suica", color: "#84cc16" },
  auCard: { label: "auPAYゴールド", color: "#f43f5e" },
  eposCard: { label: "エポスゴールド", color: "#ec4899" },
};

const STORAGE_KEY = "asset_records_v2";

export default function Home() {
  const [records, setRecords] = useState<AssetRecord[]>([]);
  const [cat, setCat] = useState<CategoryKey>("netWorth");
  const [period, setPeriod] = useState<PeriodKey>("ALL");
  const [toast, setToast] = useState<string | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState("");

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [nisa, setNisa] = useState("");
  const [auBank, setAuBank] = useState("");
  const [mizuho, setMizuho] = useState("");
  const [suica, setSuica] = useState("");
  const [auCard, setAuCard] = useState("");
  const [eposCard, setEposCard] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const applyLatest = (list: AssetRecord[]) => {
    if (list.length === 0) return;
    const last = list[list.length - 1];
    setNisa(String(last.nisa));
    setAuBank(String(last.auBank));
    setMizuho(String(last.mizuho));
    setSuica(String(last.suica));
    setAuCard(String(last.auCard));
    setEposCard(String(last.eposCard));
  };

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    const list: AssetRecord[] = saved ? JSON.parse(saved) : [];
    setRecords(list);
    applyLatest(list);
  }, []);

  const saveAll = (next: AssetRecord[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
    setRecords(sorted);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item: AssetRecord = {
      id: crypto.randomUUID(),
      date,
      nisa: Number(nisa) || 0,
      auBank: Number(auBank) || 0,
      mizuho: Number(mizuho) || 0,
      suica: Number(suica) || 0,
      auCard: Number(auCard) || 0,
      eposCard: Number(eposCard) || 0,
    };
    const updated = [...records.filter((r) => r.date !== date), item];
    saveAll(updated);
    notify(`${date} の残高を記録しました`);
  };

  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      notify("データが入力されていません");
      return;
    }

    const map = new Map<string, AssetRecord>();
    records.forEach((r) => map.set(r.date, r));

    let count = 0;
    for (const line of lines) {
      const parts = line.split(/[,\s\t]+/).filter(Boolean);
      if (parts.length < 7) continue;
      const d = parts[0].replace(/\//g, "-");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;

      map.set(d, {
        id: crypto.randomUUID(),
        date: d,
        nisa: Number(parts[1]) || 0,
        auBank: Number(parts[2]) || 0,
        mizuho: Number(parts[3]) || 0,
        suica: Number(parts[4]) || 0,
        auCard: Number(parts[5]) || 0,
        eposCard: Number(parts[6]) || 0,
      });
      count++;
    }

    if (count === 0) {
      notify("形式を確認してください（日付 + 6項目）");
      return;
    }

    const updated = Array.from(map.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    saveAll(updated);
    applyLatest(updated);
    setBulkText("");
    setShowBulkModal(false);
    notify(`${count}件のデータを反映しました`);
  };

  const handleJsonRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          saveAll(parsed);
          applyLatest(parsed);
          setShowBulkModal(false);
          notify(`${parsed.length}件を復元しました`);
        }
      } catch {
        notify("JSONファイルの読み込みに失敗しました");
      }
    };
    reader.readAsText(file);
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
        netWorth:
          r.nisa + r.auBank + r.mizuho + r.suica - r.auCard - r.eposCard,
      }));
  }, [records, period]);

  const latest =
    chartData.length > 0 ? chartData[chartData.length - 1][cat] : 0;
  const prev =
    chartData.length > 1 ? chartData[chartData.length - 2][cat] : latest;
  const diff = latest - prev;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `asset-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
        <h1 className="text-lg font-bold">資産推移グラフ</h1>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-1 text-xs bg-indigo-600 px-3 py-1.5 rounded-full text-white"
          >
            <Upload className="w-3.5 h-3.5" />
            一括登録・復元
          </button>
          <button
            onClick={exportJson}
            className="flex items-center gap-1 text-xs bg-slate-800 px-3 py-1.5 rounded-full text-slate-300"
          >
            <Download className="w-3.5 h-3.5" />
            保存
          </button>
        </div>
      </header>

      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">過去データ一括登録・復元</h2>
              <button
                onClick={() => setShowBulkModal(false)}
                className="text-slate-400 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              並び順：日付, 新NISA, auじぶん銀行, MIZUHO, Suica, auPAYゴールド,
              エポスゴールド
            </p>
            <textarea
              rows={7}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                "2026-01-01, 1500000, 800000, 400000, 3000, 45000, 20000\n2026-02-01, 1580000, 820000, 430000, 4200, 52000, 18000"
              }
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-white font-mono"
            />
            <button
              onClick={handleBulkImport}
              className="w-full bg-emerald-600 text-white text-xs font-medium py-2.5 rounded-xl"
            >
              まとめてグラフに反映する
            </button>
            <div className="pt-2 border-t border-slate-800">
              <label className="block text-center text-xs text-slate-300 bg-slate-800 py-2 rounded-xl cursor-pointer">
                バックアップJSONファイルから復元する
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleJsonRestore}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(CATEGORIES) as CategoryKey[]).map((k) => (
          <button
            key={k}
            onClick={() => setCat(k)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              cat === k
                ? "bg-white text-slate-950"
                : "bg-slate-900 text-slate-400"
            }`}
          >
            {CATEGORIES[k].label}
          </button>
        ))}
      </div>

      <section className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-4">
        <div>
          <p className="text-xs text-slate-400">
            {CATEGORIES[cat].label}（最新）
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold">
              ¥{latest.toLocaleString()}
            </span>
            {chartData.length > 1 && (
              <span
                className={`text-xs font-medium ${
                  diff >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {diff >= 0 ? "+" : ""}
                {diff.toLocaleString()}円
              </span>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto flex justify-center">
          {chartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500">
              下のフォームまたは一括登録からデータを追加してください
            </div>
          ) : (
            <AreaChart width={330} height={220} data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickFormatter={(v) => v.slice(2, 7)}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#94a3b8" }}
                tickFormatter={(v) => `${Math.round(v / 10000)}万`}
                width={42}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
                formatter={(v: any) => [
                  `¥${Number(v).toLocaleString()}`,
                  CATEGORIES[cat].label,
                ]}
              />
              <Area
                type="monotone"
                dataKey={cat}
                stroke={CATEGORIES[cat].color}
                strokeWidth={2}
                fill={CATEGORIES[cat].color}
                fillOpacity={0.2}
                dot={{ r: 3, fill: CATEGORIES[cat].color }}
              />
            </AreaChart>
          )}
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1">
          {(["3M", "1Y", "3Y", "ALL"] as PeriodKey[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`py-1 rounded-lg text-xs font-medium ${
                period === p
                  ? "bg-slate-700 text-white"
                  : "bg-slate-950 text-slate-400"
              }`}
            >
              {p === "ALL" ? "全期間" : p}
            </button>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">残高を記録</h2>
          <span className="text-[11px] text-slate-400">
            ※前回値が自動入力済み
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="col-span-2">
            <label className="text-slate-400 block mb-1">記録日</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">新NISA (円)</label>
            <input
              type="number"
              inputMode="numeric"
              value={nisa}
              onChange={(e) => setNisa(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">
              auじぶん銀行 (円)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={auBank}
              onChange={(e) => setAuBank(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">MIZUHO (円)</label>
            <input
              type="number"
              inputMode="numeric"
              value={mizuho}
              onChange={(e) => setMizuho(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">
              通勤用Suica (円)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={suica}
              onChange={(e) => setSuica(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-rose-400 block mb-1">
              auPAYゴールド (円)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={auCard}
              onChange={(e) => setAuCard(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
          <div>
            <label className="text-rose-400 block mb-1">
              エポスゴールド (円)
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={eposCard}
              onChange={(e) => setEposCard(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 text-white font-medium text-sm py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4" />
          この内容で記録する
        </button>
      </form>

      {records.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-400">記録履歴</h3>
          <div className="space-y-1.5">
            {[...records].reverse().map((r) => {
              const net =
                r.nisa + r.auBank + r.mizuho + r.suica - r.auCard - r.eposCard;
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between bg-slate-900/60 px-3 py-2 rounded-lg text-xs border border-slate-800/80"
                >
                  <div>
                    <span className="font-medium text-slate-200">{r.date}</span>
                    <span className="ml-3 text-emerald-400">
                      純資産 ¥{net.toLocaleString()}
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      saveAll(records.filter((item) => item.id !== r.id))
                    }
                    className="text-slate-500 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
