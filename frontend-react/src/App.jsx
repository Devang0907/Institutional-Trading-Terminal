import Watchlist, { readWatchlist } from './Watchlist.jsx';
import Portfolio from './Portfolio';
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Search, X, Power } from 'lucide-react';



const API_BASE_URL = import.meta.env.DEV ? '/api' : 'http://localhost:8080/api';
const MARKET_API_URL = 'http://localhost:8000/api';

const STOCKS = [
  // USA (Fortune 200)
  { value: "AAPL", label: "Apple Inc." }, { value: "MSFT", label: "Microsoft Corp." },
  { value: "GOOGL", label: "Alphabet Inc." }, { value: "AMZN", label: "Amazon.com" },
  { value: "NVDA", label: "NVIDIA Corp." }, { value: "META", label: "Meta Platforms" },
  { value: "TSLA", label: "Tesla Inc." }, { value: "BRK-B", label: "Berkshire Hathaway" },
  { value: "UNH", label: "UnitedHealth Group" }, { value: "LLY", label: "Eli Lilly and Co" },
  { value: "JPM", label: "JPMorgan Chase" }, { value: "V", label: "Visa Inc." },
  { value: "XOM", label: "Exxon Mobil" }, { value: "MA", label: "Mastercard Inc." },
  { value: "AVGO", label: "Broadcom Inc." }, { value: "HD", label: "Home Depot" },
  { value: "PG", label: "Procter & Gamble" }, { value: "COST", label: "Costco Wholesale" },
  { value: "JNJ", label: "Johnson & Johnson" }, { value: "ABBV", label: "AbbVie Inc." },
  { value: "MRK", label: "Merck & Co." }, { value: "CRM", label: "Salesforce Inc." },
  { value: "ADBE", label: "Adobe Inc." }, { value: "AMD", label: "AMD Inc." },
  { value: "CVX", label: "Chevron Corp." }, { value: "NFLX", label: "Netflix Inc." },
  { value: "PEP", label: "PepsiCo Inc." }, { value: "KO", label: "Coca-Cola Co." },
  { value: "TMO", label: "Thermo Fisher" }, { value: "WMT", label: "Walmart Inc." },
  { value: "MCD", label: "McDonald's Corp." }, { value: "DIS", label: "Walt Disney" },
  { value: "CSCO", label: "Cisco Systems" }, { value: "TMUS", label: "T-Mobile US" },
  { value: "ABT", label: "Abbott Labs" }, { value: "BAC", label: "Bank of America" },
  { value: "INTC", label: "Intel Corp." }, { value: "PFE", label: "Pfizer Inc." },
  { value: "QCOM", label: "Qualcomm Inc." }, { value: "ORCL", label: "Oracle Corp." },
  { value: "LIN", label: "Linde plc" }, { value: "VZ", label: "Verizon" },
  { value: "CMCSA", label: "Comcast" }, { value: "INTU", label: "Intuit Inc." },
  { value: "AMAT", label: "Applied Materials" }, { value: "TXN", label: "Texas Instruments" },
  { value: "BKNG", label: "Booking Holdings" }, { value: "UNP", label: "Union Pacific" },
  { value: "LOW", label: "Lowe's Companies" }, { value: "SBUX", label: "Starbucks" },
  // INDIA (Nifty 50)
  { value: "RELIANCE.NS", label: "Reliance Industries" }, { value: "TCS.NS", label: "Tata Consultancy Services" },
  { value: "HDFCBANK.NS", label: "HDFC Bank Ltd." }, { value: "BHARTIARTL.NS", label: "Bharti Airtel Ltd." },
  { value: "ICICIBANK.NS", label: "ICICI Bank Ltd." }, { value: "INFY.NS", label: "Infosys Limited" },
  { value: "SBIN.NS", label: "State Bank of India" }, { value: "LIC.NS", label: "LIC of India" },
  { value: "HUL.NS", label: "Hindustan Unilever" }, { value: "ITC.NS", label: "ITC Limited" },
  { value: "KOTAKBANK.NS", label: "Kotak Mahindra Bank" }, { value: "AXISBANK.NS", label: "Axis Bank Ltd." },
  { value: "LT.NS", label: "Larsen & Toubro Ltd." }, { value: "SUNPHARMA.NS", label: "Sun Pharma" },
  { value: "BAJFINANCE.NS", label: "Bajaj Finance" }, { value: "MARUTI.NS", label: "Maruti Suzuki" },
  { value: "TITAN.NS", label: "Titan Company" }, { value: "ADANIENT.NS", label: "Adani Enterprises" },
  { value: "ADANIPORTS.NS", label: "Adani Ports" }, { value: "TATAMOTORS.NS", label: "Tata Motors" },
  { value: "COALINDIA.NS", label: "Coal India" }, { value: "NTPC.NS", label: "NTPC Limited" },
  { value: "ULTRACEMCO.NS", label: "UltraTech Cement" }, { value: "ONGC.NS", label: "ONGC" },
  { value: "ASIANPAINT.NS", label: "Asian Paints" }, { value: "GRASIM.NS", label: "Grasim Industries" },
  { value: "JSWSTEEL.NS", label: "JSW Steel" }, { value: "NESTLEIND.NS", label: "Nestle India" },
  { value: "M&M.NS", label: "M&M Limited" }, { value: "INDUSINDBK.NS", label: "IndusInd Bank" },
  { value: "POWERGRID.NS", label: "Power Grid Corp." }, { value: "BPCL.NS", label: "BPCL" },
  { value: "HCLTECH.NS", label: "HCL Technologies" }, { value: "DRREDDY.NS", label: "Dr Reddy's Labs" },
  { value: "WIPRO.NS", label: "Wipro Limited" }, { value: "APOLLOHOSP.NS", label: "Apollo Hospitals" },
  { value: "SBILIFE.NS", label: "SBI Life Insurance" }, { value: "BAJAJ-AUTO.NS", label: "Bajaj Auto" },
  { value: "HEROMOTOCO.NS", label: "Hero MotoCorp" }, { value: "EICHERMOT.NS", label: "Eicher Motors" },
  { value: "BRITANNIA.NS", label: "Britannia Industries" }, { value: "TATACONSUM.NS", label: "Tata Consumer Products" },
  { value: "CIPLA.NS", label: "Cipla Limited" }, { value: "DIVISLAB.NS", label: "Divi's Laboratories" },
  { value: "HDFCLIFE.NS", label: "HDFC Life" }, { value: "SHRIRAMFIN.NS", label: "Shriram Finance" },
  { value: "TECHM.NS", label: "Tech Mahindra" }, { value: "BEL.NS", label: "Bharat Electronics" },
  { value: "HAL.NS", label: "Hindustan Aeronautics" }, { value: "TRENT.NS", label: "Trent Limited" }
];

