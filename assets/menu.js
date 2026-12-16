// CHILLMAI side menu (Claude, Dec 2026). Replaces the page links at the top right of every page with a ☰ button that opens
// a vertical menu sliding in from the left (like Google Maps). Holds the page links, the light/dark switch (assets/theme.js
// puts its button into #cm-theme-slot), the "show side panel" switch on the main map, and the page's download link.
// Load right after the <header>, before assets/theme.js.
;(()=>{
const header=document.querySelector('header')
if(!header)return
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'
const I={
 menu:svg('<path d="M4 6h16M4 12h16M4 18h16"/>'),
 x:svg('<path d="M18 6 6 18M6 6l12 12"/>'),
 map:svg('<path d="M14.1 5.1 9.9 3 3.6 5.2A1 1 0 0 0 3 6.1v13.4a.5.5 0 0 0 .7.5L9.9 18l4.2 2.1 6.3-2.2a1 1 0 0 0 .6-.9V3.6a.5.5 0 0 0-.7-.5Z"/><path d="M9.9 3v15M14.1 5.1V21"/>'),
 live:svg('<path d="M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/><path d="M12 17h.01"/><path d="M18 5.5a5 5 0 0 1 0 7M20.5 3a8.5 8.5 0 0 1 0 12"/>'),
 season:svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>'),
 leaf:svg('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.2-6"/>'),
 bike:svg('<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>'),
 download:svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
 panel:svg('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/>'),
 heart:svg('<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'),
 upload:svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>'),
 lock:svg('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>')
}
const PAGES=[['index.html','แผนที่หลัก','map'],['index.html#live','เรียลไทม์','live'],['atlas-2016.html','รายฤดู','season'],['heat-report.html','NDVI / NDBI','leaf'],['routes.html','เส้นทางปั่น','bike']]
// pages for taking part (public, no passcode) and the team's back office
const JOIN=[['volunteer.html','สมัครจิตอาสา','heart'],['routes-submit.html','ส่งเส้นทางปั่นของคุณ','upload'],['admin.html','หลังบ้านทีมงาน','lock']]
const here=(location.pathname.split('/').pop()||'index.html')
const isMain=here==='index.html'
// the page's own download link (CSV / GeoJSON) moves into the menu; every other header link is replaced by PAGES
const dl=header.querySelector('a[download]')
const dlText=dl&&(dl.title||(/^ดาวน์โหลด/.test(dl.textContent.trim())?'':'ดาวน์โหลด ')+dl.textContent.trim())
for(const a of [...header.querySelectorAll('nav, :scope>a')])if(!a.querySelector('img'))a.remove()

const open=Object.assign(document.createElement('button'),{type:'button',className:'cm-menu-btn',innerHTML:I.menu,title:'เมนู'})
open.setAttribute('aria-label','เปิดเมนู');open.setAttribute('aria-expanded','false');open.setAttribute('aria-controls','cm-drawer')
header.prepend(open)

const scrim=Object.assign(document.createElement('div'),{className:'cm-scrim',hidden:true})
const d=Object.assign(document.createElement('div'),{id:'cm-drawer',className:'cm-drawer',hidden:true})
d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','เมนู')
const row=(href,label,icon,cur)=>'<a class="cm-row" href="'+href+'"'+(cur?' aria-current="page"':'')+'>'+I[icon]+'<span>'+label+'</span></a>'
d.innerHTML='<div class="cm-drawer-top"><img src="assets/chillmai.png" alt="CHILLMAI"><button type="button" class="cm-close" aria-label="ปิดเมนู" title="ปิดเมนู">'+I.x+'</button></div>'
 +'<div class="cm-group">'+PAGES.map(([h,l,i])=>row(h,l,i,h===here&&!(isMain&&h==='index.html'&&location.hash==='#live'))).join('')+'</div>'
 +'<div class="cm-group">'+JOIN.map(([h,l,i])=>row(h,l,i,h===here)).join('')+'</div>'
 +'<div class="cm-group" id="cm-theme-slot">'+(isMain?'<button type="button" class="cm-row cm-toggle" id="cm-panel-toggle" aria-pressed="true">'+I.panel+'<span>แสดงแผงข้อมูลด้านขวา</span><i class="cm-switch" aria-hidden="true"></i></button>':'')+'</div>'
 +(dl?'<div class="cm-group cm-dl">'+row(dl.getAttribute('href'),dlText,'download')+'</div>':'')
 +'<small class="cm-foot">CHILLMAI · สำรวจความร้อนเชียงใหม่</small>'
if(dl)d.querySelector('.cm-dl a').setAttribute('download','')
document.body.append(scrim,d)

let last=null
function show(on){
 if(on){last=document.activeElement;scrim.hidden=d.hidden=false;requestAnimationFrame(()=>document.body.classList.add('cm-menu-open'));d.querySelector('.cm-close').focus()}
 else{document.body.classList.remove('cm-menu-open');setTimeout(()=>{if(!document.body.classList.contains('cm-menu-open'))scrim.hidden=d.hidden=true},220);(last||open).focus?.()}
 open.setAttribute('aria-expanded',String(on))
}
open.onclick=()=>show(true)
scrim.onclick=()=>show(false)
d.querySelector('.cm-close').onclick=()=>show(false)
addEventListener('keydown',e=>{
 if(!document.body.classList.contains('cm-menu-open'))return
 if(e.key==='Escape')show(false)
 if(e.key==='Tab'){const f=[...d.querySelectorAll('a,button')].filter(x=>x.offsetParent);const a=f[0],b=f[f.length-1]
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}})
// on the main map, "แผนที่หลัก" and "เรียลไทม์" switch mode in place instead of reloading
if(isMain)for(const a of d.querySelectorAll('a[href^="index.html"]'))a.onclick=e=>{
 e.preventDefault();show(false)
 const live=a.getAttribute('href').endsWith('#live'),btn=document.querySelector(live?'.modes .lv-mode':'.modes button[data-m="0"]')
 history.replaceState(null,'',live?'#live':location.pathname+location.search)
 for(const x of d.querySelectorAll('a[href^="index.html"]'))x.toggleAttribute('aria-current',x===a)
 btn&&!btn.classList.contains('on')&&btn.click()}
window.CMMenu={close:()=>show(false)}
})()
