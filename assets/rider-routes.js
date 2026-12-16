// CHILLMAI: routes sent in by riders (routes-submit.html) and approved by the team (admin.html), drawn on routes.html.
// Uses `map` from assets/routes.js. Data: public_routes() in Supabase (supabase/schema.sql). Does nothing until assets/sb-config.js is filled in.
;(()=>{
const RIDER='#2bd96b'
const legend=document.querySelector('.rt-legend'),hero=document.querySelector('.rt-hero')
if(hero)hero.insertAdjacentHTML('beforeend','<p style="margin-top:10px"><a class="btn" href="routes-submit.html">🚲 ส่งเส้นทางที่คุณปั่นประจำ</a></p>')
if(!window.CMDB||!CMDB.ok||typeof map==='undefined')return
const go=()=>CMDB.rpc('public_routes').then(fc=>{
 if(!fc||!fc.features.length)return
 map.addSource('rider',{type:'geojson',data:fc})
 map.addLayer({id:'rider-case',type:'line',source:'rider',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],12,5,17,11],'line-opacity':.85}},map.getLayer('pop-case')?'pop-case':undefined)
 map.addLayer({id:'rider',type:'line',source:'rider',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':RIDER,'line-width':['interpolate',['linear'],['zoom'],12,2.5,17,6],'line-opacity':.9}},map.getLayer('pop-case')?'pop-case':undefined)
 const pop=new maplibregl.Popup({maxWidth:'280px'})
 map.on('mouseenter','rider',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','rider',()=>map.getCanvas().style.cursor='')
 map.on('click','rider',e=>{const p=e.features[0].properties
  pop.setLngLat(e.lngLat).setHTML('<b>'+CMDB.esc(p.name)+'</b><br>เส้นทางจากนักปั่น'+(p.rider?' · '+CMDB.esc(p.rider):'')+'<br>'+[p.length_km?p.length_km+' กม.':'',p.how_often,p.time_of_day].filter(Boolean).map(CMDB.esc).join(' · ')).addTo(map)})
 if(legend){const l=document.createElement('label');l.innerHTML='<input type="checkbox" checked><i class="sw" style="border-color:'+RIDER+';box-shadow:0 0 0 1.5px #fff"></i>เส้นทางจากนักปั่น ('+fc.features.length+')'
  legend.querySelector('label')?.before(l)
  l.querySelector('input').onchange=e=>['rider','rider-case'].forEach(id=>map.setLayoutProperty(id,'visibility',e.target.checked?'visible':'none'))}
}).catch(e=>console.warn('rider routes',e))
map.loaded()?go():map.once('load',go)
})()