const money = value => Number(value).toLocaleString('en-US', {style:'currency',currency:'USD'});

function Wordmark() {
  return <div className="wordmark"><span className="brand-mark" aria-hidden="true"><i/><i/><i/></span>TradingPro</div>;
}

function Auth() {
  const [activeTab, setActiveTab] = useState('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const validatePassword = (pass) => {
    if (pass.length < 6) return "Password must be at least 6 characters";
    if (!/^[a-zA-Z0-9]+$/.test(pass)) return "Password must be alphanumeric only (no special characters)";
    return null;
  };

  const handleAction = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (activeTab === 'register') {
      const passError = validatePassword(password);
      if (passError) {
        setError(passError);
        return;
      }
      try {
        await axios.post(`${API_BASE_URL}/auth/register`, { username, password });
        setSuccess('Registration successful. Please initiate login sequence.');
        setActiveTab('login');
        setPassword('');
      } catch (err) {
        setError(err.response?.data?.message || 'Registration sequence failed.');
      }
    } else {
      try {
        const res = await axios.post(`${API_BASE_URL}/auth/login`, { username, password });
        localStorage.setItem('username', res.data.username);
        localStorage.setItem('lastLogin', new Date().toLocaleString());
        window.location.href = window.location.pathname === '/portfolio' ? '/portfolio' : '/dashboard';
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid operator credentials.');
      }
    }
  };

  return (
    <main className="auth-page"><div className="auth-card"><Wordmark/>
      <h1>{activeTab === 'login' ? 'Welcome back.' : 'Create an account.'}</h1>
      <div className="periods">{[['login','Sign in'],['register','Register']].map(([key,label]) => <button key={key} aria-pressed={activeTab === key} onClick={() => {setActiveTab(key); setError(''); setSuccess('');}}>{label}</button>)}</div>
      <form onSubmit={handleAction}><label>Username<input required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)}/></label>
        <label>Password<input required type="password" autoComplete={activeTab === 'login' ? 'current-password' : 'new-password'} value={password} onChange={e => setPassword(e.target.value)}/></label>
        {activeTab === 'register' && <small>Use at least six letters or numbers.</small>}
        {(error || success) && <p role="status">{error || success}</p>}
        <button>{activeTab === 'login' ? 'Sign in' : 'Create account'}</button>
      </form></div></main>
  );
}

