import './Dashboard.css';
import { useCallback } from 'react';
import useDashboardData from '../../hooks/useDashboardData';
import Sparkline from '../../components/common/Sparkline';
import Slicer from '../../components/common/Slicer';
import PillGroup from '../../components/common/PillGroup';
import { ArrowUp, ArrowDown, Minus, ChevronDown } from '../../components/icons';
import { formatCurrency, formatNumber, formatPct } from '../../utils/formatters';

// ---- Sub-components ----

function SortIcon({ sortCol, col, sortDir }) {
  if (sortCol !== col) return <span style={{ opacity: 0.25, marginLeft: 4 }}><ChevronDown /></span>;
  return (
    <span style={{ marginLeft: 4, transform: sortDir === 'asc' ? 'rotate(180deg)' : 'none', display: 'inline-block' }}>
      <ChevronDown />
    </span>
  );
}

function LoadingScreen() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0B0F1A', color: '#5F6D83', fontFamily: "'DM Sans', system-ui" }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 40, height: 40, border: '3px solid #1E2536', borderTop: '3px solid #1C6EF2', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
        <div style={{ fontSize: 14 }}>Loading data...</div>
      </div>
    </div>
  );
}

function ErrorScreen({ error, onRetry }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0B0F1A', color: '#F87171', fontFamily: "'DM Sans', system-ui" }}>
      <div style={{ textAlign: 'center', maxWidth: 420, padding: 32 }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
        <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Connection Failed</div>
        <div style={{ fontSize: 13, color: '#8896AB', marginBottom: 20 }}>{error}</div>
        <div style={{ fontSize: 12, color: '#5F6D83', textAlign: 'left', background: '#111627', padding: 16, borderRadius: 8, border: '1px solid #1E2536' }}>
          <div style={{ marginBottom: 8, fontWeight: 600 }}>Check:</div>
          <div>1. Is the API running? (node server/index.js)</div>
          <div>2. Is your VPN connected?</div>
          <div>3. Check .env credentials</div>
        </div>
        <button onClick={onRetry} style={{ marginTop: 16, padding: '10px 24px', background: '#1C6EF2', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit', fontWeight: 600 }}>
          Retry
        </button>
      </div>
    </div>
  );
}

// ---- Main Dashboard Component ----

export default function Dashboard({ token, onLogout }) {
  const {
    loading, error,
    timePeriod, setTimePeriod,
    channel, setChannel,
    metric, setMetric,
    sortCol, sortDir, handleSort,
    searchTerm, setSearchTerm,
    changeFilter, setChangeFilter,
    selectedAsin, setSelectedAsin,
    selectedDate, setSelectedDate,
    selectedWeek, setSelectedWeek,
    selectedMonth, setSelectedMonth,
    resetDateFilters,
    displayData, asinSummary, summary, allAsins,
    allPeriods,
    dateOptions, weekOptions, monthOptions,
  } = useDashboardData(token, onLogout);

  const latestLabel = allPeriods.length > 0 ? allPeriods[allPeriods.length - 1] : '';
  const prevLabel = allPeriods.length > 1 ? allPeriods[allPeriods.length - 2] : '';
  const metricLabel =
    metric === 'sessions'
      ? channel === 'browser' ? 'Browser Sessions' : channel === 'mobile' ? 'Mobile Sessions' : 'Total Sessions'
      : metric === 'units' ? 'Units Ordered' : 'Product Sales ($)';

  const dateFilterLabel = (() => {
    const parts = [];
    if (selectedMonth !== 'all') parts.push(selectedMonth);
    if (selectedWeek !== 'all') parts.push(selectedWeek);
    if (selectedDate !== 'all') parts.push(selectedDate);
    return parts.length > 0 ? parts.join(' · ') : 'All Time';
  })();

  const hasDateFilter = selectedDate !== 'all' || selectedWeek !== 'all' || selectedMonth !== 'all';

  const onSort = useCallback((col) => handleSort(col), [handleSort]);

  if (loading) return <LoadingScreen />;
  if (error) return <ErrorScreen error={error} onRetry={() => window.location.reload()} />;

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif", background: '#0B0F1A', color: '#E2E8F0', minHeight: '100vh', padding: '0' }}>

      {/* Header */}
      <div style={{ padding: '28px 32px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#1C6EF2', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 6 }}>Renovator's Supply</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: '#F1F5F9' }}>ASIN Performance Tracker</h1>
          <p style={{ fontSize: 13, color: '#5F6D83', marginTop: 4 }}>
            Comparing <span style={{ color: '#8896AB', fontWeight: 600 }}>{latestLabel}</span> vs <span style={{ color: '#8896AB', fontWeight: 600 }}>{prevLabel}</span>
            <span style={{ marginLeft: 12, fontSize: 11, color: '#3D4A63' }}>{allAsins.length} ASINs · {dateFilterLabel}</span>
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
          <button
            onClick={onLogout}
            style={{ padding: '7px 14px', border: '1px solid #1E2536', borderRadius: 8, background: 'transparent', color: '#5F6D83', fontSize: 12, fontFamily: 'inherit', cursor: 'pointer', transition: 'all 0.2s', fontWeight: 500, letterSpacing: '0.01em' }}
            onMouseEnter={e => { e.target.style.borderColor = '#F87171'; e.target.style.color = '#F87171'; }}
            onMouseLeave={e => { e.target.style.borderColor = '#1E2536'; e.target.style.color = '#5F6D83'; }}
          >
            Sign Out
          </button>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <PillGroup activeValue={timePeriod} onChange={setTimePeriod} options={[['weekly', 'Weekly'], ['monthly', 'Monthly']]} />
            <PillGroup activeValue={channel} onChange={setChannel} options={[['total', 'All Traffic'], ['browser', 'Browser'], ['mobile', 'Mobile']]} />
            <PillGroup activeValue={metric} onChange={setMetric} options={[['sessions', 'Sessions'], ['units', 'Units'], ['sales', 'Sales']]} />
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <Slicer label="Month" value={selectedMonth} onChange={setSelectedMonth} options={monthOptions} />
            <Slicer label="Week" value={selectedWeek} onChange={setSelectedWeek} options={weekOptions} />
            <Slicer label="Date" value={selectedDate} onChange={setSelectedDate} options={dateOptions} />
            {hasDateFilter && (
              <button className="reset-btn" onClick={resetDateFilters}>✕ Reset</button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ padding: '20px 32px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="stat-card"><div className="label">Trending Up</div><div className="value" style={{ color: '#34D399' }}>{summary.up}</div></div>
        <div className="stat-card"><div className="label">Trending Down</div><div className="value" style={{ color: '#F87171' }}>{summary.down}</div></div>
        <div className="stat-card"><div className="label">Stable</div><div className="value" style={{ color: '#64748B' }}>{summary.flat}</div></div>
        <div className="stat-card"><div className="label">Period Sales</div><div className="value" style={{ color: '#F1F5F9' }}>{formatCurrency(summary.totalCurrSales)}</div></div>
        <div className="stat-card"><div className="label">Period Units</div><div className="value" style={{ color: '#F1F5F9' }}>{formatNumber(summary.totalCurrUnits)}</div></div>
        <div className="stat-card"><div className="label">Period Sessions</div><div className="value" style={{ color: '#F1F5F9' }}>{formatNumber(summary.totalCurrSessions)}</div></div>
      </div>

      {/* Table */}
      <div style={{ padding: '0 32px 32px' }}>
        <div className="table-wrap">
          <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1E2536', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#3D4A63" strokeWidth="1.6" strokeLinecap="round" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
                  <circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/>
                </svg>
                <input className="search-input" placeholder="Search ASIN or Item ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className={`filter-chip ${changeFilter === 'all' ? 'active-all' : ''}`} onClick={() => setChangeFilter('all')}>All ({asinSummary.length})</button>
                <button className={`filter-chip ${changeFilter === 'up' ? 'active-up' : ''}`} onClick={() => setChangeFilter('up')}>▲ Up ({summary.up})</button>
                <button className={`filter-chip ${changeFilter === 'down' ? 'active-down' : ''}`} onClick={() => setChangeFilter('down')}>▼ Down ({summary.down})</button>
              </div>
            </div>
            <div style={{ fontSize: 12, color: '#3D4A63' }}>
              Tracking: <span style={{ color: '#8896AB', fontWeight: 600 }}>{metricLabel}</span> · {displayData.length} ASINs
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th onClick={() => onSort('childAsin')}>ASIN <SortIcon sortCol={sortCol} col="childAsin" sortDir={sortDir} /></th>
                  <th onClick={() => onSort('itemID')}>Item ID <SortIcon sortCol={sortCol} col="itemID" sortDir={sortDir} /></th>
                  <th onClick={() => onSort('parentAsin')}>Parent <SortIcon sortCol={sortCol} col="parentAsin" sortDir={sortDir} /></th>
                  <th style={{ width: 110 }}>Trend</th>
                  <th onClick={() => onSort('prevVal')} style={{ textAlign: 'right' }}>{prevLabel} <SortIcon sortCol={sortCol} col="prevVal" sortDir={sortDir} /></th>
                  <th onClick={() => onSort('currVal')} style={{ textAlign: 'right' }}>{latestLabel} <SortIcon sortCol={sortCol} col="currVal" sortDir={sortDir} /></th>
                  <th onClick={() => onSort('change')} style={{ textAlign: 'right' }}>Change <SortIcon sortCol={sortCol} col="change" sortDir={sortDir} /></th>
                  <th onClick={() => onSort('changePct')} style={{ textAlign: 'right' }}>% Change <SortIcon sortCol={sortCol} col="changePct" sortDir={sortDir} /></th>
                </tr>
              </thead>
              <tbody>
                {displayData.map(d => {
                  const dir = d.changePct > 2 ? 'up' : d.changePct < -2 ? 'down' : 'flat';
                  const color = dir === 'up' ? '#34D399' : dir === 'down' ? '#F87171' : '#64748B';
                  const isSelected = selectedAsin === d.childAsin;
                  return [
                    <tr key={d.childAsin} className={isSelected ? 'selected-row' : ''} onClick={() => setSelectedAsin(isSelected ? null : d.childAsin)} style={{ cursor: 'pointer' }}>
                      <td><span className="asin-tag">{d.childAsin}</span></td>
                      <td style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: '#8896AB' }}>{d.itemID || '—'}</td>
                      <td><span className="asin-tag" style={{ fontSize: 11 }}>{d.parentAsin}</span></td>
                      <td><Sparkline data={d.sparkData} color={color} /></td>
                      <td style={{ textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: '#8896AB' }}>
                        {metric === 'sales' ? formatCurrency(d.prevVal) : formatNumber(d.prevVal)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, fontWeight: 600, color: '#E2E8F0' }}>
                        {metric === 'sales' ? formatCurrency(d.currVal) : formatNumber(d.currVal)}
                      </td>
                      <td style={{ textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color }}>
                        {metric === 'sales'
                          ? (d.change >= 0 ? '+' : '') + formatCurrency(d.change)
                          : (d.change >= 0 ? '+' : '') + formatNumber(d.change)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <span className={`change-badge ${dir}`}>
                          {dir === 'up' ? <ArrowUp /> : dir === 'down' ? <ArrowDown /> : <Minus />}
                          {formatPct(d.changePct)}
                        </span>
                      </td>
                    </tr>,
                    isSelected && (
                      <tr key={d.childAsin + '-detail'}>
                        <td colSpan={8} style={{ padding: 0, borderBottom: '1px solid #1E2536' }}>
                          <div className="detail-panel" style={{ margin: '0 12px 12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                              <div>
                                <div style={{ fontSize: 16, fontWeight: 700, color: '#F1F5F9' }}>{d.childAsin}</div>
                                <div style={{ fontSize: 12, color: '#5F6D83', marginTop: 2 }}>
                                  Parent: <span className="asin-tag" style={{ fontSize: 11 }}>{d.parentAsin}</span>
                                  {d.itemID && <span style={{ marginLeft: 12 }}>Item: <span className="asin-tag" style={{ fontSize: 11 }}>{d.itemID}</span></span>}
                                </div>
                              </div>
                              <div style={{ fontSize: 11, color: '#3D4A63', cursor: 'pointer' }} onClick={e => { e.stopPropagation(); setSelectedAsin(null); }}>✕ Close</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 16 }}>
                              <div className="metric-mini"><div className="mini-label">Sessions</div><div className="mini-value" style={{ color: '#60A5FA' }}>{formatNumber(d.currSessions)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Units Ordered</div><div className="mini-value" style={{ color: '#A78BFA' }}>{formatNumber(d.currUnits)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Sales</div><div className="mini-value" style={{ color: '#34D399' }}>{formatCurrency(d.currSales)}</div></div>
                              <div className="metric-mini"><div className="mini-label">Buy Box %</div><div className="mini-value" style={{ color: '#FBBF24' }}>{d.currBuyBox.toFixed(1)}%</div></div>
                              <div className="metric-mini"><div className="mini-label">Conversion</div><div className="mini-value" style={{ color: '#F472B6' }}>{d.currConv.toFixed(2)}%</div></div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ),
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
