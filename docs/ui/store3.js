import {createChecks,restoreLog,valid} from './checks3.js?v=20261226-aisle12';
import { samples as basics } from './sample3.js?v=20261226-aisle12';
import {range} from './assortment3.js?v=20261226-aisle12';
const samples=[...basics,...range];

// This session has no connection to shop accounts, payment, or the order API.
const key = 'thuc-pham-sach:practice:v1';
const statuses = ['pending', 'confirmed', 'completed', 'cancelled'];
const next = { pending: ['confirmed','cancelled'], confirmed: ['completed','cancelled'] };
const empty = () => ({
  role: 'buyer',
  catalog: samples.map(p => ({ ...p, qty: 0, picked: 0 })),
  orders: [],
  ledger: [], book: [], serial: 0, sales: 0, revenue: 0,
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
    // Old tabs have no ledger. Bad history must not wipe a valid shopping cart.
    if (valid(saved.serial,1e9) && valid(saved.sales,saved.serial) &&
        valid(saved.revenue,Number.MAX_SAFE_INTEGER) && Array.isArray(saved.ledger)) {
      state.serial=saved.serial; state.sales=saved.sales; state.revenue=saved.revenue;
      state.ledger=restoreLog(saved.ledger.slice(-60),state.serial,known);
      state.book=restoreLog(saved.book??saved.ledger,state.serial,known).filter(e=>e.type!=='sale');
    }
    return state;
  } catch { return empty(); }
}
const sum = lines => lines.reduce((n,p) => n + p.price*p.qty, 0);

export function createPractice(storage) {
  let state = restore(storage);
  // Customers' baskets live only during a visit. Restore unpurchased units on reload.
  const baskets=new Map();
  const save = () => {
    const items = Object.fromEntries(state.catalog.map(({sku,available,picked,qty}) => [sku,{available:available+picked,qty}]));
    try { storage?.setItem(key,JSON.stringify({items,role:state.role,orders:state.orders,ledger:state.ledger,book:state.book,serial:state.serial,sales:state.sales,revenue:state.revenue})); }
    catch { /* Private browsing may only allow in-memory play. */ }
  };
  const product = sku => state.catalog.find(p => p.sku === sku);
  const cart = () => state.catalog.filter(p => p.qty);
  const room = sku => {
    const p=product(sku);
    if(!p)return 0;
    // Leave room for cancelled orders and returns from uncompleted baskets.
    let n=9999-p.available-p.picked;
    for(const o of state.orders)if(next[o.status])
      for(const l of o.lines)if(l.sku===sku)n-=l.qty;
    return Math.max(0,n);
  };
  function record(type,lines,detail={}){
    const entry={id:++state.serial,type,time:Date.now(),lines,...detail};
    if(type!=='sale')state.book.push(entry);
    state.ledger.push(entry);
    if(state.ledger.length>60)state.ledger.shift();
    save();
    return entry;
  }
  function canReceive(lines){
    const first=product(lines?.[0]?.sku);
    return state.role==='seller' && first && Array.isArray(lines) && lines.length>0 &&
      lines.length<=state.catalog.length && new Set(lines.map(l=>l?.sku)).size===lines.length &&
      lines.every(l=>l && product(l.sku)?.category===first.category && valid(l.qty,room(l.sku)) && l.qty>0);
  }
  return {
    product, cart, room, canReceive,
    ...createChecks(()=>state,product,room,record),
    get book(){return state.book},
    get ledger(){return state.ledger},
    get sales(){return state.sales},
    get revenue(){return state.revenue},
    pick(customer,sku){
      const p=product(sku);
      if(!p||p.available<=p.qty)return false;
      const bag=baskets.get(customer)||new Set();
      if(bag.has(sku))return false;
      p.available--;p.picked++;
      bag.add(sku);baskets.set(customer,bag);
      return true;
    },
    drop(customer){
      for(const sku of baskets.get(customer)||[]){
        const p=product(sku);p.available++;p.picked--;
      }
      baskets.delete(customer);
    },
    pay(customer){
      const bag=baskets.get(customer);
      if(!bag?.size)return null;
      const lines=Array.from(bag,sku=>{
        const p=product(sku),before=p.available+p.picked;
        p.picked--;state.revenue+=p.price;
        return {sku,qty:1,before,after:before-1};
      });
      baskets.delete(customer);
      state.sales++;
      return record('sale',lines);
    },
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
    receive(lines){
      if(!canReceive(lines))return false;
      return record('in',lines.map(({sku,qty})=>{
        const p=product(sku),before=p.available;
        p.available+=qty;
        return {sku,qty,before,after:before+qty};
      }));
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
      baskets.clear();
      state = empty();
      save();
    },
  };
}