function Modal({title, onClose, children}) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} onCancel={onClose} aria-label={title}><header><h2>{title}</h2><button aria-label="Close dialog" onClick={onClose}><X size={18}/></button></header>{children}</dialog>;
}

function AssetSearchModal({ isOpen, onClose, currentTicker, onSelect }) {
  const [searchTerm, setSearchTerm] = useState('');
  if (!isOpen) return null;

  const filteredStocks = STOCKS.filter(stock => 
    stock.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
    stock.value.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Modal title="Select a stock" onClose={onClose}>
      <input autoFocus aria-label="Search stocks" placeholder="Search company or symbol" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}/>
      <div className="stock-list">{filteredStocks.map(stock =>
        <button key={stock.value} aria-pressed={currentTicker === stock.value} onClick={() => {onSelect(stock.value); setSearchTerm(''); onClose();}}>
          <strong>{stock.value}</strong><span>{stock.label}</span>
        </button>
      )}</div>
      {!filteredStocks.length && <p>No matching stocks.</p>}
    </Modal>
  );
}

function TradeHistoryModal({ isOpen, onClose, orders }) {
  if (!isOpen) return null;
  return (
    <Modal title="Order history" onClose={onClose}>
      {orders.length ? <table><thead><tr>{['Time','Symbol','Side','Shares','Price','Total'].map(label => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{orders.map((order, i) => <tr key={order.id ?? i}><td>{order.timestamp ? new Date(order.timestamp).toLocaleString() : '—'}</td><td>{order.ticker}</td><td>{order.type}</td><td>{order.quantity}</td><td>{money(order.price)}</td><td>{money(order.quantity * order.price)}</td></tr>)}</tbody></table> : <p>No orders yet.</p>}
    </Modal>
  );
}

function ConfirmationModal({ isOpen, onConfirm, onCancel, data }) {
  if (!isOpen) return null;
  const { type, quantity, ticker, price } = data;
  const quoteAmount = value => value.toLocaleString(undefined, {style: 'currency', currency: ticker.endsWith('.NS') ? 'INR' : 'USD'});
  const isBuy = type === 'BUY';

  return (
    <Modal title="Review order" onClose={onCancel}>
      <p>{isBuy ? 'Buy' : 'Sell'} {quantity} shares of {ticker} at {quoteAmount(price)} per share.</p>
      <p>Estimated total <strong>{quoteAmount(quantity * price)}</strong></p>
      <div className="actions"><button onClick={onCancel}>Cancel</button><button onClick={onConfirm}>Confirm order</button></div>
    </Modal>
  );
}

function Header({username}) {
  return <header className="mast"><Wordmark/><nav className="main-nav"><a href="/dashboard">Market</a><a href="/portfolio">Portfolio</a></nav><div className="account"><span>{username}</span><button aria-label="Sign out" onClick={() => {localStorage.removeItem('username'); window.location.href = '/login';}}><Power size={17}/></button></div></header>;
}

function Dashboard() {
  const [ticker, setTicker] = useState(() => new URLSearchParams(window.location.search).get('symbol') || 'AAPL');
  const [data, setData] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(0);
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [orderCount, setOrderCount] = useState(0);
  const [orders, setOrders] = useState([]);
  const [holdings, setHoldings] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [period, setPeriod] = useState('1d');
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [confirmationData, setConfirmationData] = useState({ isOpen: false, type: '', quantity: 0, ticker: '', price: 0 });
  const [loading, setLoading] = useState(true);
  
  const [username] = useState(localStorage.getItem('username') || 'Operator');
  const [lastLogin] = useState(localStorage.getItem('lastLogin') || new Date().toLocaleString());

  const watchKey = 'tradingpro.watchlist.' + username;
  const [symbols, setSymbols] = useState(() => readWatchlist(watchKey));
  function toggleWatch(symbol) {
    const saved = readWatchlist(watchKey);
    const next = saved.includes(symbol) ? saved.filter(item => item !== symbol) : [...saved, symbol];
    localStorage.setItem(watchKey, JSON.stringify(next));
    setSymbols(next);
  }
  useEffect(() => {
    const sync = event => { if (event.key === watchKey || event.key === null) setSymbols(readWatchlist(watchKey)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [watchKey]);

  const dataPointsRef = useRef([]);

  const fetchPortfolio = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/portfolio`, { params: { username } });
      setPortfolioValue(response.data.balance || 0);
      setOrderCount(response.data.orderCount || 0);
      
      const ordersRes = await axios.get(`${API_BASE_URL}/orders`, { params: { username } });
      const allOrders = ordersRes.data;
      const tickerHoldings = allOrders.reduce((acc, order) => {
        if (order.ticker === ticker) {
          return order.type === 'BUY' ? acc + order.quantity : acc - order.quantity;
        }
        return acc;
      }, 0);
      setHoldings(tickerHoldings);
    } catch (err) { console.error('Error fetching portfolio:', err); }
  };

  const fetchOrders = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/orders`, { params: { username } });
      setOrders(response.data.reverse());
    } catch (err) { console.error('Error fetching orders:', err); }
  };

  const updateMarketData = async (signal) => {
    try {
      const response = await axios.get(`${MARKET_API_URL}/predict/price/${ticker}`, {signal});
      if (signal.aborted) return;
      if (response.data && response.data.price) {
        const price = response.data.price;
        setCurrentPrice(price);
        
        if (period === '1d') {
            const newPoint = {
                name: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                price: price
            };
            dataPointsRef.current = [...dataPointsRef.current, newPoint].slice(-100);
            setData([...dataPointsRef.current]);
        }
      }
    } catch (err) { if (!signal.aborted) console.error('Error updating market data:', err); }
  };

  const fetchHistory = async (signal) => {
    setLoading(true);
    try {
      const p = period === '1m' ? '1mo' : period;
      const response = await axios.get(`${MARKET_API_URL}/predict/history/${ticker}?period=${p}`, {signal});
      if (signal.aborted) return;
      if (response.data && response.data.history) {
        const historyData = response.data.history.map(point => ({
          name: (period === '1d' || period === '5d') 
              ? new Date(point.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : new Date(point.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          price: point.price
        }));
        dataPointsRef.current = historyData;
        setData(historyData);
        if (historyData.length > 0) {
          setCurrentPrice(historyData[historyData.length - 1].price);
        }
      }
    } catch (err) { if (!signal.aborted) console.error('Error fetching history:', err); }
    if (!signal.aborted) setLoading(false);
  };

  const handleTrade = (type) => {
    if (!Number.isInteger(quantity) || quantity <= 0 || !currentPrice) {
        alert("A price and a positive whole-share quantity are required.");
        return;
    }
    setConfirmationData({ isOpen: true, type, quantity: parseInt(quantity), ticker, price: currentPrice });
  };

  const executeTrade = async () => {
    const { type, quantity, ticker, price } = confirmationData;
    setConfirmationData({ ...confirmationData, isOpen: false });
    
    try {
      await axios.post(`${API_BASE_URL}/orders`, {
        ticker: ticker,
        quantity: parseInt(quantity),
        price: price,
        type: type,
        username: username
      });
      fetchPortfolio();
      fetchOrders();
    } catch (err) { 
        const serverMessage = err.response?.data?.message || 'Execution failed';
        alert(`Critical Error: ${type} order failed at execution layer. ${serverMessage}`); 
    }
  };

  useEffect(() => {
    fetchPortfolio();
    fetchOrders();
    const controller = new AbortController();
    setData([]);
    setCurrentPrice(0);
    dataPointsRef.current = [];
    fetchHistory(controller.signal);
    const interval = setInterval(() => {
      if (period === '1d') updateMarketData(controller.signal);
      fetchPortfolio();
    }, 3000);
    return () => { controller.abort(); clearInterval(interval); };
  }, [ticker, period, username]);

  const canEstimate = currentPrice > 0 && Number.isInteger(quantity) && quantity > 0;
  const formatQuote = value => value.toLocaleString(undefined, {style: 'currency', currency: ticker.endsWith('.NS') ? 'INR' : 'USD'});
  const company = STOCKS.find(stock => stock.value === ticker)?.label;
  return (
    <div>
      <Header username={username}/>
      <main className="workspace">
        <div className="page-heading"><h1>Market overview</h1><time>{new Date().toLocaleDateString(undefined, {month:'long',day:'numeric',year:'numeric'})}</time></div>
        <div className="desk">
          <section className="market">
            <div className="quote-head"><div><p className="symbol">{ticker}</p><h2>{company}</h2></div><div className="quote-controls"><button className="stock-picker" aria-pressed={symbols.includes(ticker)} onClick={() => toggleWatch(ticker)}>{symbols.includes(ticker) ? 'Watching ✓' : 'Watch stock'}</button><button className="stock-picker" onClick={() => setIsSearchOpen(true)}><Search size={16}/>Find stock</button></div></div>
            <div className="quote">{currentPrice ? formatQuote(currentPrice) : '—'}</div>
            <div className="chart-head"><h3>Price history</h3><div className="periods">{['1d','5d','1m','1y'].map(p => <button key={p} aria-pressed={period === p} onClick={() => setPeriod(p)}>{p.toUpperCase()}</button>)}</div></div>
            <div className="chart">{data.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{left:4,right:8,bottom:4}}>
              <CartesianGrid vertical={false} stroke="#ddd" strokeDasharray="3 4"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:11,fill:'#666'}} minTickGap={32}/><YAxis hide domain={['auto','auto']}/>
              <Tooltip formatter={value => [formatQuote(value), 'Price']}/><Area dataKey="price" stroke="#111" strokeWidth={2} fill="#eee" isAnimationActive={false}/>
            </AreaChart></ResponsiveContainer> : <span>{loading ? 'Loading price history…' : 'Price history unavailable'}</span>}</div>
          </section>
          <aside className="ticket"><h2>Order ticket</h2><div className="balance"><span>Cash balance</span><strong>{money(portfolioValue)}</strong></div>
            <div className="summary"><span>Position · {ticker}</span><strong>{holdings} shares</strong></div>
            <label htmlFor="shares">Quantity</label><div className="stepper"><button aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1,quantity-1))}>−</button><input id="shares" type="number" min="1" value={quantity} onChange={e => setQuantity(Number(e.target.value))}/><button aria-label="Increase quantity" onClick={() => setQuantity(quantity+1)}>+</button></div>
            <div className="summary"><span>Estimated order value</span><strong>{canEstimate ? formatQuote(quantity * currentPrice) : '—'}</strong></div>
            <div className="actions"><button disabled={!canEstimate} onClick={() => handleTrade('BUY')}>Buy ↗</button><button disabled={!canEstimate} onClick={() => handleTrade('SELL')}>Sell ↘</button></div>
          </aside>
        </div>
        <section className="account-links"><h2>Portfolio</h2><a href="/portfolio">View all holdings <span>↗</span></a><button onClick={() => setIsHistoryOpen(true)}>Order history <span>↗</span></button></section>
        <Watchlist symbols={symbols} stocks={STOCKS} marketApi={MARKET_API_URL} onSelect={setTicker} onRemove={toggleWatch}/>
      </main>
      <AssetSearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)} 
        currentTicker={ticker} 
        onSelect={setTicker} 
      />
      <TradeHistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} orders={orders} />
      <ConfirmationModal 
        isOpen={confirmationData.isOpen} 
        onConfirm={executeTrade} 
        onCancel={() => setConfirmationData({ ...confirmationData, isOpen: false })} 
        data={confirmationData} 
      />
    </div>
  );
}

function App() {
  const path = window.location.pathname;
  if (path === '/login' || path === '/') {
    return <Auth />;
  }
  if (path === '/portfolio') {
    const username = localStorage.getItem('username');
    if (!username) return <Auth />;
    return <Portfolio username={username} stocks={STOCKS} api={API_BASE_URL} marketApi={MARKET_API_URL} header={<Header username={username}/>}/>;
  }
  return <Dashboard />;
}

export default App;

