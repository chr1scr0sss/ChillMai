// CHILLMAI routes page: popular cycling routes vs routes the satellite heat map says need measuring.
// Data: data/routes/routes.geojson (built by scripts/cycling-routes/export.py). Heat layer: assets/maps/adj10-0.png (overview 2013–2025).
const $=id=>document.getElementById(id)
const B={w:98.9365,s:18.749603448275863,e:99.02470168067227,n:18.8155}
const CORNERS=[[B.w,B.n],[B.e,B.n],[B.e,B.s],[B.w,B.s]]
const abs=u=>new URL(u,location.href).href
const POP='#7b3fe4',SUG='#ffc83d',INK='#2a1457',COOL='#ffffff' // purple = ridden already, yellow = go measure, white edges (same as assets/rides.js)
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const sgn=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1)
const isDark=()=>document.documentElement.classList.contains('dark')

const map=new maplibregl.Map({container:'map',
 style:{version:8,sources:{},layers:[{id:'bg',type:'background',paint:{'background-color':'#e4ebe8'}}]},
 bounds:[[98.94,18.752],[99.024,18.814]],fitBoundsOptions:{padding:16},
 maxBounds:[[B.w-.03,B.s-.025],[B.e+.03,B.n+.025]],dragRotate:false,pitchWithRotate:false,
 attributionControl:{compact:true,customAttribution:'Landsat 8/9 (USGS) · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'}})
map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right')
map.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-right')

let DATA=null,HOTM=[]
const pop=new maplibregl.Popup({closeButton:true,maxWidth:'300px'})
const ready=Promise.all([fetch('data/routes/routes.geojson').then(r=>r.json()),new Promise(r=>map.on('load',r))])
ready.then(([fc])=>{DATA=fc;addLayers(fc);render(fc)}).catch(e=>{$('k-lead').textContent='โหลดข้อมูลไม่สำเร็จ: เปิดหน้านี้ผ่านเว็บ (http) ไม่ใช่ดับเบิลคลิกไฟล์';console.warn(e)})

