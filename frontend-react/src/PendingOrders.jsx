import React, {useEffect, useState} from 'react';
import axios from 'axios';

export default function PendingOrders({api, revision, onChange}) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function load() {
      try {
        const res = await axios.get(api + '/limit-orders', {withCredentials:true, signal:controller.signal});
        if (controller.signal.aborted) return;
        setOrders(res.data);
        setError('');
        setSignedOut(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        setSignedOut(err.response?.status === 401);
        setError('Could not load pending orders.');
      }
      if (!controller.signal.aborted) timer = setTimeout(load, 3000);
    }
    load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [api, revision]);

  async function cancel(id) {
    setBusy(id);
    try {
      await axios.delete(api + '/limit-orders/' + id, {withCredentials:true});
      setAction('Order cancelled.');
    } catch (err) {
      setAction(err.response?.data?.message || 'Cancellation could not be confirmed. Check the order status before retrying.');
    } finally {
      setBusy(null);
      onChange();
    }
  }

  return <section className="watchlist" aria-labelledby="pending-title">
    <div className="watch-head"><h2 id="pending-title">Pending limit orders</h2></div>
    <p role="status">{action}</p>
    {signedOut ? <p><a href="/login">Sign in</a> to manage your pending orders.</p> :
      error ? <p role="alert">{error}</p> : orders === null ? <p>Loading orders…</p> :
      orders.length === 0 ? <p>No pending orders.</p> :
      <div className="watch-scroll"><table><thead><tr>{['Stock','Side','Shares','Limit price','Submitted','Action'].map(h => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{orders.map(o => <tr key={o.id}>
          <td>{o.ticker}</td><td>{o.type}</td><td>{o.quantity}</td>
          <td>{o.limitPrice.toLocaleString(undefined,{style:'currency',currency:o.ticker.endsWith('.NS')?'INR':'USD'})}</td>
          <td>{new Date(o.createdAt).toLocaleString()}</td>
          <td><button disabled={busy !== null} onClick={() => cancel(o.id)} aria-label={'Cancel ' + o.ticker + ' limit order'}>{busy === o.id ? 'Cancelling…' : 'Cancel order'}</button></td>
        </tr>)}</tbody></table></div>}
  </section>;
}
