export const quoteCurrency = symbol => symbol?.endsWith('.NS') ? 'INR' : 'USD';

export function filterOrders(orders, { symbol, side, from, to }) {
  const query = symbol.trim().toUpperCase();
  const start = from ? new Date(from + 'T00:00:00') : null;
  const end = to ? new Date(to + 'T00:00:00') : null;
  if (end) end.setDate(end.getDate() + 1);
  return orders.filter(order => {
    if (!String(order.ticker ?? '').toUpperCase().includes(query)) return false;
    if (side && order.type?.toUpperCase() !== side) return false;
    if (!start && !end) return true;
    const time = Date.parse(order.timestamp);
    return Number.isFinite(time) && (!start || time >= start) && (!end || time < end);
  });
}

function csvCell(value) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function ordersCsv(orders) {
  const rows = [['Time', 'Symbol', 'Side', 'Shares', 'Currency', 'Price', 'Total']];
  for (const order of orders) {
    const total = order.price == null || order.quantity == null ? '' : (order.price * order.quantity).toFixed(2);
    rows.push([order.timestamp, order.ticker, order.type, order.quantity, quoteCurrency(order.ticker), order.price, total]);
  }
  return rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
