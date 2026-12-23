import React, { useEffect, useState } from 'react';
import axios from 'axios';
import PriceAlert from './PriceAlert.jsx';

export function readWatchlist(key) {
  try {
    const symbols = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(symbols) ? symbols.filter(s => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export default function Watchlist({username, symbols, stocks, marketApi, onRemove, onSelect}) {
  const [quotes, setQuotes] = useState({});
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setQuotes({});
    setLoading(symbols.length > 0);
    Promise.all(symbols.map(async symbol => {
      try {
        const {data} = await axios.get(marketApi + '/predict/price/' + encodeURIComponent(symbol), {signal, timeout: 15000});
        if (!signal.aborted && Number.isFinite(data.price) && data.price > 0) {
          setQuotes(prev => ({...prev, [symbol]: data}));
        }
      } catch {
        // Keep the saved stock visible even when its quote is unavailable.
      }
    })).then(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [symbols, marketApi, revision]);

  useEffect(() => {
    if (!symbols.length) return;
    const interval = setInterval(() => setRevision(n => n + 1), 60000);
    return () => clearInterval(interval);
  }, [symbols]);

  return <section className="watchlist" aria-labelledby="watch-heading">
    <div className="watch-head"><h2 id="watch-heading">Watchlist</h2>
      {symbols.length > 0 && <button className="stock-picker" disabled={loading} onClick={() => setRevision(n => n + 1)}>{loading ? 'Refreshing…' : 'Refresh prices'}</button>}
    </div>
    {!symbols.length ? <p>Select a stock and choose “Watch stock” to follow it here.</p> :
      <div className="watch-scroll"><table><thead><tr><th>Stock</th><th>Latest close</th><th>Quote date</th><th>Price alert</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{symbols.map(symbol => {
        const quote = quotes[symbol];
        return <tr key={symbol}><td><button className="watch-symbol" onClick={() => {onSelect(symbol); window.scrollTo(0, 0);}}>{symbol} ↗</button><small>{stocks.find(s => s.value === symbol)?.label}</small></td>
          <td>{quote ? quote.price.toLocaleString(undefined,{style:'currency',currency:symbol.endsWith('.NS') ? 'INR' : 'USD'}) : loading ? 'Loading…' : 'Unavailable'}</td>
          <td>{quote?.timestamp ? new Date(quote.timestamp).toLocaleDateString() : '—'}</td>
          <td><PriceAlert username={username} symbol={symbol} quote={quote}/></td>
          <td><button aria-label={'Remove ' + symbol + ' from watchlist'} onClick={() => onRemove(symbol)}>Remove</button></td></tr>;
      })}</tbody></table></div>}
    {symbols.length > 0 && <p className="quote-note">Alerts check the latest closing prices every minute while this dashboard is open.</p>}
  </section>;
}
