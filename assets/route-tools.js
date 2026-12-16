// CHILLMAI route helpers (Claude, Dec 2026) for routes-submit.html and admin.html: read GPX / GeoJSON, trim the ends,
// simplify, measure. Geometry is GeoJSON LineString or MultiLineString in [lon,lat].
;(()=>{
const R=6371008.8,rad=Math.PI/180
const dist=(a,b)=>{const p=(b[1]-a[1])*rad,l=(b[0]-a[0])*rad,s=Math.sin(p/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(l/2)**2;return 2*R*Math.asin(Math.sqrt(s))}
const lines=g=>!g?[]:g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[]
const make=ls=>{ls=ls.filter(l=>l.length>1);return !ls.length?null:ls.length===1?{type:'LineString',coordinates:ls[0]}:{type:'MultiLineString',coordinates:ls}}
const r6=c=>[+(+c[0]).toFixed(6),+(+c[1]).toFixed(6)]
const ok=c=>isFinite(c[0])&&isFinite(c[1])&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90

function parse(text,name=''){
 text=text.trim()
 if(/^</.test(text)||/\.gpx$/i.test(name)){
  const x=new DOMParser().parseFromString(text,'application/xml')
  if(x.querySelector('parsererror'))throw new Error('อ่านไฟล์ GPX ไม่ได้')
  const segs=[...x.getElementsByTagName('trkseg'),...x.getElementsByTagName('rte')]
  const ls=segs.map(s=>[...s.getElementsByTagName(s.tagName==='rte'?'rtept':'trkpt')].map(p=>r6([p.getAttribute('lon'),p.getAttribute('lat')])).filter(ok))
  const g=make(ls);if(!g)throw new Error('ไม่พบเส้นทางในไฟล์ GPX นี้');return g
 }
 let j;try{j=JSON.parse(text)}catch(e){throw new Error('อ่านไฟล์ไม่ได้ ใช้ไฟล์ .gpx หรือ .geojson')}
 const geoms=j.type==='FeatureCollection'?j.features.map(f=>f.geometry):j.type==='Feature'?[j.geometry]:[j]
 const g=make(geoms.flatMap(lines).map(l=>l.map(r6).filter(ok)))
 if(!g)throw new Error('ไม่พบเส้น (LineString) ในไฟล์นี้');return g
}
const nameOf=text=>{const m=/<name>\s*(?:<!\[CDATA\[)?([^<\]]{1,120})/i.exec(text);return m?m[1].trim():''}

// drop the first and last `m` metres (hides where a ride starts and ends)
function trimLine(l,m){
 let acc=0,i=0
 while(i<l.length-1&&acc<m){acc+=dist(l[i],l[i+1]);i++}
 return l.slice(i)
}
function trim(g,m){
 const ls=lines(g).map(l=>l.slice());if(!ls.length)return g
 ls[0]=trimLine(ls[0],m);const k=ls.length-1;ls[k]=trimLine(ls[k].slice().reverse(),m).reverse()
 return make(ls)
}
// Douglas–Peucker in metres (local flat projection), loosened until the route has at most maxPts points
function dp(l,tol){
 if(l.length<3)return l
 const c=Math.cos(l[0][1]*rad),P=l.map(p=>[p[0]*rad*R*c,p[1]*rad*R]),keep=new Uint8Array(l.length);keep[0]=keep[l.length-1]=1
 const st=[[0,l.length-1]]
 while(st.length){const [a,b]=st.pop();let md=0,mi=-1
  const [ax,ay]=P[a],[bx,by]=P[b],dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy
  for(let i=a+1;i<b;i++){const [px,py]=P[i];let t=L?((px-ax)*dx+(py-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));const d=Math.hypot(px-ax-t*dx,py-ay-t*dy);if(d>md){md=d;mi=i}}
  if(md>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}
 return l.filter((_,i)=>keep[i])
}
function simplify(g,tol=6,maxPts=2500){
 let out=g
 for(let t=tol;t<500;t*=1.6){out=make(lines(g).map(l=>dp(l,t)));if(count(out)<=maxPts)break}
 return out
}
const count=g=>lines(g).reduce((s,l)=>s+l.length,0)
const lengthKm=g=>lines(g).reduce((s,l)=>{for(let i=1;i<l.length;i++)s+=dist(l[i-1],l[i]);return s},0)/1000
const bbox=g=>{const b=[180,90,-180,-90];for(const l of lines(g))for(const [x,y] of l){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}return b}
window.RouteTools={parse,nameOf,trim,simplify,count,lengthKm,bbox,lines}
})()
