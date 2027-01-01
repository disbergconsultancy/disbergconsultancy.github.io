// The training log, kept on this device only (localStorage). Nothing is sent anywhere.
// Two JSON objects: sessions as { id: session }, daily goals as { "2027-01-31": { water, stretch, goal } }. Calls throw when the browser refuses to store.
window.Store=(()=>{
 const KEY='abc-log-sessions-v1', DAYS='abc-log-days-v1';let tell=()=>{};
 const read=(k=KEY)=>{const t=localStorage.getItem(k);return t?JSON.parse(t):{}};
 const write=o=>{localStorage.setItem(KEY,JSON.stringify(o));tell(list())};
 const list=()=>Object.entries(read()).map(([id,data])=>({id,data})).sort((a,b)=>a.data.at<b.data.at?1:-1);
 const ok=s=>s&&typeof s==='object'&&!isNaN(new Date(s.at))&&(s.abc||Array.isArray(s.ex)&&s.ex.length);
 const writeDays=o=>{localStorage.setItem(DAYS,JSON.stringify(o));tell(null,o)};
 addEventListener('storage',e=>{if(e.key===KEY)tell(list());if(e.key===DAYS)tell(null,read(DAYS))});
 return{
  list,
  set(id,s){const o=read();o[id]=s;write(o)},
  remove(id){const o=read();delete o[id];write(o)},
  days:()=>read(DAYS),
  setDay(k,d){const o=read(DAYS);o[k]=d;writeDays(o)},
  change(f){tell=f},
  backup:()=>JSON.stringify({app:'abc-kettlebell-log',version:2,saved:new Date().toISOString(),sessions:read(),days:read(DAYS)},null,1),
  // Adds what a backup has and this device does not. Sessions already here are left as they are;
  // for a day that is in both, the higher water count and a done stretch win.
  restore(text){
   const b=JSON.parse(text);if(b?.app!=='abc-kettlebell-log'||!b.sessions||typeof b.sessions!=='object')throw new Error('not a backup');
   const o=read();let n=0;for(const [id,s] of Object.entries(b.sessions))if(!Object.hasOwn(o,id)&&/^[\w-]{1,40}$/.test(id)&&ok(s)){o[id]=s;n++}
   const g=read(DAYS),num=v=>Math.min(99,Math.max(0,Math.round(+v)||0));let m=0;
   for(const [k,d] of Object.entries(b.days||{})){
    if(!/^\d{4}-\d\d-\d\d$/.test(k)||!d||typeof d!=='object')continue;
    const h=g[k],x={water:Math.max(num(d.water),h?.water||0),stretch:!!(d.stretch||h?.stretch),goal:h?.goal||num(d.goal)||8};
    if(!h||h.water!==x.water||h.stretch!==x.stretch){g[k]=x;m++}
   }
   if(n)write(o);if(m)writeDays(g);return{sessions:n,days:m};
  }
 };
})();