function addLayers(fc){
 map.addSource('heat',{type:'image',url:abs('assets/maps/adj10-0.png'),coordinates:CORNERS})
 map.addLayer({id:'heat',type:'raster',source:'heat',paint:{'raster-opacity':.62,'raster-fade-duration':0}})
 map.addSource('roads',{type:'vector',tiles:[abs('data/heat3d/roads/')+'{z}/{x}/{y}.pbf'],minzoom:11,maxzoom:15,bounds:[98.9245,18.7396,99.0397,18.8255]})
 map.addLayer({id:'water',type:'fill',source:'roads','source-layer':'w',paint:{'fill-color':'#3589a4','fill-opacity':.45}})
 map.addLayer({id:'road',type:'line',source:'roads','source-layer':'r',filter:['step',['zoom'],['<=',['get','c'],3],14,['<=',['get','c'],5]],
  paint:{'line-color':'#ffffff','line-opacity':.8,'line-width':['interpolate',['exponential',1.5],['zoom'],12,['match',['get','c'],0,2,1,1.6,2,1.3,.6],17,['match',['get','c'],0,12,1,10,2,9,5]]}})
 map.addSource('rt',{type:'geojson',data:fc,promoteId:'id'})
 const lw=(a,b)=>['interpolate',['linear'],['zoom'],12,a,17,b]
 map.addLayer({id:'pop-case',type:'line',source:'rt',filter:['==',['get','kind'],'popular'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#fff','line-width':lw(5,12),'line-opacity':.9}})
 map.addLayer({id:'pop',type:'line',source:'rt',filter:['==',['get','kind'],'popular'],layout:{'line-join':'round','line-cap':'round'},
  paint:{'line-color':POP,'line-width':['interpolate',['linear'],['zoom'],12,['case',['boolean',['feature-state','sel'],false],5,3],17,['case',['boolean',['feature-state','sel'],false],11,7]],'line-opacity':['case',['boolean',['feature-state','dim'],false],.25,.9]}})
 map.addLayer({id:'sug-case',type:'line',source:'rt',filter:['==',['get','kind'],'suggested'],layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':INK,'line-width':lw(6,13),'line-opacity':.85}})
 map.addLayer({id:'sug',type:'line',source:'rt',filter:['==',['get','kind'],'suggested'],layout:{'line-join':'round','line-cap':'round'},
  paint:{'line-color':SUG,'line-width':['interpolate',['linear'],['zoom'],12,['case',['boolean',['feature-state','sel'],false],5,3],17,['case',['boolean',['feature-state','sel'],false],11,7]],'line-dasharray':[2,1.2],'line-opacity':['case',['boolean',['feature-state','dim'],false],.25,1]}})
 map.addLayer({id:'cool',type:'circle',source:'rt',filter:['==',['get','kind'],'coolref'],paint:{'circle-radius':lw(6,11),'circle-color':COOL,'circle-stroke-color':POP,'circle-stroke-width':3}})
 // numbered hotspot pins as HTML markers (the style has no font glyphs for map text)
 HOTM=fc.features.filter(f=>f.properties.kind==='hotspot').map(f=>{const p=f.properties,el=document.createElement('button')
  el.type='button';el.className='rt-pin'+(p.on_popular?' on':'');el.textContent=p.rank;el.title='จุดร้อนอันดับ '+p.rank+' · '+p.road
  el.onclick=e=>{e.stopPropagation();pop.setLngLat(f.geometry.coordinates).setHTML(popupHTML(p)).addTo(map)}
  return new maplibregl.Marker({element:el}).setLngLat(f.geometry.coordinates).addTo(map)})
 const tog=(id,layers)=>{$(id).onchange=e=>layers.forEach(l=>map.setLayoutProperty(l,'visibility',e.target.checked?'visible':'none'))}
 tog('t-pop',['pop','pop-case']);tog('t-sug',['sug','sug-case']);$('t-hot').onchange=e=>HOTM.forEach(m=>m.getElement().hidden=!e.target.checked);tog('t-cool',['cool']);tog('t-heat',['heat'])
 for(const l of ['pop','sug','cool']){
  map.on('mouseenter',l,()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave',l,()=>map.getCanvas().style.cursor='')
  map.on('click',l,e=>{const p=e.features[0].properties;pop.setLngLat(e.lngLat).setHTML(popupHTML(p)).addTo(map);if(p.id)select(p.id,false)})}
 theme();document.addEventListener('cm:theme',theme)
}
function theme(){if(!map.getLayer('bg'))return;map.setPaintProperty('bg','background-color',isDark()?'#0e1d22':'#e4ebe8');map.setPaintProperty('road','line-color',isDark()?'#8fa4aa':'#ffffff')
 map.setPaintProperty('pop-case','line-color',isDark()?'#0e1d22':'#fff');map.setPaintProperty('pop','line-color',isDark()?'#b48cff':POP)}
function popupHTML(p){
 if(p.kind==='hotspot')return '<b>จุดร้อนอันดับ '+p.rank+'</b><br>'+esc(p.road)+' · ใกล้'+esc(p.near)+'<br>ร้อนกว่าค่ากลางเมือง เฉลี่ย '+sgn(p.mean)+'°C (สูงสุด '+sgn(p.max)+')<br><small>'+(p.on_popular?'มีเส้นทางยอดนิยมผ่าน':'ยังไม่มีเส้นทางยอดนิยมผ่าน')+'</small>'
 if(p.kind==='coolref')return '<b>จุดเย็นสำหรับเทียบ</b><br>'+esc(p.near)+' · '+esc(p.road)+'<br>'+sgn(p.mean)+'°C จากค่ากลางเมือง'
 return '<b>'+esc(p.name)+'</b><br>'+p.km+' กม. · เฉลี่ย '+sgn(+p.mean)+'°C · ผ่านช่องร้อน '+p.hot_pct+'% ของระยะ'
}
let selId=null
function select(id,fly=true){
 if(!DATA)return
 for(const f of DATA.features)if(f.properties.id){map.setFeatureState({source:'rt',id:f.properties.id},{sel:f.properties.id===id,dim:id!=null&&f.properties.id!==id})}
 selId=id;document.querySelectorAll('[data-rid]').forEach(el=>el.classList.toggle('on',el.dataset.rid===id))
 if(fly&&id){const f=DATA.features.find(f=>f.properties.id===id);const bb=f.geometry.coordinates.reduce((b,c)=>[[Math.min(b[0][0],c[0]),Math.min(b[0][1],c[1])],[Math.max(b[1][0],c[0]),Math.max(b[1][1],c[1])]],[[180,90],[-180,-90]])
  map.fitBounds(bb,{padding:{top:50,bottom:50,right:50,left:innerWidth>900?330:30},maxZoom:15.5,duration:1300,essential:true})}
}
function routeCard(p){
 const hit=JSON.parse(JSON.stringify(p.hotspots_hit||[]))
 return '<article class="rt-card" data-rid="'+p.id+'"><button class="rt-name" type="button"><i class="sw '+(p.kind==='popular'?'pop':'sug')+'"></i><span>'+esc(p.name.replace('เส้นทางเก็บข้อมูล: ',''))+'</span></button>'+
  (p.who?'<small>'+esc(p.who)+'</small>':'')+
  '<div class="rt-nums"><div><b>'+p.km+'</b><small>กม.</small></div><div><b class="'+(p.mean>=1?'h':p.mean<=-1?'c':'')+'">'+sgn(p.mean)+'°</b><small>เฉลี่ยตลอดทาง</small></div><div><b>'+p.hot_pct+'%</b><small>ระยะบนช่องร้อน ≥2.5°</small></div><div><b>'+hit.length+'</b><small>จุดร้อนที่ผ่าน</small></div></div>'+
  (hit.length?'<small>ผ่านจุดร้อนอันดับ '+hit.join(', ')+'</small>':'<small>ไม่ผ่านจุดร้อน 20 อันดับแรก</small>')+
  (p.overlap_popular_pct!=null?'<small>ทับกับเส้นทางที่คนปั่นอยู่แล้ว '+p.overlap_popular_pct+'% ของระยะ</small>':'')+
  (p.stops?'<ol class="rt-stops">'+p.stops.map(s=>'<li class="'+s.type+'">'+(s.type==='hot'?'🔥 ':'🌳 ')+esc(s.road)+' <small>ใกล้'+esc(s.near)+' · '+sgn(s.mean)+'°C</small></li>').join('')+'</ol><small>ลำดับในรายการไม่ใช่ลำดับการปั่น ดูเส้นบนแผนที่</small>':'')+
  (p.sources?'<div class="rt-src">ที่มา: '+p.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.title)+'</a>').join(' · ')+'</div>':'')+'</article>'
}
function render(fc){
 const F=k=>fc.features.filter(f=>f.properties.kind===k).map(f=>f.properties)
 const pops=F('popular'),sugs=F('suggested'),hots=F('hotspot').sort((a,b)=>a.rank-b.rank)
 const hitN=hots.filter(h=>h.on_popular).length
 $('k-hit').textContent=hitN+' จาก '+hots.length+' จุด'
 $('k-lead').textContent='เส้นทางยอดนิยมกระจุกอยู่ในเมืองเก่า รอบคูเมือง นิมมาน และ มช. แต่จุดร้อนจำนวนมากอยู่ในซอยหลังเมืองเก่าและย่านที่อยู่อาศัยฝั่งตะวันออกของแม่น้ำปิง'
 const P=id=>pops.find(p=>p.id===id)||{},S=id=>sugs.find(p=>p.id===id)||{}
 $('p-sum').innerHTML=
 '<h2>เหมือนกันตรงไหน</h2><ul>'+
 '<li><b>เมืองเก่า</b> ทัวร์ปั่นชมวัด ('+P('P1').km+' กม.) ผ่านพื้นที่ร้อน เฉลี่ย '+sgn(P('P1').mean)+'°C และผ่านจุดร้อนอันดับ '+(P('P1').hotspots_hit||[]).join(', ')+' (ถนนราชวิถีแถวตลาดวันศุกร์ และซอยศรีภูมิ) ใช้เส้นทางทัวร์เป็นแกนเก็บข้อมูลได้เลย</li>'+
 '<li><b>ริมปิง–สถานีรถไฟ</b> เส้นทางทัวร์ผ่านจุดร้อนอันดับ 3 บนถนนเจริญเมือง</li></ul>'+
 '<h2>ต่างกันตรงไหน</h2><ul>'+
 '<li><b>ฝั่ง มช. ห้วยแก้ว คลองชลประทาน</b> คนปั่นเยอะแต่เย็นกว่าค่ากลางเมือง ('+sgn(P('P6').mean)+' ถึง '+sgn(P('P5').mean)+'°C) เพราะต้นไม้และอ่างแก้ว เหมาะใช้เป็น <b>จุดเทียบเย็น</b> มากกว่าหาจุดร้อน</li>'+
 '<li><b>รอบคูเมือง</b> เฉลี่ยแค่ '+sgn(P('P2').mean)+'°C เพราะน้ำในคูช่วยให้เย็น แต่ซอยด้านในมุมตะวันออกเฉียงใต้ (วัวลาย ราชมรรคา) และซอยรอบตลาดวันศุกร์ร้อนกว่า 3°C ขึ้นไป แทบไม่มีทัวร์เข้าไป</li>'+
 '<li><b>จุดร้อนอันดับ 1–2</b> (ย่านเมืองสาตร–หนองหอย และหนองป่าครั่ง) ไม่มีเส้นทางปั่นยอดนิยมผ่านเลย บางจุดอาจเป็นหลังคาโรงงานหรือลานจอดรถ ควรดูหน้างานก่อน</li></ul>'+
 '<h2>แนะนำให้เริ่มจาก</h2><ol>'+
 '<li><b>เมืองเก่าและรอบคูเมือง</b> '+S('S-old').km+' กม. ผ่านจุดร้อน '+(S('S-old').hotspots_hit||[]).length+' จุด ใกล้โรงเรียนและวัดหลายแห่ง และมีจุดเย็นเทียบที่สวนบวกหาด ปั่นจบในเช้าเดียว ตรงกับพื้นที่นำร่องในแบบเสนอโครงการ</li>'+
 '<li><b>มช.–นิมมาน–สวนดอก</b> '+S('S-cmu').km+' กม. ทับเส้นทางที่คนปั่นอยู่แล้ว '+S('S-cmu').overlap_popular_pct+'% ได้ทั้งจุดร้อนย่านสวนดอกและจุดเย็นอ่างแก้ว เทียบสองขั้วได้ในรอบเดียว</li>'+
 '<li><b>ริมปิง–ไนท์บาซาร์–ช้างคลาน</b> '+S('S-east').km+' กม. ครอบคลุมจุดร้อนอันดับ 1 และ 3 ที่ไม่มีใครวัด แต่ถนนรถเยอะกว่า ควรมีพี่เลี้ยงปั่นด้วย</li></ol>'+
 '<p class="rt-tip">ดาวเทียมผ่านราว 10:50 น. ช่วง มี.ค.–พ.ค. ถ้าจะเทียบกับแผนที่ ควรปั่นวัดช่วง 10:00–12:00 น. ในหน้าร้อน และวัดอุณหภูมิพื้นผิวด้วย (ดู <a href="data/heatscout/README.md">รูปแบบข้อมูล HeatScout</a>)</p>'
 $('p-pop').innerHTML='<p class="rt-note">ลากตามถนนจริงผ่านจุดแวะที่แต่ละแหล่งบอก เป็นเส้นทางโดยประมาณ กดชื่อเพื่อดูบนแผนที่</p>'+pops.map(routeCard).join('')
 $('p-sug').innerHTML='<p class="rt-note">วงปั่นที่ผ่านจุดร้อนสูงสุดในแต่ละย่านนำร่อง และแวะจุดเย็นไว้เทียบ เริ่มและจบที่เดิม</p>'+sugs.map(routeCard).join('')
 $('p-hot').innerHTML='<p class="rt-note">กลุ่มพื้นที่ที่ร้อนกว่าค่ากลางเมือง ≥ 3°C (ภาพรวม 2013–2025) เรียงตามคะแนนความร้อน × ขนาด และความใกล้โรงเรียนหรือแหล่งท่องเที่ยว ไม่รวมสนามบิน</p><table class="rt-table"><tr><th>#</th><th>ถนน / ใกล้</th><th>เฉลี่ย</th><th>ทางยอดนิยม</th></tr>'+
  hots.map(h=>'<tr data-ll="'+h.rank+'"><td>'+h.rank+'</td><td>'+esc(h.road)+'<small>'+esc(h.near)+'</small></td><td>'+sgn(h.mean)+'°</td><td>'+(h.on_popular?'ผ่าน':'–')+'</td></tr>').join('')+'</table>'
 document.querySelectorAll('.rt-card .rt-name').forEach(b=>b.onclick=()=>{const id=b.parentNode.dataset.rid;select(selId===id?null:id)})
 document.querySelectorAll('.rt-table tr[data-ll]').forEach(tr=>tr.onclick=()=>{const f=fc.features.find(f=>f.properties.kind==='hotspot'&&f.properties.rank==+tr.dataset.ll);map.flyTo({center:f.geometry.coordinates,zoom:16,speed:.9,curve:1.25,essential:true})})
}
document.querySelectorAll('.rt-tabs button').forEach(b=>b.onclick=()=>{
 document.querySelectorAll('.rt-tabs button').forEach(x=>x.setAttribute('aria-selected',x===b))
 document.querySelectorAll('.rt-body>section').forEach(s=>s.hidden=s.dataset.p!==b.dataset.t)
 if(b.dataset.t==='pop'||b.dataset.t==='sug')select(null,false)})
