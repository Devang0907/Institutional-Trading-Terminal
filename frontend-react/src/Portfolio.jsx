import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { summarizeTrades } from './summarizeTrades.js';

const amount = (value, currency, signed = false) => value == null ? '—' :
  value.toLocaleString(undefined, { style: 'currency', currency, signDisplay: signed ? 'exceptZero' : 'auto' });

function gainClass(value) {
  if (value > 0) return 'open-profit';
  if (value < 0) return 'open-loss';
  return undefined;
}

export default function Portfolio({ username, stocks, api, marketApi, header }) {
  const [positions, setPositions] = useState(null);
  const [quotes, setQuotes] = useState({});
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const { data } = await axios.get(api + '/orders', {params: {username}, signal});
        const rows = summarizeTrades(data);
        if (signal.aborted) return;
        setQuotes({});
        setPositions(rows);
        await Promise.all(rows.filter(p => p.shares > 0).map(async ({ticker}) => {
          try {
            const res = await axios.get(marketApi + '/predict/price/' + encodeURIComponent(ticker), {signal, timeout: 15000});
            if (!signal.aborted && Number.isFinite(res.data.price) && res.data.price > 0) {
              setQuotes(prev => ({...prev, [ticker]: res.data}));
            }
          } catch { /* Missing quotes are shown explicitly. */ }
        }));
      } catch {
        if (!signal.aborted) setError('Could not load portfolio. Check the connection and trade history, then refresh.');
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [api, marketApi, username, revision]);

  const groups = {};
  for (const p of positions ?? []) {
    const currency = p.ticker.endsWith('.NS') ? 'INR' : 'USD';
    (groups[currency] ??= []).push(p);
  }
  return <>{header}<main className="workspace positions-page">
    <div className="page-heading"><h1>Your portfolio</h1><button className="stock-picker" disabled={loading} onClick={() => setRevision(n => n + 1)}>{loading ? 'Refreshing…' : 'Refresh prices'}</button></div>
    {error ? <p role="alert">{error}</p> : positions === null ? <p>Loading holdings…</p> : !positions.length ?
      <div className="empty-position"><h2>No holdings yet</h2><p>Your first purchase will appear here.</p><a href="/dashboard">Explore stocks ↗</a></div> :
      <><label className="portfolio-filter">Find a holding<input type="search" placeholder="Company or symbol" value={search} onChange={e => setSearch(e.target.value)}/></label>
      {Object.entries(groups).map(([currency, rows]) => {
        const active = rows.filter(p => p.shares > 0);
        const complete = active.every(p => quotes[p.ticker]);
        const cost = active.reduce((sum,p) => sum + p.cost, 0);
        const value = complete ? active.reduce((sum,p) => sum + quotes[p.ticker].price * p.shares, 0) : null;
        const openGain = complete ? value - cost : null;
        const visible = active.filter(p => (p.ticker + ' ' + (stocks.find(s => s.value === p.ticker)?.label ?? '')).toLowerCase().includes(search.trim().toLowerCase()));
        return <section key={currency}><h2>{currency} positions</h2>
          <div className="metrics">{[
            ['Invested cost',amount(cost,currency)],['Market value',amount(value,currency)],
            ['Open gain / loss',amount(openGain,currency,true),gainClass(openGain)],
            ['Realized gain / loss',amount(rows.reduce((sum,p) => sum + p.realized,0),currency,true)]
          ].map(([label, val, className]) => <div key={label}><span>{label}</span><strong className={className}>{val}</strong></div>)}</div>
          {!complete && !loading && <p className="quote-note">Some quotes are unavailable. Totals that need those prices are shown as —.</p>}
          <div className="positions-scroll"><table><thead><tr>{['Stock','Shares','Avg. cost','Last price','Market value','Weight','Open gain / loss','Return'].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>
          {visible.map(p => {
            const quote = quotes[p.ticker];
            const market = quote ? quote.price * p.shares : null;
            const gain = quote ? market - p.cost : null;
            return <tr key={p.ticker}><td><a href={'/dashboard?symbol=' + encodeURIComponent(p.ticker)}>{p.ticker} ↗</a><small>{stocks.find(s => s.value === p.ticker)?.label}</small></td><td>{p.shares}</td>
              <td>{amount(p.cost / p.shares,currency)}</td><td>{amount(quote?.price,currency)}{quote?.timestamp && <small>{new Date(quote.timestamp).toLocaleDateString()}</small>}</td>
              <td>{amount(market,currency)}</td>
              <td>{value > 0 ? (market / value).toLocaleString(undefined, {style:'percent', maximumFractionDigits:1}) : '—'}</td>
              <td className={gainClass(gain)}>{amount(gain,currency,true)}</td><td>{gain !== null && p.cost > 0 ? (gain / p.cost).toLocaleString(undefined,{style:'percent',maximumFractionDigits:2,signDisplay:'exceptZero'}) : '—'}</td></tr>;
          })}</tbody></table></div>
          {!visible.length && <p>{active.length ? 'No matching holdings.' : 'No open positions.'}</p>}
        </section>;
      })}<p className="quote-note">Weight is each holding’s share of open stock value in its currency. Returns use weighted-average purchase cost and the latest available closing price.</p></>}
  </main></>;
}

