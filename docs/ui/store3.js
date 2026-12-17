import { samples } from './sample3.js?v=20261217-motion2';

// This session has no connection to shop accounts, payment, or the order API.
const key = 'thuc-pham-sach:practice:v1';
const statuses = ['pending', 'confirmed', 'completed', 'cancelled'];
const next = { pending: ['confirmed','cancelled'], confirmed: ['completed','cancelled'] };
const valid = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
const empty = () => ({
  role: 'buyer',
  catalog: samples.map(p => ({ ...p, qty: 0 })),
  orders: [],
});

function restore(storage) {
  const state = empty();
  try {
    const saved = JSON.parse(storage?.getItem(key) || 'null');
    if (!saved || !Array.isArray(saved.orders)) return state;
    const known = new Set(samples.map(p => p.sku));
    state.role = saved.role === 'seller' ? 'seller' : 'buyer';
    for (const p of state.catalog) {
      const row = saved.items?.[p.sku];
      if (!row || !valid(row.available,9999) || !valid(row.qty,row.available)) continue;
      p.qty = row.qty;
      p.available = row.available;
    }
    state.orders = saved.orders.map((order, i) => {
      if (order.id !== i+1 || !statuses.includes(order.status) ||
          !Array.isArray(order.lines) || !order.lines.length || order.lines.length > known.size ||
          !['cash','card'].includes(order.payment)) throw Error('Invalid practice order');
      const lines = order.lines.map(({sku, qty, price}) => {
        if (!known.has(sku) || !valid(qty,9999) || !qty || !valid(price,99999999)) throw Error('Invalid line');
        return {sku,qty,price};
      });
      return { id:i+1, status:order.status, payment:order.payment, lines, total:sum(lines) };
    });
    return state;
  } catch { return empty(); }
}
const sum = lines => lines.reduce((n,p) => n + p.price*p.qty, 0);

export function createPractice(storage) {
  let state = restore(storage);
  const save = () => {
    const items = Object.fromEntries(state.catalog.map(({sku,available,qty}) => [sku,{available,qty}]));
    try { storage?.setItem(key,JSON.stringify({items,role:state.role,orders:state.orders})); }
    catch { /* Private browsing may only allow in-memory play. */ }
  };
  const product = sku => state.catalog.find(p => p.sku === sku);
  const cart = () => state.catalog.filter(p => p.qty);
  return {
    product, cart,
    get role() { return state.role; },
    get products() { return state.catalog; },
    get orders() { return state.orders; },
    count: () => state.catalog.reduce((n,p) => n+p.qty,0),
    total: () => sum(state.catalog),
    switchRole(role) {
      if (role !== 'buyer' && role !== 'seller') return false;
      state.role = role;
      save();
      return true;
    },
    change(sku,delta) {
      const p = product(sku);
      if (!p || state.role !== 'buyer' || !Number.isInteger(delta) || !valid(p.qty+delta,p.available)) return false;
      p.qty += delta;
      save();
      return true;
    },
    replenish(sku) {
      const p = product(sku);
      if (!p || state.role !== 'seller' || p.available > 9994) return false;
      p.available += 5;
      save();
      return true;
    },
    checkout(payment) {
      const items = cart();
      if (state.role !== 'buyer' || !items.length || !['cash','card'].includes(payment) ||
          items.some(p => p.qty > p.available)) return null;
      const lines = items.map(({sku,qty,price}) => ({sku,qty,price}));
      const order = {id:state.orders.length+1, status:'pending', lines, payment, total:sum(lines)};
      for (const p of items) {
        p.available -= p.qty;
        p.qty = 0;
      }
      state.orders.push(order);
      save();
      return order;
    },
    process(id,status) {
      const order = state.orders.find(o => o.id === id);
      if (state.role !== 'seller' || !next[order?.status]?.includes(status)) return false;
      if (status === 'cancelled') {
        for (const {sku,qty} of order.lines) {
          const p = product(sku);
          p.available = Math.min(9999,p.available+qty);
        }
      }
      order.status = status;
      save();
      return true;
    },
    reset() {
      state = empty();
      save();
    },
  };
}
