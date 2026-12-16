// CHILLMAI main map extras (Claude, Dec 2026). Uses `map`, `B`, `areas`, `$` from explore.js.
// 1. Fog outside the study area so the map edge fades into the background instead of stopping at a hard line.
// 2. Cycling routes layer (button with the bike icon): routes people already ride (purple) and routes the satellite
//    heat map says need measuring (yellow), grouped by the area menu. Data: data/routes/routes.geojson (scripts/cycling-routes).
;(()=>{
const RIDE={pop:'#7b3fe4',popDark:'#b48cff',sug:'#ffc83d',edge:'#ffffff',ink:'#2a1457'}
const AREA_KEYS=[null,'old','cmu','ck'] // same order as the area menu
const dark=()=>document.documentElement.classList.contains('dark')
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)

// ---------- fog ----------
// Rings around the study box, each a little more opaque in the map background colour, out to the edge of the pannable area.
const box=d=>[[B.w-d*1.0,B.s-d*.85],[B.e+d*1.0,B.s-d*.85],[B.e+d*1.0,B.n+d*.85],[B.w-d*1.0,B.n+d*.85],[B.w-d*1.0,B.s-d*.85]]
function fogData(){
 // the data images fade out over the last ~900 m inside the box themselves (explore.js soft()); the fog starts at the box
 // edge and thickens to solid ~1.9 km outside, so roads outside the study area dim gradually too
 const f=[],N=40,MAX=.018,IN=0
 for(let k=0;k<N;k++){const a=IN+(MAX-IN)*k/N,b=IN+(MAX-IN)*(k+1)/N
  f.push({type:'Feature',properties:{o:Math.pow((k+.5)/N,.6)},geometry:{type:'Polygon',coordinates:[box(b),box(a).slice().reverse()]}})}
 f.push({type:'Feature',properties:{o:1},geometry:{type:'Polygon',coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]],box(MAX).slice().reverse()]}})
 return {type:'FeatureCollection',features:f}
}
const bg=()=>dark()?'#0e1d22':'#dfe6e2'
function fogTheme(){
 if(!map.getLayer('fog'))return
 map.setPaintProperty('fog','fill-color',bg())
 try{map.setSky({'sky-color':bg(),'horizon-color':bg(),'fog-color':bg(),'sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.35,'atmosphere-blend':0})}catch(e){}
}

// ---------- routes ----------
let DATA=null,on=false,shown=new Set(),pins=[],showHot=true,showCool=true
const pop=new maplibregl.Popup({closeButton:true,maxWidth:'280px',className:'tap'})
const area=()=>AREA_KEYS[$('area').selectedIndex]
const inArea=p=>!area()||(p.areas||[]).includes(area())
function addLayers(){
 map.addSource('fog',{type:'geojson',data:fogData()})
 map.addLayer({id:'fog',type:'fill',source:'fog',paint:{'fill-color':bg(),'fill-opacity':['get','o'],'fill-antialias':false}},'focus-fill')
 if(map.getLayer('outline'))map.setPaintProperty('outline','line-opacity',.8) // the true edge of the study area stays visible
 fogTheme()
 map.addSource('rides',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
 const lw=(a,b)=>['interpolate',['linear'],['zoom'],12,a,17,b]
 const L=(id,kind,paint,layout={})=>map.addLayer({id,type:kind==='coolref'?'circle':'line',source:'rides',filter:['==',['get','kind'],kind],
  layout:{visibility:'none',...(kind==='coolref'?{}:{'line-join':'round','line-cap':'round'}),...layout},paint})
 L('ride-pop-case','popular',{'line-color':RIDE.edge,'line-width':lw(5,12),'line-opacity':.95})
 L('ride-pop','popular',{'line-color':RIDE.pop,'line-width':lw(3,7)})
 L('ride-sug-case','suggested',{'line-color':RIDE.ink,'line-width':lw(6,13),'line-opacity':.85})
 L('ride-sug','suggested',{'line-color':RIDE.sug,'line-width':lw(3.2,7.5),'line-dasharray':[2,1.1]})
 L('ride-cool','coolref',{'circle-radius':lw(6,11),'circle-color':RIDE.edge,'circle-stroke-color':RIDE.pop,'circle-stroke-width':3})
 for(const l of ['ride-pop','ride-sug','ride-cool']){
  map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',l,()=>map.getCanvas().style.cursor='')
  map.on('click',l,e=>{pop.setLngLat(e.lngLat).setHTML(popHTML(e.features[0].properties)).addTo(map)})}
 rideTheme()
}
function rideTheme(){if(!map.getLayer('ride-pop'))return;map.setPaintProperty('ride-pop','line-color',dark()?RIDE.popDark:RIDE.pop);map.setPaintProperty('ride-pop-case','line-color',dark()?'#0e1d22':RIDE.edge)}
function popHTML(p){
 if(p.kind==='hotspot')return '<b>จุดร้อนอันดับ '+p.rank+'</b><br>'+esc(p.road)+' · ใกล้'+esc(p.near)+'<br>ร้อนกว่าค่ากลางเมือง เฉลี่ย '+sgn(p.mean)+'°C<br><small>'+(p.on_popular?'มีเส้นทางที่คนปั่นอยู่แล้วผ่าน':'ยังไม่มีเส้นทางที่คนปั่นผ่าน')+'</small>'
 if(p.kind==='coolref')return '<b>จุดเย็นสำหรับเทียบ</b><br>'+esc(p.near)+' · '+esc(p.road)+'<br>'+sgn(p.mean)+'°C จากค่ากลางเมือง'
 return '<b>'+esc(p.name.replace('เส้นทางเก็บข้อมูล: ',''))+'</b><br>'+p.km+' กม. · เฉลี่ย '+sgn(+p.mean)+'°C · ผ่านจุดร้อน '+JSON.parse(p.hotspots_hit||'[]').length+' จุด<br><small>'+(p.kind==='popular'?'เส้นทางที่คนปั่นอยู่แล้ว':'เส้นทางที่ดาวเทียมแนะนำให้ไปวัด')+'</small>'
}
function apply(){
 if(!DATA||!map.getSource('rides'))return
 const feats=DATA.features.filter(f=>inArea(f.properties)&&(f.properties.kind==='hotspot'||f.properties.kind==='coolref'||shown.has(f.properties.id)))
 map.getSource('rides').setData({type:'FeatureCollection',features:feats})
 for(const id of ['ride-pop-case','ride-pop','ride-sug-case','ride-sug'])map.setLayoutProperty(id,'visibility',on?'visible':'none')
 map.setLayoutProperty('ride-cool','visibility',on&&showCool?'visible':'none')
 pins.forEach(m=>m.remove());pins=[]
 if(on&&showHot)for(const f of feats.filter(f=>f.properties.kind==='hotspot')){const p=f.properties,el=document.createElement('button')
  el.type='button';el.className='ride-pin'+(p.on_popular?' on':'');el.textContent=p.rank;el.title='จุดร้อนอันดับ '+p.rank+' · '+p.road
  el.onclick=e=>{e.stopPropagation();pop.setLngLat(f.geometry.coordinates).setHTML(popHTML(p)).addTo(map)}
  pins.push(new maplibregl.Marker({element:el}).setLngLat(f.geometry.coordinates).addTo(map))}
 if(!on)pop.remove()
}
const AREA_NAME={old:'คูเมือง',cmu:'บริเวณ มช.',ck:'ย่านช้างคลาน'}
const OPEN={old:true,cmu:true,ck:true,pts:false} // which dropdown sections are open; kept while the card redraws
function card(){
 const el=$('rides');if(!DATA){el.innerHTML='<small>กำลังโหลดเส้นทาง…</small>';return}
 const F=DATA.features.map(f=>f.properties)
 const keys=area()?[area()]:['old','cmu','ck']
 const row=p=>'<label class="ride-row"><input type="checkbox" data-id="'+p.id+'"'+(shown.has(p.id)?' checked':'')+'><i class="ride-sw '+(p.kind==='popular'?'pop':'sug')+'"></i><span>'+esc(p.name.replace('เส้นทางเก็บข้อมูล: ',''))+'<small>'+p.km+' กม. · เฉลี่ย '+sgn(p.mean)+'°C · ผ่านจุดร้อน '+p.hotspots_hit.length+' จุด</small></span></label>'
 const sec=(k,title,body)=>'<details class="ride-sec" data-k="'+k+'"'+(OPEN[k]?' open':'')+'><summary>'+title+'</summary><div>'+body+'</div></details>'
 const grp=k=>{const P=F.filter(p=>p.id&&p.areas[0]===k),pp=P.filter(p=>p.kind==='popular'),ss=P.filter(p=>p.kind==='suggested')
  return sec(k,'<span>'+AREA_NAME[k]+'</span><small>'+P.length+' เส้น</small>',
   (pp.length?'<h4>ที่คนปั่นอยู่แล้ว</h4>'+pp.map(row).join(''):'')+(ss.length?'<h4>ที่ดาวเทียมแนะนำให้ไปวัด</h4>'+ss.map(row).join(''):''))}
 const hot=F.filter(p=>p.kind==='hotspot'&&inArea(p)).sort((a,b)=>a.rank-b.rank),cool=F.filter(p=>p.kind==='coolref'&&inArea(p))
 const hit=hot.filter(p=>p.on_popular).length
 const pt=(p,i)=>'<button type="button" class="ride-pt" data-i="'+i+'">'+(p.kind==='hotspot'?'<i class="ride-num'+(p.on_popular?' on':'')+'">'+p.rank+'</i>':'<i class="ride-dot cool"></i>')+'<span>'+esc(p.kind==='hotspot'?p.road:p.near)+'<small>'+esc(p.kind==='hotspot'?'ใกล้'+p.near:p.road)+' · '+sgn(p.mean)+'°C</small></span></button>'
 const pts=[...hot,...cool]
 el.innerHTML='<div class="ride-head"><b><i data-lucide="bike"></i>เส้นทางปั่น</b><small>'+esc($('area').selectedOptions[0].text)+'</small></div>'+
  '<p class="ride-sum">จุดร้อน '+hot.length+' จุดในพื้นที่นี้ มีเส้นทางที่คนปั่นอยู่แล้วผ่าน '+hit+' จุด</p>'+
  keys.map(grp).join('')+
  sec('pts','<span>จุดร้อน / จุดเย็น</span><small>'+hot.length+' / '+cool.length+' จุด</small>',
   '<label class="ride-row"><input type="checkbox" id="ride-hot"'+(showHot?' checked':'')+'><i class="ride-dot hot"></i><span>แสดงจุดร้อน <small>เลขคืออันดับจาก 20 จุดร้อนสุด · ขาว = มีเส้นทางยอดนิยมผ่านแล้ว</small></span></label>'+
   '<label class="ride-row"><input type="checkbox" id="ride-coolc"'+(showCool?' checked':'')+'><i class="ride-dot cool"></i><span>แสดงจุดเย็นสำหรับเทียบ</span></label>'+
   '<div class="ride-pts">'+pts.map(pt).join('')+'</div>')+
  '<a class="ride-more" href="routes.html">ดูรายละเอียดและที่มาของเส้นทาง</a>'
 el.querySelectorAll('input[data-id]').forEach(i=>i.onchange=()=>{i.checked?shown.add(i.dataset.id):shown.delete(i.dataset.id);apply()})
 el.querySelectorAll('details').forEach(d=>d.ontoggle=()=>{OPEN[d.dataset.k]=d.open})
 el.querySelectorAll('.ride-pt').forEach(b=>b.onclick=()=>{const p=pts[+b.dataset.i],f=DATA.features.find(f=>f.properties===p)
  map.flyTo({center:f.geometry.coordinates,zoom:16.2});pop.setLngLat(f.geometry.coordinates).setHTML(popHTML(p)).addTo(map)})
 $('ride-hot').onchange=e=>{showHot=e.target.checked;apply()};$('ride-coolc').onchange=e=>{showCool=e.target.checked;apply()}
 window.lucide&&lucide.createIcons()
}
function toggle(v=!on){
 on=v;$('bike').classList.toggle('on',on);$('bike').setAttribute('aria-pressed',on);$('rides').hidden=!on
 if(on){$('panel').hidden=true;if(!DATA)load()}
 card();apply()
}
function load(){
 fetch('data/routes/routes.geojson').then(r=>r.json()).then(fc=>{DATA=fc
  fc.features.forEach(f=>{if(f.properties.id)shown.add(f.properties.id)});card();apply()}).catch(e=>{$('rides').innerHTML='<small>โหลดเส้นทางไม่สำเร็จ</small>';console.warn(e)})
}
$('bike').onclick=()=>toggle()
$('layers').addEventListener('click',()=>{if(on&&!$('panel').hidden){$('rides').hidden=true}else if(on)$('rides').hidden=false})
$('area').addEventListener('change',()=>{if(on){card();apply()}})
document.addEventListener('cm:theme',()=>{fogTheme();rideTheme()})
const start=()=>{addLayers();if(/[?&#]rides\b/.test(location.search+location.hash))toggle(true)}
map.loaded()&&map.getLayer('focus-fill')?start():document.addEventListener('cm:ready',start,{once:true})
})()
