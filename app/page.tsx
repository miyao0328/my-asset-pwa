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

const CATEGORIES: Record<CategoryKey, { label: string; color: string }> = {
  netWorth: { label: "純資産", color: "#10b981" },
  nisa: { label: "新NISA", color: "#3b82f6" },
  auBank: { label: "auじぶん銀行", color: "#06b6d4" },
  mizuho: { label: "MIZUHO", color: "#0ea5e9" },
  suica: { label: "通勤用Suica", color: "#84cc16" },
  auCard: { label: "auPAYゴールド", color: "#f43f5e" },
  eposCard: { label: "エポスゴールド", color: "#fb7185" },
};

export default function Home() {
  const [records, setRecords] = useState<AssetRecord[]>([]);
  const [cat, setCat] = useState<CategoryKey>("netWorth");
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [historyYearFilter, setHistoryYearFilter] = useState<string>("ALL");
  const [toast, setToast] = useState<string | null>(null);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [manualText, setManualText] = useState("");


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

  const fillForm = (r: AssetRecord) => {
    setDate(r.date);
    setNisa(String(r.nisa));
    setAuBank(String(r.auBank));
    setMizuho(String(r.mizuho));
    setSuica(String(r.suica));
    setAuCard(String(r.auCard));
    setEposCard(String(r.eposCard));
  };

  useEffect(() => {
    const saved = localStorage.getItem("asset_records_v2");
    const list: AssetRecord[] = saved ? JSON.parse(saved) : [];
    setRecords(list);
    if (list.length > 0) {
      const last = list[list.length - 1];
      setNisa(String(last.nisa));
      setAuBank(String(last.auBank));
      setMizuho(String(last.mizuho));
      setSuica(String(last.suica));
      setAuCard(String(last.auCard));
      setEposCard(String(last.eposCard));
    }
  }, []);

  const saveAll = (next: AssetRecord[]) => {
    const sorted = [...next].sort((a, b) => a.date.localeCompare(b.date));
    setRecords(sorted);
    localStorage.setItem("asset_records_v2", JSON.stringify(sorted));
  };

    const parseAndFill = (rawText: string) => {
    const normalized = rawText.replace(/\r?\n/g, " ").replace(/\s+/g, " ");
    const getVal = (pattern: string) => {
    const m = normalized.match(
     new RegExp(`(?:${pattern})[^0-9]{0,25}([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,})`)
   );
   return m && m[1] ? m[1].replace(/,/g, "") : "";
 };

    const vNisa = getVal("投資信託\\s*新NISA口座|新NISA口座|新NISA");
    const vAuBank = getVal("auじぶん銀行|普通預金");
    const vMizuho = getVal("MIZUHO|みずほ|普通(?!預金)");
    const vSuica = getVal("通勤用\\s*Suica|通勤用|スイカ|Suica");
    const vAuCard = getVal("au\\s*PAY\\s*ゴールド|ゴールド\\s*Mastercard|負債[^0-9]{0,25}[0-9,]+\\s*クレジットカード");

    const vEpos = getVal("エポスゴールドカード|エポスゴールド");

    let count = 0;
    if (vNisa) { setNisa(vNisa); count++; }
    if (vAuBank) { setAuBank(vAuBank); count++; }
    if (vMizuho) { setMizuho(vMizuho); count++; }
    if (vSuica) { setSuica(vSuica); count++; }
    if (vAuCard) { setAuCard(vAuCard); count++; }
    if (vEpos) { setEposCard(vEpos); count++; }

    setDate(new Date().toISOString().slice(0, 10));
    if (count > 0) {
      notify(`${count}項目の数字を自動入力しました`);
      setShowPasteBox(false);
      setManualText("");
    } else {
      notify("金額が見つかりませんでした。手動枠を確認してください");
      setShowPasteBox(true);
    }
  };


  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) {
        notify("クリップボードが空です。手動で貼り付けてください");
        setShowPasteBox(true);
        return;
      }
      parseAndFill(text);
    } catch {
      notify("自動読取が拒否されました。下の枠に貼り付けてください");
      setShowPasteBox(true);
    }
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
    saveAll([...records.filter((r) => r.date !== date), item]);
    notify(`${date} を保存しました`);
  };

  const handleBulkImport = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^20\d{2}-\d{2}-\d{2}/.test(l));

    if (lines.length === 0) {
      notify("有効な日付行が見つかりませんでした");
      return;
    }

    const map = new Map<string, AssetRecord>();
    records.forEach((r) => map.set(r.date, r));

    lines.forEach((line) => {
      const cols = line.split(/[,\s\t]+/).map((c) => c.replace(/[¥￥,]/g, ""));
      const d = cols[0];
      if (!d) return;
      map.set(d, {
        id: crypto.randomUUID(),
        date: d,
        nisa: Number(cols[1]) || 0,
        auBank: Number(cols[2]) || 0,
        mizuho: Number(cols[3]) || 0,
        suica: Number(cols[4]) || 0,
        auCard: Number(cols[5]) || 0,
        eposCard: Number(cols[6]) || 0,
      });
    });

    saveAll(Array.from(map.values()));
    setBulkText("");
    setShowBulk(false);
    notify(`${lines.length}件のデータを一括反映しました`);
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(records, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `asset-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          saveAll(parsed);
          setShowBulk(false);
          notify(`${parsed.length}件のバックアップを復元しました`);
        }
      } catch {
        notify("ファイルの読み込みに失敗しました");
      }
    };
    reader.readAsText(file);
  };

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(records.map((r) => r.date.slice(0, 4))));
    return years.sort();
  }, [records]);

  const chartData = useMemo(() => {
    return records
      .filter((r) => yearFilter === "ALL" || r.date.startsWith(yearFilter))
      .map((r) => ({
        ...r,
        netWorth: r.nisa + r.auBank + r.mizuho + r.suica - r.auCard - r.eposCard,
      }));
  }, [records, yearFilter]);

  const latest = chartData.length > 0 ? chartData[chartData.length - 1][cat] : 0;
  const baseVal =
    yearFilter === "ALL"
      ? chartData.length > 1
        ? chartData[chartData.length - 2][cat]
        : latest
      : chartData.length > 0
      ? chartData[0][cat]
      : latest;
  const diff = latest - baseVal;

  return React.createElement(
    "main",
    { className: "mx-auto max-w-md min-h-screen bg-slate-950 text-slate-100 p-4 pb-20 space-y-4" },
    toast &&
      React.createElement(
        "div",
        { className: "fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs px-4 py-2 rounded-full shadow-lg whitespace-nowrap" },
        toast
      ),
    React.createElement(
      "header",
      { className: "flex items-center justify-between pt-2" },
      React.createElement("h1", { className: "text-lg font-bold" }, "資産推移グラフ"),
      React.createElement(
        "div",
        { className: "flex gap-1.5" },
        React.createElement(
          "button",
          {
            onClick: () => setShowBulk(!showBulk),
            className: "text-xs bg-blue-600 px-2.5 py-1.5 rounded-full text-white",
          },
          "一括登録・復元"
        ),
        React.createElement(
          "button",
          {
            onClick: exportJson,
            className: "text-xs bg-slate-800 px-2.5 py-1.5 rounded-full text-slate-300",
          },
          "保存"
        )
      )
    ),
    showBulk &&
      React.createElement(
        "section",
        { className: "bg-slate-900 rounded-2xl p-4 border border-blue-800/60 space-y-3 text-xs" },
        React.createElement("h2", { className: "font-semibold text-blue-300" }, "過去データ一括登録 / バックアップ復元"),
        React.createElement("p", { className: "text-slate-400 text-[11px]" }, "形式: 日付, 新NISA, auじぶん, MIZUHO, Suica, auPAY, エポス"),
        React.createElement("textarea", {
          rows: 4,
          value: bulkText,
          onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setBulkText(e.target.value),
          placeholder: "2026-01-01, 1500000, 800000, 400000, 3000, 45000, 20000",
          className: "w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-white font-mono text-[11px]",
        }),
        React.createElement(
          "button",
          {
            onClick: handleBulkImport,
            className: "w-full bg-emerald-600 text-white py-2 rounded-lg font-medium",
          },
          "まとめてグラフに反映する"
        ),
        React.createElement(
          "div",
          { className: "pt-2 border-t border-slate-800" },
          React.createElement("label", { className: "block text-slate-400 mb-1" }, "JSONファイルから復元:"),
          React.createElement("input", {
            type: "file",
            accept: ".json",
            onChange: handleJsonUpload,
            className: "text-[11px] text-slate-300",
          })
        )
      ),
    React.createElement(
      "div",
      { className: "flex gap-1.5 overflow-x-auto pb-1" },
      (Object.keys(CATEGORIES) as CategoryKey[]).map((k) =>
        React.createElement(
          "button",
          {
            key: k,
            onClick: () => setCat(k),
            className: `px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${
              cat === k ? "bg-white text-slate-950" : "bg-slate-900 text-slate-400"
            }`,
          },
          CATEGORIES[k].label
        )
      )
    ),
    React.createElement(
      "section",
      { className: "bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3" },
      React.createElement(
        "div",
        null,
        React.createElement(
          "p",
          { className: "text-xs text-slate-400" },
          `${CATEGORIES[cat].label}（${yearFilter === "ALL" ? "最新" : yearFilter + "年末"}）`
        ),
        React.createElement(
          "div",
          { className: "flex items-baseline gap-2 mt-1" },
          React.createElement("span", { className: "text-2xl font-bold" }, `¥${latest.toLocaleString()}`),
          chartData.length > 1 &&
            React.createElement(
              "span",
              { className: `text-xs font-medium ${diff >= 0 ? "text-emerald-400" : "text-rose-400"}` },
              `${yearFilter === "ALL" ? "前回比 " : "年初比 "}${diff >= 0 ? "+" : ""}${diff.toLocaleString()}円`
            )
        )
      ),
      React.createElement(
        "div",
        { className: "w-full overflow-x-auto flex justify-center" },
        chartData.length === 0
          ? React.createElement(
              "div",
              { className: "h-48 flex items-center justify-center text-xs text-slate-500" },
              "下のフォームまたは一括登録からデータを追加してください"
            )
          : React.createElement(
              AreaChart,
              { width: 325, height: 210, data: chartData },
              React.createElement(CartesianGrid, { strokeDasharray: "3 3", stroke: "#1e293b" }),
              React.createElement(XAxis, {
                dataKey: "date",
                tick: { fontSize: 10, fill: "#94a3b8" },
                tickFormatter: (v: string) => v.slice(2, 7),
              }),
              React.createElement(YAxis, {
                tick: { fontSize: 10, fill: "#94a3b8" },
                tickFormatter: (v: number) => `${Math.round(v / 10000)}万`,
                width: 42,
              }),
              React.createElement(Tooltip, {
                contentStyle: { backgroundColor: "#0f172a", borderColor: "#334155", fontSize: "12px" },
                formatter: (v: any) => [`¥${Number(v).toLocaleString()}`, CATEGORIES[cat].label],
              }),
              React.createElement(Area, {
                type: "monotone",
                dataKey: cat,
                stroke: CATEGORIES[cat].color,
                strokeWidth: 2,
                fill: CATEGORIES[cat].color,
                fillOpacity: 0.2,
                dot: { r: 3, fill: CATEGORIES[cat].color },
              })
            )
      ),
      React.createElement(
        "div",
        { className: "flex gap-1.5 overflow-x-auto pt-1" },
        React.createElement(
          "button",
          {
            onClick: () => setYearFilter("ALL"),
            className: `px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
              yearFilter === "ALL" ? "bg-slate-700 text-white" : "bg-slate-950 text-slate-400"
            }`,
          },
          "全期間"
        ),
        availableYears.map((y) =>
          React.createElement(
            "button",
            {
              key: y,
              onClick: () => setYearFilter(y),
              className: `px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap ${
                yearFilter === y ? "bg-slate-700 text-white" : "bg-slate-950 text-slate-400"
              }`,
            },
            `${y}年`
          )
        )
      )
    ),
    React.createElement(
      "form",
      { onSubmit: handleSubmit, className: "bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3" },
      React.createElement(
        "div",
        { className: "space-y-2" },
        React.createElement(
          "div",
          { className: "flex items-center justify-between gap-2" },
          React.createElement("h2", { className: "text-sm font-semibold" }, "残高を記録"),
          React.createElement(
            "div",
            { className: "flex gap-1.5" },
            React.createElement(
              "button",
              {
                type: "button",
                onClick: handlePasteFromClipboard,
                className: "text-xs bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white px-3 py-1.5 rounded-lg font-bold shadow",
              },
              "コピーした文字から自動入力"
            ),
            React.createElement(
              "button",
              {
                type: "button",
                onClick: () => setShowPasteBox(!showPasteBox),
                className: "text-xs bg-slate-800 text-slate-300 px-2.5 py-1.5 rounded-lg",
              },
              "手動"
            )
          )
        ),
        showPasteBox &&
          React.createElement(
            "div",
            { className: "p-2.5 bg-slate-950 border border-blue-800/70 rounded-lg space-y-2" },
            React.createElement("textarea", {
              rows: 3,
              value: manualText,
              onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setManualText(e.target.value),
              placeholder: "ここにMoneytreeの文字を貼り付け...",
              className: "w-full bg-slate-900 border border-slate-800 rounded p-2 text-white text-xs",
            }),
            React.createElement(
              "button",
              {
                type: "button",
                onClick: () => parseAndFill(manualText),
                className: "w-full bg-blue-600 text-white py-1.5 rounded font-bold text-xs",
              },
              "貼り付けた文字を反映する"
            )
          )
      ),


      React.createElement(
        "div",
        { className: "grid grid-cols-2 gap-2 text-xs" },
        React.createElement(
          "div",
          { className: "col-span-2" },
          React.createElement("label", { className: "text-slate-400 block mb-1" }, "記録日"),
          React.createElement("input", {
            type: "date",
            value: date,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-blue-400 block mb-1" }, "新NISA (円)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: nisa,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNisa(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-cyan-400 block mb-1" }, "auじぶん銀行 (円)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: auBank,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuBank(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-sky-400 block mb-1" }, "MIZUHO (円)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: mizuho,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setMizuho(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-lime-400 block mb-1" }, "通勤用Suica (円)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: suica,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setSuica(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-rose-400 block mb-1" }, "auPAYゴールド (負債)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: auCard,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAuCard(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        ),
        React.createElement(
          "div",
          null,
          React.createElement("label", { className: "text-rose-400 block mb-1" }, "エポスゴールド (負債)"),
          React.createElement("input", {
            type: "number",
            inputMode: "numeric",
            value: eposCard,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEposCard(e.target.value),
            className: "w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white",
            required: true,
          })
        )
      ),
      React.createElement(
        "button",
        { type: "submit", className: "w-full bg-emerald-600 text-white font-medium text-sm py-2.5 rounded-xl" },
        "この内容で保存（上書き）する"
      )
    ),
    records.length > 0 &&
      React.createElement(
        "section",
        { className: "space-y-2" },
         React.createElement(
          "div",
          { className: "flex items-center justify-between" },
          React.createElement("h3", { className: "text-xs font-semibold text-slate-400" }, "記録履歴（編集で修正可能）"),
          React.createElement(
            "div",
            { className: "flex gap-1 overflow-x-auto" },
            React.createElement(
              "button",
              {
                type: "button",
                onClick: () => setHistoryYearFilter("ALL"),
                className: `px-2 py-0.5 rounded text-[11px] whitespace-nowrap ${
                  historyYearFilter === "ALL" ? "bg-slate-700 text-white" : "bg-slate-900 text-slate-400"
                }`,
              },
              "全期間"
            ),
            availableYears.map((y) =>
              React.createElement(
                "button",
                {
                  key: y,
                  type: "button",
                  onClick: () => setHistoryYearFilter(y),
                  className: `px-2 py-0.5 rounded text-[11px] whitespace-nowrap ${
                    historyYearFilter === y ? "bg-slate-700 text-white" : "bg-slate-900 text-slate-400"
                  }`,
                },
                `${y}年`
              )
            )
          )
        ),
        React.createElement(
          "div",
          { className: "space-y-1.5" },
          [...records]
            .filter((r) => historyYearFilter === "ALL" || r.date.startsWith(historyYearFilter))
            .reverse()
            .map((r) =>

            React.createElement(
              "div",
              {
                key: r.id,
                className: "flex items-center justify-between bg-slate-900/60 px-3 py-2 rounded-lg text-xs border border-slate-800/80",
              },
              React.createElement(
                "div",
                null,
                React.createElement("span", { className: "font-medium text-slate-200" }, r.date),
                React.createElement(
                  "span",
                  { className: "ml-3 text-emerald-400" },
                  `純資産 ¥${(r.nisa + r.auBank + r.mizuho + r.suica - r.auCard - r.eposCard).toLocaleString()}`
                )
              ),
              React.createElement(
                "div",
                { className: "flex gap-1" },
                React.createElement(
                  "button",
                  {
                    onClick: () => fillForm(r),
                    className: "text-sky-400 px-2 py-1",
                  },
                  "編集"
                ),
                React.createElement(
                  "button",
                  {
                    onClick: () => {
                      if (window.confirm(`${r.date} の記録を削除してもよろしいですか？`)) {
                        saveAll(records.filter((item) => item.id !== r.id));
                        notify(`${r.date} を削除しました`);
                      }
                    },
                    className: "text-rose-400/80 hover:text-rose-400 px-2 py-1",
                  },
                  "削除"
                )
              )
            )
          )
        )
      )
  );
}
