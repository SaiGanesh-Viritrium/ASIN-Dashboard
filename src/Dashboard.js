import { useState, useMemo, useCallback, useEffect } from "react";

// --- Utilities ---
function getWeekKey(dateStr) {
  const d = new Date(dateStr);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d - jan1) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
}

function getMonthKey(dateStr) {
  const s = typeof dateStr === "string" ? dateStr : new Date(dateStr).toISOString();
  return s.substring(0, 7);
}

function getDateKey(dateStr) {
  const s = typeof dateStr === "string" ? dateStr : new Date(dateStr).toISOString();
  return s.substring(0, 10);
}

function formatCurrency(v) {
  return "$" + Number(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatNumber(v) {
  return Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function formatPct(v) {
  return (v >= 0 ? "+" : "") + v.toFixed(1) + "%";
}

// --- Icons ---
const ArrowUp = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 11V3M3 6l4-3.5L11 6"/></svg>
);
const ArrowDown = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M7 3v8M3 8l4 3.5L11 8"/></svg>
);
const Minus = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M3 7h8"/></svg>
);
const ChevronDown = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4.5l3 3 3-3"/></svg>
);

// --- Sparkline ---
function Sparkline({ data, color, width = 100, height = 28 }) {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - 2 - ((v - min) / range) * (height - 4);
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <defs>
        <linearGradient id={`sg-${color.replace("#","")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2"/>
          <stop offset="100%" stopColor={color} stopOpacity="0"/>
        </linearGradient>
      </defs>
      <polygon
        points={`0,${height} ${points} ${width},${height}`}
        fill={`url(#sg-${color.replace("#","")})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// --- Dropdown Slicer ---
function Slicer({ label, value, onChange, options }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: "#5F6D83", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</label>
      <div style={{ position: "relative" }}>
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          style={{
            appearance: "none",
            background: "#141929",
            border: "1px solid #1E2536",
            borderRadius: 8,
            padding: "7px 32px 7px 12px",
            color: "#C5D0E0",
            fontSize: 12.5,
            fontFamily: "'JetBrains Mono', monospace",
            cursor: "pointer",
            outline: "none",
            minWidth: 140,
          }}
        >
          {options.map(o => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <div style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#5F6D83" }}>
          <ChevronDown />
        </div>
      </div>
    </div>
  );
}

// --- Main Dashboard ---
export default function AsinDashboard() {
  const [RAW_DATA, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch('/api/asin-data')
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(data => { setRawData(data); setLoading(false); })
      .catch(err => { setError(err.message); setLoading(false); });
  }, []);

  const [timePeriod, setTimePeriod] = useState("weekly");
  const [channel, setChannel] = useState("total");
  const [metric, setMetric] = useState("sessions");
  const [sortCol, setSortCol] = useState("changePct");
  const [sortDir, setSortDir] = useState("desc");
  const [searchTerm, setSearchTerm] = useState("");
  const [changeFilter, setChangeFilter] = useState("all");
  const [selectedAsin, setSelectedAsin] = useState(null);

  const [selectedDate, setSelectedDate] = useState("all");
  const [selectedWeek, setSelectedWeek] = useState("all");
  const [selectedMonth, setSelectedMonth] = useState("all");

  const sessionField = useMemo(() => {
    if (channel === "browser") return "browserSessions";
    if (channel === "mobile") return "mobileAppSessions";
    return "sessions";
  }, [channel]);

  const metricField = useMemo(() => {
    if (metric === "sessions") return sessionField;
    if (metric === "units") return "unitsOrdered";
    return "orderedProductSales";
  }, [metric, sessionField]);

  // Available dates/weeks/months
  const dateOptions = useMemo(() => {
    const set = new Set();
    RAW_DATA.forEach(row => {
      const d = typeof row.reportDate === "string" ? row.reportDate.substring(0, 10) : new Date(row.reportDate).toISOString().substring(0, 10);
      set.add(d);
    });
    return [{ value: "all", label: "All Dates" }, ...[...set].sort().reverse().map(d => ({ value: d, label: d }))];
  }, [RAW_DATA]);

  const weekOptions = useMemo(() => {
    const set = new Set();
    RAW_DATA.forEach(row => {
      const d = typeof row.reportDate === "string" ? row.reportDate : new Date(row.reportDate).toISOString().split("T")[0];
      set.add(getWeekKey(d));
    });
    return [{ value: "all", label: "All Weeks" }, ...[...set].sort().reverse().map(w => ({ value: w, label: w }))];
  }, [RAW_DATA]);

  const monthOptions = useMemo(() => {
    const set = new Set();
    RAW_DATA.forEach(row => {
      const d = typeof row.reportDate === "string" ? row.reportDate : new Date(row.reportDate).toISOString();
      set.add(d.substring(0, 7));
    });
    return [{ value: "all", label: "All Months" }, ...[...set].sort().reverse().map(m => ({ value: m, label: m }))];
  }, [RAW_DATA]);

  // Filter raw data by date slicers
  const filteredData = useMemo(() => {
    return RAW_DATA.filter(row => {
      const dateStr = typeof row.reportDate === "string" ? row.reportDate : new Date(row.reportDate).toISOString().split("T")[0];
      if (selectedDate !== "all" && getDateKey(dateStr) !== selectedDate) return false;
      if (selectedWeek !== "all" && getWeekKey(dateStr) !== selectedWeek) return false;
      if (selectedMonth !== "all" && getMonthKey(dateStr) !== selectedMonth) return false;
      return true;
    });
  }, [RAW_DATA, selectedDate, selectedWeek, selectedMonth]);

  // Aggregate by period
  const aggregated = useMemo(() => {
    const bucketFn = timePeriod === "weekly" ? getWeekKey : getMonthKey;
    const map = {};
    filteredData.forEach(row => {
      const dateStr = typeof row.reportDate === "string" ? row.reportDate : new Date(row.reportDate).toISOString().split("T")[0];
      const period = bucketFn(dateStr);
      const key = `${row.childAsin}||${period}`;
      if (!map[key]) {
        map[key] = { childAsin: row.childAsin, parentAsin: row.parentAsin, itemID: row.itemID || "", period, sessions: 0, browserSessions: 0, mobileAppSessions: 0, unitsOrdered: 0, orderedProductSales: 0, pageViews: 0, buyBoxSum: 0, count: 0 };
      }
      const m = map[key];
      m.sessions += Number(row.sessions) || 0;
      m.browserSessions += Number(row.browserSessions) || 0;
      m.mobileAppSessions += Number(row.mobileAppSessions) || 0;
      m.unitsOrdered += Number(row.unitsOrdered) || 0;
      m.orderedProductSales += Number(row.orderedProductSales) || 0;
      m.pageViews += Number(row.pageViews) || 0;
      m.buyBoxSum += Number(row.buyBoxPercentage) || 0;
      m.count++;
      if (row.itemID) m.itemID = row.itemID;
    });
    return Object.values(map);
  }, [filteredData, timePeriod]);

  const allPeriods = useMemo(() => {
    const set = new Set(aggregated.map(d => d.period));
    return [...set].sort();
  }, [aggregated]);

  const allAsins = useMemo(() => {
    const set = new Set(aggregated.map(d => d.childAsin));
    return [...set].sort();
  }, [aggregated]);

  const asinSummary = useMemo(() => {
    if (allPeriods.length < 2) return [];
    const latestPeriod = allPeriods[allPeriods.length - 1];
    const prevPeriod = allPeriods[allPeriods.length - 2];

    const byAsin = {};
    aggregated.forEach(d => {
      if (!byAsin[d.childAsin]) byAsin[d.childAsin] = {};
      byAsin[d.childAsin][d.period] = d;
    });

    return allAsins.map(asin => {
      const curr = byAsin[asin]?.[latestPeriod];
      const prev = byAsin[asin]?.[prevPeriod];
      if (!curr && !prev) return null;

      const currVal = curr ? curr[metricField] : 0;
      const prevVal = prev ? prev[metricField] : 0;
      const change = currVal - prevVal;
      const changePct = prevVal !== 0 ? (change / prevVal) * 100 : (currVal > 0 ? 100 : 0);

      const sparkPeriods = allPeriods.slice(-8);
      const sparkData = sparkPeriods.map(p => byAsin[asin]?.[p]?.[metricField] || 0);

      const currSessions = curr ? curr[sessionField] : 0;
      const currUnits = curr ? curr.unitsOrdered : 0;
      const currSales = curr ? curr.orderedProductSales : 0;
      const currBuyBox = curr ? (curr.buyBoxSum / curr.count) : 0;
      const currConv = currSessions > 0 ? (currUnits / currSessions) * 100 : 0;

      return {
        childAsin: asin,
        parentAsin: byAsin[asin]?.[latestPeriod]?.parentAsin || byAsin[asin]?.[prevPeriod]?.parentAsin,
        itemID: byAsin[asin]?.[latestPeriod]?.itemID || byAsin[asin]?.[prevPeriod]?.itemID || "",
        name: asin,
        currVal, prevVal, change, changePct,
        sparkData,
        currSessions, currUnits, currSales, currBuyBox, currConv,
        latestPeriod, prevPeriod
      };
    }).filter(Boolean);
  }, [aggregated, allPeriods, allAsins, metricField, sessionField]);

  const displayData = useMemo(() => {
    let data = [...asinSummary];
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      data = data.filter(d => d.childAsin.toLowerCase().includes(s) || d.name.toLowerCase().includes(s) || (d.itemID || "").toLowerCase().includes(s));
    }
    if (changeFilter === "up") data = data.filter(d => d.changePct > 2);
    if (changeFilter === "down") data = data.filter(d => d.changePct < -2);

    data.sort((a, b) => {
      let av = a[sortCol], bv = b[sortCol];
      if (typeof av === "string") { av = av.toLowerCase(); bv = (bv || "").toLowerCase(); }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return data;
  }, [asinSummary, searchTerm, changeFilter, sortCol, sortDir]);

  const handleSort = useCallback((col) => {
    setSortCol(prev => {
      if (prev === col) { setSortDir(d => d === "asc" ? "desc" : "asc"); return col; }
      setSortDir("desc");
      return col;
    });
  }, []);

  const summary = useMemo(() => {
    const up = asinSummary.filter(d => d.changePct > 2).length;
    const down = asinSummary.filter(d => d.changePct < -2).length;
    const flat = asinSummary.length - up - down;
    const totalCurrSales = asinSummary.reduce((s, d) => s + d.currSales, 0);
    const totalCurrUnits = asinSummary.reduce((s, d) => s + d.currUnits, 0);
    const totalCurrSessions = asinSummary.reduce((s, d) => s + d.currSessions, 0);
    return { up, down, flat, totalCurrSales, totalCurrUnits, totalCurrSessions };
  }, [asinSummary]);

  const latestLabel = allPeriods.length > 0 ? allPeriods[allPeriods.length - 1] : "";
  const prevLabel = allPeriods.length > 1 ? allPeriods[allPeriods.length - 2] : "";
  const metricLabel = metric === "sessions" ? (channel === "browser" ? "Browser Sessions" : channel === "mobile" ? "Mobile Sessions" : "Total Sessions") : metric === "units" ? "Units Ordered" : "Product Sales ($)";

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span style={{ opacity: 0.25, marginLeft: 4 }}><ChevronDown /></span>;
    return <span style={{ marginLeft: 4, transform: sortDir === "asc" ? "rotate(180deg)" : "none", display: "inline-block" }}><ChevronDown /></span>;
  };

  const dateFilterLabel = useMemo(() => {
    const parts = [];
    if (selectedMonth !== "all") parts.push(selectedMonth);
    if (selectedWeek !== "all") parts.push(selectedWeek);
    if (selectedDate !== "all") parts.push(selectedDate);
    return parts.length > 0 ? parts.join(" · ") : "All Time";
  }, [selectedDate, selectedWeek, selectedMonth]);

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0B0F1A", color: "#5F6D83", fontFamily: "'DM Sans', system-ui" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ width: 40, height: 40, border: "3px solid #1E2536", borderTop: "3px solid #1C6EF2", borderRadius: "50%", animation: "spin 1s linear infinite", margin: "0 auto 16px" }} />
          <div style={{ fontSize: 14 }}>Connecting to SQL Server...</div>
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0B0F1A", color: "#F87171", fontFamily: "'DM Sans', system-ui" }}>
        <div style={{ textAlign: "center", maxWidth: 420, padding: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Connection Failed</div>
          <div style={{ fontSize: 13, color: "#8896AB", marginBottom: 20 }}>{error}</div>
          <div style={{ fontSize: 12, color: "#5F6D83", textAlign: "left", background: "#111627", padding: 16, borderRadius: 8, border: "1px solid #1E2536" }}>
            <div style={{ marginBottom: 8, fontWeight: 600 }}>Check:</div>
            <div>1. Is the API running? (node server/index.js)</div>
            <div>2. Is your VPN connected?</div>
            <div>3. Check .env credentials</div>
          </div>
          <button onClick={() => window.location.reload()} style={{ marginTop: 16, padding: "10px 24px", background: "#1C6EF2", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontWeight: 600 }}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif", background: "#0B0F1A", color: "#E2E8F0", minHeight: "100vh", padding: "0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: #141929; }
        ::-webkit-scrollbar-thumb { background: #2D3548; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #3D4A63; }
        .pill-group { display: flex; gap: 2px; background: #141929; border-radius: 10px; padding: 3px; border: 1px solid #1E2536; }
        .pill { padding: 7px 16px; border-radius: 8px; cursor: pointer; font-size: 12.5px; font-weight: 500; color: #8896AB; transition: all 0.2s; border: none; background: transparent; font-family: inherit; letter-spacing: 0.01em; }
        .pill:hover { color: #C5D0E0; background: #1A2035; }
        .pill.active { background: #1C6EF2; color: #fff; box-shadow: 0 2px 8px rgba(28,110,242,0.3); }
        .stat-card { background: #111627; border: 1px solid #1E2536; border-radius: 14px; padding: 20px 22px; }
        .stat-card .label { font-size: 11.5px; color: #5F6D83; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600; margin-bottom: 6px; }
        .stat-card .value { font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }
        .table-wrap { background: #111627; border: 1px solid #1E2536; border-radius: 14px; overflow: hidden; }
        .search-input { background: #0D1120; border: 1px solid #1E2536; border-radius: 8px; padding: 9px 14px 9px 36px; color: #E2E8F0; font-size: 13px; font-family: inherit; width: 260px; outline: none; transition: border-color 0.2s; }
        .search-input:focus { border-color: #1C6EF2; }
        .search-input::placeholder { color: #3D4A63; }
        select { transition: border-color 0.2s; }
        select:focus { border-color: #1C6EF2 !important; outline: none; }
        select option { background: #141929; color: #C5D0E0; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; padding: 13px 16px; font-size: 11px; font-weight: 600; color: #5F6D83; text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid #1E2536; cursor: pointer; user-select: none; white-space: nowrap; transition: color 0.15s; }
        th:hover { color: #8896AB; }
        td { padding: 14px 16px; border-bottom: 1px solid #141929; font-size: 13px; vertical-align: middle; }
        tr { transition: background 0.15s; }
        tr:hover { background: #151B2E; }
        tr.selected-row { background: #13223F; }
        .asin-tag { font-family: 'JetBrains Mono', monospace; font-size: 12px; background: #1A2035; padding: 3px 8px; border-radius: 5px; color: #7B8BA6; letter-spacing: 0.02em; }
        .change-badge { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 20px; font-size: 12.5px; font-weight: 600; font-family: 'JetBrains Mono', monospace; }
        .change-badge.up { background: rgba(16,185,129,0.12); color: #34D399; }
        .change-badge.down { background: rgba(239,68,68,0.12); color: #F87171; }
        .change-badge.flat { background: rgba(148,163,184,0.1); color: #64748B; }
        .filter-chip { padding: 6px 14px; border-radius: 20px; cursor: pointer; font-size: 12px; font-weight: 600; border: 1px solid #1E2536; background: transparent; color: #5F6D83; transition: all 0.2s; font-family: inherit; }
        .filter-chip:hover { border-color: #2D3548; color: #8896AB; }
        .filter-chip.active-all { border-color: #3D4A63; color: #C5D0E0; background: #1A2035; }
        .filter-chip.active-up { border-color: rgba(16,185,129,0.4); color: #34D399; background: rgba(16,185,129,0.08); }
        .filter-chip.active-down { border-color: rgba(239,68,68,0.4); color: #F87171; background: rgba(239,68,68,0.08); }
        .detail-panel { background: #111627; border: 1px solid #1E2536; border-radius: 14px; padding: 24px; margin-top: 16px; animation: slideUp 0.25s ease-out; }
        @keyframes slideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .metric-mini { display: flex; flex-direction: column; gap: 2px; }
        .metric-mini .mini-label { font-size: 10.5px; color: #5F6D83; text-transform: uppercase; letter-spacing: 0.07em; font-weight: 600; }
        .metric-mini .mini-value { font-size: 18px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
        .reset-btn { padding: 7px 12px; border-radius: 8px; cursor: pointer; font-size: 11px; font-weight: 600; border: 1px solid #1E2536; background: transparent; color: #5F6D83; transition: all 0.2s; font-family: inherit; }
        .reset-btn:hover { border-color: #F87171; color: #F87171; background: rgba(239,68,68,0.06); }
      `}</style>

      {/* Header */}
      <div style={{ padding: "28px 32px 0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: "#1C6EF2", textTransform: "uppercase", letterSpacing: "0.12em", marginBottom: 6 }}>Renovator's Supply</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "#F1F5F9" }}>ASIN Performance Tracker</h1>
          <p style={{ fontSize: 13, color: "#5F6D83", marginTop: 4 }}>
            Comparing <span style={{ color: "#8896AB", fontWeight: 600 }}>{latestLabel}</span> vs <span style={{ color: "#8896AB", fontWeight: 600 }}>{prevLabel}</span>
            <span style={{ marginLeft: 12, fontSize: 11, color: "#3D4A63" }}>{allAsins.length} ASINs · {dateFilterLabel}</span>
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end" }}>
          {/* Row 1: Metric toggles */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <div className="pill-group">
              {[["weekly","Weekly"],["monthly","Monthly"]].map(([v,l]) => (
                <button key={v} className={`pill ${timePeriod === v ? "active" : ""}`} onClick={() => setTimePeriod(v)}>{l}</button>
              ))}
            </div>
            <div className="pill-group">
              {[["total","All Traffic"],["browser","Browser"],["mobile","Mobile"]].map(([v,l]) => (
                <button key={v} className={`pill ${channel === v ? "active" : ""}`} onClick={() => setChannel(v)}>{l}</button>
              ))}
            </div>
            <div className="pill-group">
              {[["sessions","Sessions"],["units","Units"],["sales","Sales"]].map(([v,l]) => (
                <button key={v} className={`pill ${metric === v ? "active" : ""}`} onClick={() => setMetric(v)}>{l}</button>
              ))}
            </div>
          </div>

          {/* Row 2: Date slicers */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
            <Slicer label="Month" value={selectedMonth} onChange={setSelectedMonth} options={monthOptions} />
            <Slicer label="Week" value={selectedWeek} onChange={setSelectedWeek} options={weekOptions} />
            <Slicer label="Date" value={selectedDate} onChange={setSelectedDate} options={dateOptions} />
            {(selectedDate !== "all" || selectedWeek !== "all" || selectedMonth !== "all") && (
              <button className="reset-btn" onClick={() => { setSelectedDate("all"); setSelectedWeek("all"); setSelectedMonth("all"); }}>✕ Reset</button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ padding: "20px 32px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
        <div className="stat-card"><div className="label">Trending Up</div><div className="value" style={{ color: "#34D399" }}>{summary.up}</div></div>
        <div className="stat-card"><div className="label">Trending Down</div><div className="value" style={{ color: "#F87171" }}>{summary.down}</div></div>
        <div className="stat-card"><div className="label">Stable</div><div className="value" style={{ color: "#64748B" }}>{summary.flat}</div></div>
        <div className="stat-card"><div className="label">Period Sales</div><div className="value" style={{ color: "#F1F5F9" }}>{formatCurrency(summary.totalCurrSales)}</div></div>
        <div className="stat-card"><div className="label">Period Units</div><div className="value" style={{ color: "#F1F5F9" }}>{formatNumber(summary.totalCurrUnits)}</div></div>
        <div className="stat-card"><div className="label">Period Sessions</div><div className="value" style={{ color: "#F1F5F9" }}>{formatNumber(summary.totalCurrSessions)}</div></div>
      </div>

      {/* Table */}
      <div style={{ padding: "0 32px 32px" }}>
        <div className="table-wrap">
          <div style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #1E2536", flexWrap: "wrap", gap: 12 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ position: "relative" }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#3D4A63" strokeWidth="1.6" strokeLinecap="round" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>
                  <circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/>
                </svg>
                <input className="search-input" placeholder="Search ASIN or Item ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className={`filter-chip ${changeFilter === "all" ? "active-all" : ""}`} onClick={() => setChangeFilter("all")}>All ({asinSummary.length})</button>
                <button className={`filter-chip ${changeFilter === "up" ? "active-up" : ""}`} onClick={() => setChangeFilter("up")}>▲ Up ({summary.up})</button>
                <button className={`filter-chip ${changeFilter === "down" ? "active-down" : ""}`} onClick={() => setChangeFilter("down")}>▼ Down ({summary.down})</button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: "#3D4A63" }}>
              Tracking: <span style={{ color: "#8896AB", fontWeight: 600 }}>{metricLabel}</span> · {displayData.length} ASINs
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th onClick={() => handleSort("childAsin")}>ASIN <SortIcon col="childAsin" /></th>
                  <th onClick={() => handleSort("itemID")}>Item ID <SortIcon col="itemID" /></th>
                  <th onClick={() => handleSort("parentAsin")}>Parent <SortIcon col="parentAsin" /></th>
                  <th style={{ width: 110 }}>Trend</th>
                  <th onClick={() => handleSort("prevVal")} style={{ textAlign: "right" }}>{prevLabel} <SortIcon col="prevVal" /></th>
                  <th onClick={() => handleSort("currVal")} style={{ textAlign: "right" }}>{latestLabel} <SortIcon col="currVal" /></th>
                  <th onClick={() => handleSort("change")} style={{ textAlign: "right" }}>Change <SortIcon col="change" /></th>
                  <th onClick={() => handleSort("changePct")} style={{ textAlign: "right" }}>% Change <SortIcon col="changePct" /></th>
                </tr>
              </thead>
              <tbody>
                {displayData.map(d => {
                  const dir = d.changePct > 2 ? "up" : d.changePct < -2 ? "down" : "flat";
                  const color = dir === "up" ? "#34D399" : dir === "down" ? "#F87171" : "#64748B";
                  const isSelected = selectedAsin === d.childAsin;
                  return [
                    <tr key={d.childAsin} className={isSelected ? "selected-row" : ""} onClick={() => setSelectedAsin(isSelected ? null : d.childAsin)} style={{ cursor: "pointer" }}>
                      <td><span className="asin-tag">{d.childAsin}</span></td>
                      <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#8896AB" }}>{d.itemID || "—"}</td>
                      <td><span className="asin-tag" style={{ fontSize: 11 }}>{d.parentAsin}</span></td>
                      <td><Sparkline data={d.sparkData} color={color} /></td>
                      <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: "#8896AB" }}>
                        {metric === "sales" ? formatCurrency(d.prevVal) : formatNumber(d.prevVal)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, fontWeight: 600, color: "#E2E8F0" }}>
                        {metric === "sales" ? formatCurrency(d.currVal) : formatNumber(d.currVal)}
                      </td>
                      <td style={{ textAlign: "right", fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color }}>
                        {metric === "sales" ? (d.change >= 0 ? "+" : "") + formatCurrency(d.change) : (d.change >= 0 ? "+" : "") + formatNumber(d.change)}
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <span className={`change-badge ${dir}`}>
                          {dir === "up" ? <ArrowUp /> : dir === "down" ? <ArrowDown /> : <Minus />}
                          {formatPct(d.changePct)}
                        </span>
                      </td>
                    </tr>,
                    isSelected && (
                      <tr key={d.childAsin + "-detail"}>
                        <td colSpan={8} style={{ padding: 0, borderBottom: "1px solid #1E2536" }}>
                          <div className="detail-panel" style={{ margin: "0 12px 12px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                              <div>
                                <div style={{ fontSize: 16, fontWeight: 700, color: "#F1F5F9" }}>{d.childAsin}</div>
                                <div style={{ fontSize: 12, color: "#5F6D83", marginTop: 2 }}>
                                  Parent: <span className="asin-tag" style={{ fontSize: 11 }}>{d.parentAsin}</span>
                                  {d.itemID && <span style={{ marginLeft: 12 }}>Item: <span className="asin-tag" style={{ fontSize: 11 }}>{d.itemID}</span></span>}
                                </div>
                              </div>
                              <div style={{ fontSize: 11, color: "#3D4A63", cursor: "pointer" }} onClick={(e) => { e.stopPropagation(); setSelectedAsin(null); }}>✕ Close</div>
                            </div>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 16 }}>
                              <div className="metric-mini"><div className="mini-label">{channel === "browser" ? "Browser" : channel === "mobile" ? "Mobile" : "Total"} Sessions</div><div className="mini-value" style={{ color: "#60A5FA" }}>{formatNumber(d.currSessions)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Units Ordered</div><div className="mini-value" style={{ color: "#A78BFA" }}>{formatNumber(d.currUnits)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Sales</div><div className="mini-value" style={{ color: "#34D399" }}>{formatCurrency(d.currSales)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Buy Box %</div><div className="mini-value" style={{ color: "#FBBF24" }}>{d.currBuyBox.toFixed(1)}%</div></div>
                              <div className="metric-mini"><div className="mini-label">Conversion</div><div className="mini-value" style={{ color: "#F472B6" }}>{d.currConv.toFixed(2)}%</div></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )
                  ];
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}