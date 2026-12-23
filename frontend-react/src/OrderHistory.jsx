import React, { useState } from 'react';
import { filterOrders, ordersCsv, quoteCurrency } from './orderHistory.js';

const defaults = { symbol: '', side: '', from: '', to: '' };

function downloadOrders(orders) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', ordersCsv(orders)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tradingpro-orders.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function OrderHistory({ orders }) {
  const [filters, setFilters] = useState(defaults);
  const change = e => setFilters({ ...filters, [e.target.name]: e.target.value });
  const invalid = filters.from && filters.to && filters.to < filters.from;
  const matches = invalid ? [] : filterOrders(orders, filters);
  if (!orders.length) return <p>No orders yet.</p>;
  return <>
    <div className="history-filters">
      <label>Symbol<input type="search" name="symbol" placeholder="All symbols" value={filters.symbol} onChange={change}/></label>
      <label>Side<select name="side" value={filters.side} onChange={change}><option value="">Buy and sell</option><option value="BUY">Buy</option><option value="SELL">Sell</option></select></label>
      <label>From<input type="date" name="from" value={filters.from} max={filters.to} onChange={change}/></label>
      <label>Through<input type="date" name="to" value={filters.to} min={filters.from} onChange={change}/></label>
    </div>
    <div className="history-toolbar"><span role="status">{matches.length} matching {matches.length === 1 ? 'order' : 'orders'}</span>
      <button type="button" onClick={() => setFilters(defaults)}>Clear filters</button>
      <button type="button" className="stock-picker" disabled={!matches.length} onClick={() => downloadOrders(matches)}>Export CSV</button>
    </div>
    {invalid ? <p role="alert">Choose an end date on or after the start date.</p> : !matches.length ? <p>No orders match these filters.</p> :
      <div className="positions-scroll"><table><thead><tr>{['Time','Symbol','Side','Shares','Price','Total'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{matches.map((order, i) => {
          const format = value => value == null ? '—' : value.toLocaleString(undefined, { style: 'currency', currency: quoteCurrency(order.ticker) });
          return <tr key={order.id ?? i}><td>{order.timestamp ? new Date(order.timestamp).toLocaleString() : '—'}</td><td>{order.ticker}</td><td>{order.type}</td><td>{order.quantity}</td><td>{format(order.price)}</td><td>{format(order.price == null || order.quantity == null ? null : order.quantity * order.price)}</td></tr>;
        })}</tbody></table></div>}
  </>;
}
