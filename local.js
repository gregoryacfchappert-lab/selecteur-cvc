/* Version autonome : remplace les services de claude.ai par un stockage local du navigateur (IndexedDB).
   Affaires, gammes ajoutées, favoris, réglages, photos et travail en cours restent sur cet appareil et ce navigateur. */
if(!window.claude){(()=>{
  const open=()=>new Promise((ok,ko)=>{const r=indexedDB.open('selecteur-cvc',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
  const dbp=open();
  const tx=async(mode,fn)=>{const d=await dbp;return new Promise((ok,ko)=>{const t=d.transaction('kv',mode),s=t.objectStore('kv'),r=fn(s);t.oncomplete=()=>ok(r?.result);t.onerror=()=>ko(t.error)})};
  const all=async()=>{const d=await dbp;return new Promise((ok,ko)=>{const out={},c=d.transaction('kv').objectStore('kv').openCursor();c.onsuccess=()=>{const k=c.result;if(k){out[k.key]=k.value;k.continue()}else ok(out)};c.onerror=()=>ko(c.error)})};
  let cache=null;const subs={};
  const load=async()=>{if(!cache){try{cache=await all()}catch(e){cache={}}}return cache};
  const coll=p=>p.split('/')[0];
  const snap=c=>({docs:Object.keys(cache).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>structuredClone(cache[k])}))});
  const emit=c=>(subs[c]||[]).forEach(f=>{try{f(snap(c))}catch(e){console.error(e)}});
  const put=async(p,v)=>{cache[p]=v;emit(coll(p));await tx('readwrite',s=>s.put(v,p))};
  const db={
    doc:p=>({
      set:v=>put(p,structuredClone(v)),
      update:v=>{if(!(p in cache))return Promise.reject(new Error('document absent'));return put(p,{...cache[p],...structuredClone(v)})},
      delete:async()=>{delete cache[p];emit(coll(p));await tx('readwrite',s=>s.delete(p))},
      get:async()=>({exists:p in cache,data:()=>structuredClone(cache[p])})
    }),
    collection:c=>({onSnapshot(f){(subs[c]||=[]).push(f);f(snap(c));return()=>{subs[c]=subs[c].filter(x=>x!==f)}}})
  };
  const blobToData=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ko(r.error);r.readAsDataURL(b)});
  const assets={upload:async b=>({id:'loc-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7),url:await blobToData(b)}),delete:async()=>{}};
  let getS=null;
  const saveNow=()=>{if(!getS)return;try{const v=JSON.parse(JSON.stringify(getS()));tx('readwrite',s=>s.put(v,'_session/etat')).catch(()=>{})}catch(e){}};
  addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNow()});
  addEventListener('pagehide',saveNow);
  setInterval(saveNow,15000);
  let deb=0;const soon=()=>{clearTimeout(deb);deb=setTimeout(saveNow,1000)};
  ['input','change','click','pointerup'].forEach(e=>addEventListener(e,soon,true));
  window.claude={
    use:async n=>{if(n==='db'){await load();return db}if(n==='assets')return assets;return null},
    hot:{
      snapshot:f=>{getS=f},
      ready:cb=>{load().then(c=>{const v=c['_session/etat'];cb(v?{...v}:{})},()=>cb({}))}
    }
  };
})()}
