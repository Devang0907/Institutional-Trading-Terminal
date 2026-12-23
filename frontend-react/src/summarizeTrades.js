export function summarizeTrades(orders) {
  const positions = new Map();
  const chronological = [...orders].sort((a, b) =>
    String(a.timestamp ?? '').localeCompare(String(b.timestamp ?? '')) || Number(a.id ?? 0) - Number(b.id ?? 0)
  );
  for (const order of chronological) {
    const { ticker, quantity, price } = order;
    const side = order.type?.toUpperCase();
    if (!ticker || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(price) || price < 0 || !['BUY', 'SELL'].includes(side)) {
      throw new Error('Incomplete trade record');
    }
    const position = positions.get(ticker) ?? { ticker, shares: 0, cost: 0, realized: 0 };
    if (side === 'BUY') {
      position.cost += quantity * price;
      position.shares += quantity;
    } else {
      if (quantity > position.shares) throw new Error('Sale exceeds recorded holdings');
      const removedCost = position.cost / position.shares * quantity;
      position.realized += price * quantity - removedCost;
      position.shares -= quantity;
      position.cost = position.shares ? position.cost - removedCost : 0;
    }
    positions.set(ticker, position);
  }
  return [...positions.values()].sort((a, b) => a.ticker.localeCompare(b.ticker));
}
