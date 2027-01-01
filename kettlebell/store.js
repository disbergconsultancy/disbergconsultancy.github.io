// The training log, kept on this device only (localStorage). Nothing is sent anywhere.
// One JSON object: { id: session }. Calls throw when the browser refuses to store.
window.Store=(()=>{
 const KEY='abc-log-sessions-v1';let tell=()=>{};
 const read=()=>{const t=localStorage.getItem(KEY);return t?JSON.parse(t):{}};
 const write=o=>{localStorage.setItem(KEY,JSON.stringify(o));tell(list())};
 const list=()=>Object.entries(read()).map(([id,data])=>({id,data})).sort((a,b)=>a.data.at<b.data.at?1:-1);
 const ok=s=>s&&typeof s==='object'&&!isNaN(new Date(s.at))&&(s.abc||Array.isArray(s.ex)&&s.ex.length);
 addEventListener('storage',e=>{if(e.key===KEY)tell(list())});
 return{
  list,
  set(id,s){const o=read();o[id]=s;write(o)},
  remove(id){const o=read();delete o[id];write(o)},
  change(f){tell=f},
  backup:()=>JSON.stringify({app:'abc-kettlebell-log',version:1,saved:new Date().toISOString(),sessions:read()},null,1),
  // Adds the sessions of a backup that are not here yet. Those already here are left as they are.
  restore(text){
   const b=JSON.parse(text);if(b?.app!=='abc-kettlebell-log'||!b.sessions||typeof b.sessions!=='object')throw new Error('not a backup');
   const o=read();let n=0;for(const [id,s] of Object.entries(b.sessions))if(!Object.hasOwn(o,id)&&/^[\w-]{1,40}$/.test(id)&&ok(s)){o[id]=s;n++}
   if(n)write(o);return n;
  }
 };
})();
