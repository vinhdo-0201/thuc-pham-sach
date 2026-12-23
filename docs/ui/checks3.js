// All quantities use the catalogue's sale unit, including cartons and trays.
export const valid=(n,max=9999)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const reasons=['Đếm lại tại quầy','Bao bì hỏng','Hao hụt','Tìm thấy hàng','Sai số khi xếp hàng'];
export function reconcile(expected,actual,damaged){
  if(!valid(expected)||!expected||!valid(actual)||!valid(damaged,actual))return null;
  const good=actual-damaged,qty=Math.min(expected,good);
  return {expected,actual,damaged,qty,short:Math.max(0,expected-actual),extra:good-qty};
}
const frozen=rows=>Object.freeze(rows.map(item=>Object.freeze(item)));
const sameStore=(s,owner)=>s===owner&&s.role==='seller';
export function createChecks(state,product,room,record){
  const loads=new WeakMap(),sheets=new WeakMap();
  function inspect(rows){
    const s=state();
    if(s.role!=='seller'||!Array.isArray(rows)||!rows.length||rows.length>s.catalog.length)return null;
    const first=product(rows[0]?.sku);
    if(!first||new Set(rows.map(r=>r?.sku)).size!==rows.length)return null;
    const checks=[];
    for(const row of rows){
      if(!row||product(row.sku)?.category!==first.category)return null;
      const line=reconcile(row.expected,row.actual,row.damaged);
      if(!line||line.qty>room(row.sku))return null;
      checks.push({sku:row.sku,...line});
    }
    const lines=checks.filter(l=>l.qty>0).map(({sku,qty})=>({sku,qty}));
    const ticket=Object.freeze({checks:frozen(checks),lines:frozen(lines)});
    loads.set(ticket,s);
    return ticket;
  }
  function ready(ticket){
    return !!ticket&&sameStore(state(),loads.get(ticket))&&ticket.lines.every(l=>l.qty<=room(l.sku));
  }
  function accept(ticket){
    if(!ready(ticket))return false;
    loads.delete(ticket);
    const lines=ticket.lines.map(({sku,qty})=>{
      const p=product(sku),before=p.available;
      p.available+=qty;
      return {sku,qty,before,after:p.available};
    });
    return record(lines.length?'in':'rejected',lines,{checks:ticket.checks});
  }
  const counted=id=>state().book.find(e=>e.type==='count'&&e.receipt===id);
  function countSheet(category,receipt=0){
    const s=state();
    if(s.role!=='seller'||!valid(receipt,s.serial))return null;
    const entry=receipt?s.book.find(e=>e.id===receipt&&e.type==='in'):null;
    if(receipt&&(!entry||counted(receipt)))return null;
    const items=entry?entry.lines.map(l=>product(l.sku)):s.catalog.filter(p=>p.category===category);
    if(!items.length||items.some(p=>!p||p.category!==category))return null;
    const rows=items.map((p,i)=>({sku:p.sku,before:p.available,picked:p.picked,
      held:p.qty,max:p.available+room(p.sku),received:entry?.lines[i].qty||0}));
    const sheet=Object.freeze({receipt,category,rows:frozen(rows),serial:s.serial});
    sheets.set(sheet,s);
    return sheet;
  }
  function differences(sheet,counts){
    const s=state();
    if(!sheet||!sameStore(s,sheets.get(sheet))||sheet.serial!==s.serial||
       !Array.isArray(counts)||counts.length!==sheet.rows.length)return null;
    const lines=[];
    for(const {sku,before,picked,held,max} of sheet.rows){
      const p=product(sku),n=counts.find(v=>v?.sku===sku)?.qty;
      if(!p||p.available!==before||p.picked!==picked||p.qty!==held||!valid(n,max)||
          n<held||n>p.available+room(sku))return null;
      lines.push({sku,before,picked,qty:n,after:n});
    }
    return lines;
  }
  function commitCount(sheet,counts,reason=''){
    const lines=differences(sheet,counts);
    if(!lines)return false;
    const adjusted=lines.some(l=>l.after!==l.before);
    if(adjusted&&!reasons.includes(reason))return false;
    sheets.delete(sheet);
    for(const l of lines)product(l.sku).available=l.after;
    return record('count',lines,{receipt:sheet.receipt,reason:adjusted?reason:''});
  }
  return {inspect,ready,accept,countSheet,differences,commitCount,counted};
}

// Validate optional history separately from the shopping cart. Older receipts
// contain shelf deltas but have no inspection breakdown.
export function restoreLog(rows,serial,known){
  const entries=[],ids=new Set();
  for(const e of Array.isArray(rows)?rows:[]){
    if(!e||!valid(e.id,serial)||!e.id||ids.has(e.id)||!valid(e.time,8.64e15)||
       !['sale','in','count','rejected'].includes(e.type)||!Array.isArray(e.lines)||
       e.lines.length>known.size||(!e.lines.length&&e.type!=='rejected')||
       new Set(e.lines.map(l=>l?.sku)).size!==e.lines.length||
       !e.lines.every(l=>l&&known.has(l.sku)&&valid(l.before)&&valid(l.after)&&valid(l.qty)&&
         (e.type==='count'?valid(l.picked)&&l.qty===l.after:l.qty>0&&l.after===l.before+(e.type==='in'?l.qty:-l.qty))))continue;
    const result={id:e.id,time:e.time,type:e.type,lines:e.lines};
    if(e.type==='count'){
      if(!valid(e.receipt,e.id-1)||e.reason!==''&&!reasons.includes(e.reason))continue;
      result.reason=e.reason;result.receipt=e.receipt;
    }
    if(e.checks||e.type==='rejected'){
      if(!Array.isArray(e.checks)||!e.checks.length||e.checks.length>known.size||
         new Set(e.checks.map(l=>l?.sku)).size!==e.checks.length)continue;
      const checked=e.checks.map(l=>{
        const r=l&&known.has(l.sku)&&reconcile(l.expected,l.actual,l.damaged);
        return r&&{sku:l.sku,...r};
      });
      if(checked.some(l=>!l)||checked.filter(l=>l.qty).length!==e.lines.length||
          !e.lines.every(l=>checked.some(c=>c.sku===l.sku&&c.qty===l.qty)))continue;
      result.checks=checked;
    }
    ids.add(result.id);entries.push(result);
  }
  return entries;
}
