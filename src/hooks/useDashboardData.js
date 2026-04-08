import { useState, useMemo, useEffect } from 'react';
import { fetchAsinData } from '../services/api';
import { getWeekKey, getMonthKey, getDateKey } from '../utils/dateHelpers';

/**
 * Custom hook that handles all data fetching, aggregation, and filtering for
 * the ASIN Dashboard.
 *
 * @param {string} token - Google ID token.
 * @param {Function} onSessionExpired - Callback to trigger logout on 401/403.
 * @returns {Object} All data slices and slicer options needed by the Dashboard.
 */
export default function useDashboardData(token, onSessionExpired) {
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [timePeriod, setTimePeriod] = useState('weekly');
  const [channel, setChannel] = useState('total');
  const [metric, setMetric] = useState('sessions');
  const [sortCol, setSortCol] = useState('changePct');
  const [sortDir, setSortDir] = useState('desc');
  const [searchTerm, setSearchTerm] = useState('');
  const [changeFilter, setChangeFilter] = useState('all');
  const [selectedAsin, setSelectedAsin] = useState(null);
  const [selectedDate, setSelectedDate] = useState('all');
  const [selectedWeek, setSelectedWeek] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');

  // --- Data Fetching ---
  useEffect(() => {
    fetchAsinData(token)
      .then(data => { setRawData(data); setLoading(false); })
      .catch(err => {
        if (err.message === 'SESSION_EXPIRED') {
          onSessionExpired?.();
        }
        setError(err.message);
        setLoading(false);
      });
  }, [token, onSessionExpired]);

  // --- Derived Field Names ---
  const sessionField = useMemo(() => {
    if (channel === 'browser') return 'browserSessions';
    if (channel === 'mobile') return 'mobileAppSessions';
    return 'sessions';
  }, [channel]);

  const metricField = useMemo(() => {
    if (metric === 'sessions') return sessionField;
    if (metric === 'units') return 'unitsOrdered';
    return 'orderedProductSales';
  }, [metric, sessionField]);

  // --- Slicer Options ---
  const dateOptions = useMemo(() => {
    const set = new Set();
    rawData.forEach(row => {
      const d = typeof row.reportDate === 'string'
        ? row.reportDate.substring(0, 10)
        : new Date(row.reportDate).toISOString().substring(0, 10);
      set.add(d);
    });
    return [{ value: 'all', label: 'All Dates' }, ...[...set].sort().reverse().map(d => ({ value: d, label: d }))];
  }, [rawData]);

  const weekOptions = useMemo(() => {
    const set = new Set();
    rawData.forEach(row => {
      const d = typeof row.reportDate === 'string' ? row.reportDate : new Date(row.reportDate).toISOString().split('T')[0];
      set.add(getWeekKey(d));
    });
    return [{ value: 'all', label: 'All Weeks' }, ...[...set].sort().reverse().map(w => ({ value: w, label: w }))];
  }, [rawData]);

  const monthOptions = useMemo(() => {
    const set = new Set();
    rawData.forEach(row => {
      const d = typeof row.reportDate === 'string' ? row.reportDate : new Date(row.reportDate).toISOString();
      set.add(d.substring(0, 7));
    });
    return [{ value: 'all', label: 'All Months' }, ...[...set].sort().reverse().map(m => ({ value: m, label: m }))];
  }, [rawData]);

  // --- Date Filtering ---
  const filteredData = useMemo(() => {
    return rawData.filter(row => {
      const dateStr = typeof row.reportDate === 'string'
        ? row.reportDate
        : new Date(row.reportDate).toISOString().split('T')[0];
      if (selectedDate !== 'all' && getDateKey(dateStr) !== selectedDate) return false;
      if (selectedWeek !== 'all' && getWeekKey(dateStr) !== selectedWeek) return false;
      if (selectedMonth !== 'all' && getMonthKey(dateStr) !== selectedMonth) return false;
      return true;
    });
  }, [rawData, selectedDate, selectedWeek, selectedMonth]);

  // --- Aggregation ---
  const aggregated = useMemo(() => {
    const bucketFn = timePeriod === 'weekly' ? getWeekKey : getMonthKey;
    const map = {};
    filteredData.forEach(row => {
      const dateStr = typeof row.reportDate === 'string'
        ? row.reportDate
        : new Date(row.reportDate).toISOString().split('T')[0];
      const period = bucketFn(dateStr);
      const key = `${row.childAsin}||${period}`;
      if (!map[key]) {
        map[key] = {
          childAsin: row.childAsin, parentAsin: row.parentAsin, itemID: row.itemID || '',
          period, sessions: 0, browserSessions: 0, mobileAppSessions: 0,
          unitsOrdered: 0, orderedProductSales: 0, pageViews: 0, buyBoxSum: 0, count: 0,
        };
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

  // --- ASIN Summary (current vs previous period) ---
  const asinSummary = useMemo(() => {
    if (allPeriods.length === 0) return [];
    const latestPeriod = allPeriods[allPeriods.length - 1];
    const prevPeriod = allPeriods.length >= 2 ? allPeriods[allPeriods.length - 2] : null;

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
      const currBuyBox = curr ? curr.buyBoxSum / curr.count : 0;
      const currConv = currSessions > 0 ? (currUnits / currSessions) * 100 : 0;

      return {
        childAsin: asin,
        parentAsin: byAsin[asin]?.[latestPeriod]?.parentAsin || byAsin[asin]?.[prevPeriod]?.parentAsin,
        itemID: byAsin[asin]?.[latestPeriod]?.itemID || byAsin[asin]?.[prevPeriod]?.itemID || '',
        name: asin,
        currVal, prevVal, change, changePct,
        sparkData,
        currSessions, currUnits, currSales, currBuyBox, currConv,
        latestPeriod, prevPeriod,
      };
    }).filter(Boolean);
  }, [aggregated, allPeriods, allAsins, metricField, sessionField]);

  // --- Display Data (search + filter + sort) ---
  const displayData = useMemo(() => {
    let data = [...asinSummary];
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      data = data.filter(d =>
        d.childAsin.toLowerCase().includes(s) ||
        d.name.toLowerCase().includes(s) ||
        (d.itemID || '').toLowerCase().includes(s)
      );
    }
    if (changeFilter === 'up') data = data.filter(d => d.changePct > 2);
    if (changeFilter === 'down') data = data.filter(d => d.changePct < -2);

    data.sort((a, b) => {
      let av = a[sortCol], bv = b[sortCol];
      if (typeof av === 'string') { av = av.toLowerCase(); bv = (bv || '').toLowerCase(); }
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return data;
  }, [asinSummary, searchTerm, changeFilter, sortCol, sortDir]);

  // --- Summary Stats ---
  const summary = useMemo(() => {
    const up = asinSummary.filter(d => d.changePct > 2).length;
    const down = asinSummary.filter(d => d.changePct < -2).length;
    const flat = asinSummary.length - up - down;
    const totalCurrSales = asinSummary.reduce((s, d) => s + d.currSales, 0);
    const totalCurrUnits = asinSummary.reduce((s, d) => s + d.currUnits, 0);
    const totalCurrSessions = asinSummary.reduce((s, d) => s + d.currSessions, 0);
    return { up, down, flat, totalCurrSales, totalCurrUnits, totalCurrSessions };
  }, [asinSummary]);

  const handleSort = (col) => {
    setSortCol(prev => {
      if (prev === col) { setSortDir(d => d === 'asc' ? 'desc' : 'asc'); return col; }
      setSortDir('desc');
      return col;
    });
  };

  const resetDateFilters = () => {
    setSelectedDate('all');
    setSelectedWeek('all');
    setSelectedMonth('all');
  };

  return {
    // Async state
    loading, error,
    // Controls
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
    // Derived data
    displayData, asinSummary, summary, allAsins,
    allPeriods, metricField, sessionField,
    // Slicer options
    dateOptions, weekOptions, monthOptions,
  };
}
