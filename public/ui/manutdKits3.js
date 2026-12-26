// Index matches plan3.visitors and assetLoader3.shopperRoles. The
// names are lettering on shirts, not identities of the anonymous shoppers.
export const manutdKits = [
  {id:0,role:'female',style:'home',name:'CANTONA',number:7,
    red:'#da291c',ink:'#fff6e2',trim:'#181c27',pants:'#253754',accessory:'basket'},
  {id:1,role:'male',style:'retro',name:'BECKHAM',number:7,
    red:'#b31127',ink:'#fff4dd',trim:'#202032',pants:'#22252f',accessory:'trainers'},
  {id:4,role:'linh',style:'away',name:'ROONEY',number:10,
    red:'#f5ebce',ink:'#202e42',trim:'#ae1727',pants:'#425773',accessory:'bottle'},
  {id:3,role:'an',style:'classic',name:'SCHOLES',number:18,
    red:'#bc1b24',ink:'#fff5df',trim:'#f5cc69',pants:'#172b36',accessory:'sling'},
  {id:5,role:'minh',style:'night',name:'RONALDO',number:7,
    red:'#161d2c',ink:'#ffe5a2',trim:'#dca94d',pants:'#191b26',accessory:'trainers'},
  {id:7,role:'khoa',style:'treble',name:'GIGGS',number:11,
    red:'#e31833',ink:'#fffbee',trim:'#121c28',pants:'#f0e9d7',accessory:'basket'},
  {id:9,role:'minh',style:'halves',name:'KEANE',number:16,
    red:'#07553f',ink:'#fff7d8',trim:'#f6c54b',pants:'#223835',accessory:'bottle'},
  {id:10,role:'mai',style:'ice',name:'PARK',number:13,
    red:'#fcf6e6',ink:'#192f57',trim:'#13569c',pants:'#183c69',accessory:'basket'},
  {id:11,role:'khoa',style:'wine',name:'VIDIĆ',number:15,
    red:'#970723',ink:'#fff3d3',trim:'#efb145',pants:'#1c202b',accessory:'trainers'},
  {id:12,role:'vy',style:'royal',name:'FERDINAND',number:5,
    red:'#143e94',ink:'#fffceb',trim:'#eb3642',pants:'#1a275d',accessory:'basket'}
];
export const kitFor = id => manutdKits.find(k=>k.id===id);
