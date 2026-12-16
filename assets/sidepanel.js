// CHILLMAI main map: the right side panel folds away with a small tab button on its edge, like Google Maps (Claude, Dec 2026).
// Also switchable from the side menu ("แสดงแผงข้อมูลด้านขวา", assets/menu.js). The choice is remembered (localStorage cm-panel).
;(()=>{
const main=document.querySelector('main'),aside=main&&main.querySelector('aside')
if(!aside)return
const KEY='cm-panel',body=document.body,sw=document.getElementById('cm-panel-toggle')
const CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
const btn=Object.assign(document.createElement('button'),{type:'button',className:'cm-fold'})
btn.setAttribute('aria-controls','side-panel');aside.id||(aside.id='side-panel')
main.insertBefore(btn,aside)
const resize=()=>{try{map.resize()}catch(e){}} // `map` is the main map from explore.js
function set(open,save){
 body.classList.toggle('panel-closed',!open)
 const t=open?'ซ่อนแผงข้อมูล':'แสดงแผงข้อมูล'
 btn.innerHTML=CHEV+'<span class="cm-fold-t">'+t+'</span>';btn.title=t;btn.setAttribute('aria-label',t);btn.setAttribute('aria-expanded',String(open))
 sw&&sw.setAttribute('aria-pressed',String(open))
 if(save)try{open?localStorage.removeItem(KEY):localStorage.setItem(KEY,'closed')}catch(e){}
 // the map fills the freed space: resize while the column slides and once more at the end
 const t0=performance.now(),step=()=>{resize();if(performance.now()-t0<320)requestAnimationFrame(step)};requestAnimationFrame(step)
}
let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
set(saved!=='closed',false)
btn.onclick=()=>set(body.classList.contains('panel-closed'),true)
if(sw)sw.onclick=()=>set(body.classList.contains('panel-closed'),true)
// picking a place on the map while the panel is folded opens it again so the details are visible
document.addEventListener('cm:open-panel',()=>set(true,false))
})()
