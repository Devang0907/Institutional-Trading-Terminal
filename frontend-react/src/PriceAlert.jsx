import React, { useEffect, useState } from 'react';
import { quoteCurrency } from './orderHistory.js';

export const alertKey = (username, symbol) => 'tradingpro.priceAlert.' + JSON.stringify([username, symbol]);

function readRule(key) {
  try {
    const rule = JSON.parse(localStorage.getItem(key));
    if (rule?.target > 0 && Number.isFinite(rule.target) && ['above','below'].includes(rule.direction)) return rule;
  } catch { /* Ignore invalid local settings. */ }
  return null;
}

export default function PriceAlert({username, symbol, quote}) {
  const key = alertKey(username, symbol);
  const [rule, setRule] = useState(() => readRule(key));
  const [editing, setEditing] = useState(false);
  const [direction, setDirection] = useState('above');
  const [target, setTarget] = useState('');
  const format = price => price.toLocaleString(undefined, { style: 'currency', currency: quoteCurrency(symbol) });

  useEffect(() => {
    const sync = event => { if (event.key === key || event.key === null) setRule(readRule(key)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [key]);

  useEffect(() => {
    if (!rule || rule.hit || !quote || !Number.isFinite(quote.price) || quote.price <= 0) return;
    const reached = rule.direction === 'above' ? quote.price >= rule.target : quote.price <= rule.target;
    if (!reached) return;
    const stored = readRule(key);
    if (!stored || stored.hit || stored.direction !== rule.direction || stored.target !== rule.target) return;
    const triggered = { ...rule, hit: {price: quote.price, timestamp: quote.timestamp} };
    localStorage.setItem(key, JSON.stringify(triggered));
    setRule(triggered);
  }, [rule, quote, key]);

  function save(event) {
    event.preventDefault();
    const price = Number(target);
    if (!Number.isFinite(price) || price <= 0) return;
    const next = {direction, target: price};
    localStorage.setItem(key, JSON.stringify(next));
    setRule(next);
    setEditing(false);
  }

  if (editing) return <form className="alert-editor" onSubmit={save}>
    <label>When price is<select value={direction} onChange={e => setDirection(e.target.value)}><option value="above">At or above</option><option value="below">At or below</option></select></label>
    <label>Target ({quoteCurrency(symbol)})<input autoFocus required type="number" min="0.01" step="0.01" value={target} onChange={e => setTarget(e.target.value)}/></label>
    <div><button type="submit">Save alert</button><button type="button" onClick={() => setEditing(false)}>Cancel</button></div>
  </form>;
  return <div className="price-alert">
    <div role="status">{rule && <>
      <strong>{rule.hit ? 'Triggered' : 'Active'}</strong> · {rule.direction === 'above' ? '≥' : '≤'} {format(rule.target)}
      {rule.hit && <small>Quote {format(rule.hit.price)}{rule.hit.timestamp ? ' · ' + new Date(rule.hit.timestamp).toLocaleDateString() : ''}</small>}
    </>}</div>
    <button onClick={() => { setDirection(rule?.direction ?? 'above'); setTarget(String(rule?.target ?? '')); setEditing(true); }}>{rule ? 'Edit alert' : 'Set alert'}</button>
    {rule && <button onClick={() => { localStorage.removeItem(key); setRule(null); }}>Clear alert</button>}
  </div>;
}
