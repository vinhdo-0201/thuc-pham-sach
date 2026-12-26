// Authoritative event times in seconds. A slow frame may cross a marker.
// The simulation owns reservations and sales. Rendering only samples the pose.
export const take={contact:.63,clear:1.15,examine:1.74,above:2.21,release:2.57,end:3.06};
export const till={start:.64,grip:.34,raise:.67,belt:1.13,reader:1.57,scan:1.845,bag:2.38,period:2.48,
  tap:.58,pickup:1.72,leave:2.39};
export const paymentStart=count=>till.start+till.period*count;
export const tillTime=(c,i)=>c.clock-till.start-i*till.period;
export function registerState(c){
  const paid=c.clock-paymentStart(c.items.length);
  const index=Math.max(0,Math.min(c.items.length-1,Math.floor((c.clock-till.start)/till.period)));
  const progress=tillTime(c,index);
  return {paid,index,progress,reading:Math.abs(progress-till.scan)<.14};
}
// The till display and spectator caption show the same running subtotal.
export function scannedAmount(c){
  let sum=0;
  for(let i=0;i<c.scanned;i++)sum+=c.items[i].price;
  return sum;
}
export function activity(c){
  if(c.stage==='browse'){
    const t=c.clock-c.pause;
    return t<0?'Chọn hàng':t<take.contact?'Với tay lấy hàng':!c.chosen?'Xem hàng':
      !c.hand&&t<take.release?'Xem kệ':t<take.examine?'Xem sản phẩm':t<take.release?'Đặt vào giỏ':'Đã cho vào giỏ';
  }
  if(c.stage==='pay'){
    const {paid,progress}=registerState(c);
    return paid>=1?'Nhận túi':paid>=0?'Thanh toán':progress<till.belt?'Đặt lên băng chuyền':
      progress<till.scan+.15?'Quét mã':'Đóng túi';
  }
  return ({stroll:'Dạo trước cửa hàng',shop:'Đến quầy',align:'Chọn hàng',enter:'Vào cửa',approach:'Đến quầy thanh toán',queue:'Xếp hàng',depart:'Đã thanh toán',
    exit:'Ra cửa trước',outside:'Rời siêu thị'})[c.stage]||'Đi mua sắm';
}
