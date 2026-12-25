// This library belongs to this browser. The simulated staff role does not
// authenticate a user to the shop server or grant write access to Pages.
const types={tv:/\.(mp4|m4v|webm)$/i,music:/\.mp3$/i};
const valid=(kind,file)=>Object.hasOwn(types,kind)&&file instanceof Blob&&file.size>0&&
  typeof file.name==='string'&&!/^[.]|[\/\\\x00-\x1f]/.test(file.name)&&types[kind].test(file.name);
const key=(kind,name)=>kind+'/'+name;

// Store native File objects. No base64 conversion or full-file read before playback.
export function deviceStore(){
  let connection;
  function open(){
    return connection??=new Promise((resolve,reject)=>{
      const req=indexedDB.open('thuc-pham-sach-3d-media',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('files');
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        db.onversionchange=()=>{db.close();connection=null};
        resolve(db);
      };
    });
  }
  async function transaction(mode,run){
    const db=await open();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('files',mode);
      tx.onabort=()=>reject(tx.error);
      const result=run(tx.objectStore('files'));
      tx.oncomplete=()=>resolve(result?.result);
    });
  }
  return {
    read:()=>transaction('readonly',store=>store.getAll()),
    put:rows=>transaction('readwrite',store=>{
      for(const row of rows)store.put(row,key(row.kind,row.file.name));
    }),
    remove:(kind,name)=>transaction('readwrite',store=>store.delete(key(kind,name))),
    close(){connection?.then(db=>db.close(),()=>{})}
  };
}

export function createDeviceMedia(staff,update,notify,store=deviceStore()){
  let closed=false;
  const channels={tv:[],music:[]};
  const changed=new Set();
  const revoke=item=>URL.revokeObjectURL(item.url);
  function item(file){
    return {name:file.name,url:URL.createObjectURL(file),local:true};
  }
  async function restore(){
    try{
      const rows=await store.read();
      if(closed)return;
      rows.sort((a,b)=>b.time-a.time||a.order-b.order);
      for(const kind of Object.keys(channels)){
        const saved=rows.filter(r=>kind===r.kind&&valid(kind,r.file)&&!changed.has(key(kind,r.file.name)));
        if(!saved.length)continue;
        channels[kind].push(...saved.map(r=>item(r.file)));
        update(kind,channels[kind]);
      }
    }catch{
      if(!closed)notify('Trình duyệt chặn lưu trữ. Tệp mới chỉ phát trong lần mở này.');
    }
  }
  function add(kind,files){
    if(closed||!staff()||!Object.hasOwn(channels,kind)||!files.length)return;
    const unique=new Map();
    for(const file of files)if(valid(kind,file))unique.set(file.name,file);
    if(!unique.size){
      notify(kind==='tv'?'Hãy chọn video MP4, M4V hoặc WebM có dữ liệu.':'Hãy chọn tệp MP3 có dữ liệu.');
      return;
    }
    const time=Date.now(),rows=[...unique.values()].map((file,order)=>({kind,file,time,order}));
    const old=channels[kind].filter(e=>unique.has(e.name));
    for(const name of unique.keys())changed.add(key(kind,name));
    channels[kind]=[...rows.map(r=>item(r.file)),...channels[kind].filter(e=>!unique.has(e.name))];
    // Start in the file-picker gesture, even when storage is slow or unavailable.
    update(kind,channels[kind],true);
    old.forEach(revoke);
    const skipped=files.length-rows.length;
    notify('Đã thêm '+rows.length+' tệp.'+(skipped?' Bỏ qua '+skipped+' tệp trùng, rỗng hoặc sai định dạng.':''));
    store.put(rows).catch(()=>{
      if(!closed)notify('Đang phát tạm. Không thể lưu tệp, hãy kiểm tra dung lượng trên máy.');
    });
  }
  function remove(kind,entry){
    if(closed||!staff()||!channels[kind]?.includes(entry))return;
    changed.add(key(kind,entry.name));
    channels[kind]=channels[kind].filter(e=>e!==entry);
    update(kind,channels[kind]);
    revoke(entry);
    notify('Đã gỡ tệp khỏi danh sách trên máy này.');
    store.remove(kind,entry.name).catch(()=>{
      if(!closed)notify('Đã gỡ trong phiên này. Trình duyệt không cho cập nhật bộ nhớ.');
    });
  }
  return {add,remove,restore,dispose(){
    closed=true;
    for(const list of Object.values(channels))list.forEach(revoke);
    store.close();
  }};
}
