// Index matches plan3.visitors and assetLoader3.shopperRoles. The four
// names are lettering on shirts, not identities of the anonymous shoppers.
export const manutdKits = [
  {id:0,role:'female',style:'home',name:'CANTONA',number:7,
    red:'#da291c',ink:'#fff6e2',trim:'#181c27',pants:'#253754',accessory:'basket'},
  {id:1,role:'male',style:'retro',name:'BECKHAM',number:7,
    red:'#b31127',ink:'#fff4dd',trim:'#202032',pants:'#22252f',accessory:'trainers'},
  {id:4,role:'linh',style:'away',name:'ROONEY',number:10,
    red:'#f5ebce',ink:'#202e42',trim:'#ae1727',pants:'#425773',accessory:'bottle'},
  {id:3,role:'an',style:'classic',name:'SCHOLES',number:18,
    red:'#bc1b24',ink:'#fff5df',trim:'#f5cc69',pants:'#172b36',accessory:'sling'}
];
export const kitFor = id => manutdKits.find(k=>k.id===id);
