// CHILLMAI passcode screen (Claude, Dec 2026). Load it first in each page's <head>, before anything else draws.
// It hides the page until the visitor types the passcode, then remembers this browser (localStorage cm-pass).
// Only a SHA-256 hash of the passcode lives here. This keeps casual visitors out of the site link; it is not real
// security: the repository is public, so the code and data files can still be read on GitHub or fetched directly.
// To change the passcode, put the hex SHA-256 of "chillmai:" + new passcode in HASH (e.g. `printf 'chillmai:%s' NEW | shasum -a 256`).
;(()=>{
const HASH='f4836a61d4c64fbdd5338f787850a6d24985294ead208ab77fb977dcfc30ed31'
const KEY='cm-pass'
const root=document.documentElement
const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('chillmai:'+s)))].map(b=>b.toString(16).padStart(2,'0')).join('')
try{if(localStorage.getItem(KEY)===HASH)return}catch(e){}
root.classList.add('cm-locked')
const css=document.createElement('style')
css.textContent=`html.cm-locked body>*:not(#cm-gate){visibility:hidden!important}
#cm-gate{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#f4f7f6;font-family:"IBM Plex Sans Thai",system-ui,sans-serif}
html.dark #cm-gate{background:#0f1716;color:#e8efed}
#cm-gate form{display:grid;gap:14px;width:min(320px,86vw);padding:28px;border-radius:18px;background:#fff;box-shadow:0 10px 40px #0002;text-align:center}
html.dark #cm-gate form{background:#18221f}
#cm-gate img{width:160px;margin:0 auto 4px}
#cm-gate input{font:inherit;font-size:16px;padding:11px 14px;border:1px solid #c9d6d2;border-radius:10px;text-align:center;background:transparent;color:inherit}
#cm-gate button{font:inherit;font-weight:600;padding:11px;border:0;border-radius:10px;background:#0e5c63;color:#fff;cursor:pointer}
#cm-gate small{min-height:1.2em;color:#c0392b}`
document.head.appendChild(css)
const show=()=>{
  const g=document.createElement('div');g.id='cm-gate'
  g.innerHTML='<form><img src="assets/chillmai.png" alt="CHILLMAI"><b>ใส่รหัสผ่านเพื่อเข้าชม</b><input type="password" autocomplete="current-password" aria-label="รหัสผ่าน" autofocus><button>เข้าสู่เว็บ</button><small></small></form>'
  document.body.prepend(g)
  const f=g.querySelector('form'),i=g.querySelector('input'),m=g.querySelector('small')
  f.onsubmit=async e=>{e.preventDefault()
    if(await sha(i.value)===HASH){try{localStorage.setItem(KEY,HASH)}catch(e){}
      g.remove();root.classList.remove('cm-locked')}
    else{m.textContent='รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง';i.select()}}
  i.focus()}
document.body?show():document.addEventListener('DOMContentLoaded',show)
})()
