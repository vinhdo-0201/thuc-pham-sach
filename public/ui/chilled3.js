// One independent stock list per cabinet, from the back wall towards the entrance.
// Each row is a SKU, name, unit, VND price, package and label colour.
export const cabinets=[
  ['soda','Nước ngọt',-1,'#b63238',[
    ['COLA-LON','Cola','lon 330 ml',11000,'can','bc2035'],
    ['CHANH-GA','Chanh ga','lon 330 ml',11000,'can','087c58'],
    ['SODA-CAM','Soda cam','lon 330 ml',12000,'can','ea6616'],
    ['SODA-NHO','Soda nho','lon 330 ml',12000,'can','663aae']]],
  ['fizz','Soda chai',1,'#d15727',[
    ['COLA-CHAI','Cola ít đường','chai 500 ml',15000,'bottle','9d2130'],
    ['SODA-DAO','Soda đào','chai 450 ml',14000,'bottle','db5774'],
    ['SODA-DUA','Soda dứa','chai 450 ml',14000,'bottle','d89910'],
    ['SODA-VAI','Soda vải','chai 450 ml',16000,'bottle','ad3d70']]],
  ['juice','Nước ép',-1,'#bc6018',[
    ['EP-CAM','Nước ép cam','chai 330 ml',22000,'bottle','f08616'],
    ['EP-OI','Nước ép ổi','chai 330 ml',19000,'bottle','60983d'],
    ['EP-DUA','Nước ép dứa','chai 330 ml',18000,'bottle','edaa1f'],
    ['EP-DAU','Nước ép dâu','chai 330 ml',24000,'bottle','e04458']]],
  ['tea','Trà lạnh',1,'#43774b',[
    ['TRA-DAO','Trà đào','lon 320 ml',13000,'can','d46c39'],
    ['TRA-VAI','Trà vải','lon 320 ml',13000,'can','be5462'],
    ['TRA-CHANH','Trà chanh','chai 450 ml',14000,'bottle','81a627'],
    ['TRA-OLONG','Trà ô long','chai 450 ml',15000,'bottle','8c5034']]],
  ['dairy','Sữa tươi',-1,'#297da2',[
    ['SUA-TUOI','Sữa tươi','chai 450 ml',23000,'bottle','479bd5'],
    ['SUA-IT-DUONG','Sữa ít đường','chai 450 ml',23000,'bottle','27a692'],
    ['SUA-KHONG-DUONG','Sữa không đường','chai 450 ml',23000,'bottle','3865a4'],
    ['SUA-CACAO','Sữa cacao','chai 330 ml',18000,'bottle','97563b']]],
  ['yogurt','Sữa chua',1,'#3163a1',[
    ['SC-DAU','Sữa chua dâu','chai 180 ml',12000,'bottle','da567e'],
    ['SC-CAM','Sữa chua cam','chai 180 ml',12000,'bottle','ef8d1a'],
    ['SC-VIET-QUAT','Sữa chua việt quất','chai 180 ml',15000,'bottle','7257ac'],
    ['SC-MEN-SONG','Sữa chua men sống','chai 180 ml',13000,'bottle','2d8495']]],
  ['milk','Sữa hộp',-1,'#b14176',[
    ['SUA-DAU-TAY','Sữa dâu','hộp 180 ml',9000,'box','ed82a3'],
    ['SUA-CHUOI','Sữa chuối','hộp 180 ml',9000,'box','dfb728'],
    ['SUA-VANI','Sữa vani','hộp 180 ml',9500,'box','5693c6'],
    ['SUA-LUA-MACH','Sữa lúa mạch','hộp 180 ml',11000,'box','198455']]],
  ['nut','Sữa hạt',1,'#35776c',[
    ['SUA-DAU-LON','Sữa đậu','lon 320 ml',12000,'can','549449'],
    ['SUA-GAO','Sữa gạo','lon 320 ml',13000,'can','5885af'],
    ['SUA-HAT-SEN','Sữa hạt sen','chai 330 ml',19000,'bottle','b27737'],
    ['SUA-YEN-MACH','Sữa yến mạch','chai 330 ml',21000,'bottle','b2995b']]]
].map(([id,name,side,color,rows],i)=>({
  id,name,side,color,rows,z:[-5.015,.475,6.095,11.585][i>>1]
}));

// Same slot geometry for stock changes, customer grips and drawing.
export const shelfLevels=[.728,1.056,1.384];
export const facings=6, capacity=facings*shelfLevels.length;
export function chilledSlot(door,min){
  const row=Math.floor((min-1)/facings),column=(min-1)%facings;
  return {row,x:(door-1.5)*1.17+(column-2.5)*.16,y:shelfLevels[row],z:.447};
}
