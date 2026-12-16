# Compare popular vs satellite routes and write data/routes/routes.geojson.  Run: python3 graph.py && python3 export.py
from need import *
# friendlier names for the hand-picked cool reference points
LABEL={'Old Buddhist Tower':'สวนบวกหาด','สวนสัตว์เชียงใหม่':'อ่างแก้ว มช.'}
import json
def edges(p): return {frozenset((a,b)) for a,b in zip(p,p[1:])}
def stats(p):
    L=0;hot=0;cool=0;s=0
    for a,b in zip(p,p[1:]):
        l=G[a][b]['len'];m=anom((a[1]+b[1])/2,(a[0]+b[0])/2)
        if np.isnan(m): continue
        L+=l;s+=m*l;hot+=l*(m>=2.5);cool+=l*(m<=-2.5)
    return dict(km=round(plen(p)/1000,1),mean=round(s/L,1),hot_pct=round(100*hot/L),cool_pct=round(100*cool/L))
CELLS={}
for h in HOT:
    ys,xs=np.where(lab==h['id']); CELLS[h['id']]=np.array([ll(y,x) for y,x in zip(ys,xs)])
def near_path(h,p,r=60):
    arr=np.array(p);c=CELLS[h['id']]
    sel=(np.abs(arr[:,1][:,None]-c[:,0][None,:])<0.001)&(np.abs(arr[:,0][:,None]-c[:,1][None,:])<0.001)
    if not sel.any(): return False
    d=np.hypot((arr[:,0][:,None]-c[:,1][None,:])*math.cos(math.radians(18.8))*111320,(arr[:,1][:,None]-c[:,0][None,:])*110570)
    return d.min()<=r
TOP=HOT[:20]
# area keys used by the main map's area menu: old city, CMU, Chang Khlan
AK={'old':'old','cmu':'cmu','east':'ck'}
def home(h):
    # every hotspot belongs to exactly one area: the one whose box contains it, else the nearest box
    def gap(b): return math.hypot(max(b[0]-h['lon'],0,h['lon']-b[2])*math.cos(math.radians(18.8)),max(b[1]-h['lat'],0,h['lat']-b[3]))
    return AK[min(AREAS,key=lambda a:gap(AREAS[a]['box']))]
for i,h in enumerate(TOP): h['rank']=i+1
popE=set();feats=[];rows=[]
for k,r in POP.items():
    p=route(r['wps']);r['path']=p;popE|=edges(p);st=stats(p)
    hit=[h['rank'] for h in TOP if near_path(h,p)]
    rows.append((k,r['name'],st,hit))
    feats.append(dict(type='Feature',properties=dict(id=k,kind='popular',areas=r['areas'],name=r['name'],who=r['who'],**st,hotspots_hit=hit,sources=[dict(title=t,url=u) for t,u in r['src']]),
        geometry=dict(type='LineString',coordinates=[[round(x,6),round(y,6)] for x,y in p])))
nrows=[]
for k,v in NEED.items():
    p=v['path'];st=stats(p);E=edges(p)
    ov=sum(G[tuple(e)[0]][tuple(e)[1]]['len'] for e in E&popE)/sum(G[tuple(e)[0]][tuple(e)[1]]['len'] for e in E)
    hit=[h['rank'] for h in TOP if near_path(h,p)]
    nrows.append((k,v['area'],st,round(100*ov),hit))
    feats.append(dict(type='Feature',properties=dict(id='S-'+k,kind='suggested',areas=[AK[k]],name='เส้นทางเก็บข้อมูล: '+v['area'],**st,overlap_popular_pct=round(100*ov),hotspots_hit=hit,
        stops=[dict(type='hot',road=h['road'],mean=h['mean'],max=h['max'],near=h['near'][0]) for h in v['hot']]+[dict(type='cool',road=c[3],mean=float(c[2]),near=LABEL.get(c[4][0],c[4][0])) for c in v['cool']]),
        geometry=dict(type='LineString',coordinates=[[round(x,6),round(y,6)] for x,y in p])))
anyhit=set()
for r in rows: anyhit|=set(r[3])
for h in TOP:
    feats.append(dict(type='Feature',properties=dict(kind='hotspot',areas=[home(h)],rank=h['rank'],road=h['road'],mean=h['mean'],max=h['max'],ha=h['ha'],near=h['near'][0],near_m=h['near'][1],on_popular=h['rank'] in anyhit),geometry=dict(type='Point',coordinates=[round(h['lon'],6),round(h['lat'],6)])))
for k,v in NEED.items():
    for c in v['cool']:
        feats.append(dict(type='Feature',properties=dict(kind='coolref',areas=[AK[k]],area=v['area'],road=c[3],mean=float(c[2]),near=LABEL.get(c[4][0],c[4][0])),geometry=dict(type='Point',coordinates=[round(c[1],6),round(c[0],6)])))
json.dump(dict(type='FeatureCollection',meta=dict(generated='2026-12-16',note='Popular routes are approximations drawn along OSM roads through the stops each source lists; suggested routes visit satellite hotspots (Landsat LST anomaly >= +3 C clusters) and cool reference points.'),features=feats),open(ROOT+'/data/routes/routes.geojson','w'),ensure_ascii=False)
for r in rows: print(r)
for r in nrows: print(r)
print('top20 hit by any popular:',sorted(anyhit))
for h in TOP: print(h['rank'],h['road'],h['mean'],h['max'],h['ha'],h['near'],round(h['lat'],4),round(h['lon'],4))
print(os.path.getsize(ROOT+'/data/routes/routes.geojson'))
