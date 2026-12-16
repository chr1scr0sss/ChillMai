// CHILLMAI database helper (Claude, Dec 2026). A small fetch-based client for Supabase, so the site needs no build step.
// Settings: assets/sb-config.js. Database tables and rules: supabase/schema.sql.
//   CMDB.ok                      true once url + anonKey are filled in
//   CMDB.rpc(name,args)          call a public database function (register_volunteer, check_in, …)
//   CMDB.get(table,query)        team only: rows, e.g. get('cm_events','order=starts_at.desc')
//   CMDB.insert/patch/remove     team only
//   CMDB.signIn(email,pw), CMDB.signOut(), CMDB.user()   team sign-in (Supabase Auth, email + password)
// Also small shared helpers: CMDB.esc, CMDB.fmtDate, CMDB.notConfigured(el), CMDB.qrSvg(text).
;(()=>{
const C=window.CM_SUPABASE||{},base=(C.url||'').replace(/\/+$/,''),key=C.anonKey||''
const SKEY='cm-sb-session'
let session=null
try{session=JSON.parse(localStorage.getItem(SKEY)||'null')}catch(e){}
const save=s=>{session=s;try{s?localStorage.setItem(SKEY,JSON.stringify(s)):localStorage.removeItem(SKEY)}catch(e){}}

// Thai messages for errors people may see
function nice(msg,status){
 if(!msg)return 'เกิดข้อผิดพลาด ('+status+')'
 if(/Failed to fetch|NetworkError|Load failed/i.test(msg))return 'เชื่อมต่อฐานข้อมูลไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'
 if(/Invalid login credentials/i.test(msg))return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
 if(/JWT expired/i.test(msg))return 'หมดเวลาเข้าสู่ระบบ กรุณาเข้าสู่ระบบใหม่'
 if(/violates check constraint/i.test(msg))return 'ข้อมูลบางช่องไม่ถูกต้องหรือยาวเกินไป'
 if(/permission denied|row-level security/i.test(msg))return 'บัญชีนี้ยังไม่มีสิทธิ์ทีมงาน (ต้องเพิ่มในตาราง cm_staff)'
 return msg
}
async function refresh(){
 if(!session?.refresh_token)return
 const r=await fetch(base+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})})
 if(r.ok)save(await r.json());else save(null)
}
// a signed-in team member sends their own token; visitors send only the key. New-style keys (sb_publishable_…)
// are not JWTs and must not go in the Authorization header; old-style anon keys (eyJ…) still may.
async function auth(){
 if(session&&session.expires_at&&session.expires_at*1000<Date.now()+60e3)await refresh()
 const t=session?.access_token||(key.startsWith('eyJ')?key:'')
 return t?{Authorization:'Bearer '+t}:{}
}
async function req(path,opt={},retry=true){
 if(!base||!key)throw new Error('ยังไม่ได้ตั้งค่าฐานข้อมูล (assets/sb-config.js)')
 let r
 try{r=await fetch(base+path,{...opt,headers:{apikey:key,...await auth(),'Content-Type':'application/json',...(opt.headers||{})}})}
 catch(e){throw new Error(nice(e.message))}
 const txt=await r.text(),body=txt?JSON.parse(txt):null
 if(r.status===401&&retry&&session){await refresh();return req(path,opt,false)}
 if(!r.ok)throw new Error(nice(body&&(body.message||body.error_description||body.msg||body.error),r.status))
 return body
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const TZ={timeZone:'Asia/Bangkok'}
window.CMDB={
 ok:!!(base&&key),
 rpc:(name,args={})=>req('/rest/v1/rpc/'+name,{method:'POST',body:JSON.stringify(args)}),
 get:(t,q='')=>req('/rest/v1/'+t+'?'+q),
 insert:(t,row)=>req('/rest/v1/'+t,{method:'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(row)}),
 patch:(t,q,row)=>req('/rest/v1/'+t+'?'+q,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(row)}),
 remove:(t,q)=>req('/rest/v1/'+t+'?'+q,{method:'DELETE'}),
 async signIn(email,password){save(null);save(await req('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})},false));return session.user},
 async signOut(){try{await req('/auth/v1/logout',{method:'POST'},false)}catch(e){}save(null)},
 user:()=>session?.user||null,
 esc,
 fmtDate:(d,o={dateStyle:'long'})=>new Date(d).toLocaleString('th-TH',{...TZ,...o}),
 fmtTime:d=>new Date(d).toLocaleTimeString('th-TH',{...TZ,hour:'2-digit',minute:'2-digit'}),
 hours:h=>(+h).toLocaleString('th-TH',{maximumFractionDigits:1}),
 notConfigured(el){el.innerHTML='<div class="fm-note warn"><b>ยังไม่ได้เชื่อมฐานข้อมูล</b><p>ทีมงานต้องใส่ค่า Supabase ในไฟล์ <code>assets/sb-config.js</code> ก่อน ดูขั้นตอนใน <code>supabase/README.md</code></p></div>'},
 // QR code as inline SVG (needs assets/qrcode.js)
 qrSvg(text,cell=4){const q=qrcode(0,'M');q.addData(unescape(encodeURIComponent(text)));q.make();return q.createSvgTag({cellSize:cell,margin:2,scalable:true})},
 // absolute link to another page of this site, e.g. link('checkin.html?e=AB12CD')
 link:p=>new URL(p,location.href).href
}
})()
