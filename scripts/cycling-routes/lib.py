# Shared helpers: heat grid (data/heat3d/grid.json), road graph, routing, nearest place / road.
import os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..')
import json,numpy as np,pickle,math,networkx as nx,csv
g=json.load(open(ROOT+'/data/heat3d/grid.json'))
W,H=g['w'],g['h']
A=np.array([np.nan if v is None else v/10 for v in g['anom10']]).reshape(H,W)
NDVI=np.array([np.nan if v is None else v/100 for v in g['ndvi100']]).reshape(H,W)
BLD=np.array([np.nan if v is None else v/100 for v in g['bld100']]).reshape(H,W)
WAT=np.array(g['water']).reshape(H,W)
def cell(lat,lon):
    x=int((lon-g['west'])/(g['east']-g['west'])*W); y=int((g['north']-lat)/(g['north']-g['south'])*H)
    return (y,x) if 0<=x<W and 0<=y<H else None
def anom(lat,lon):
    c=cell(lat,lon); return np.nan if c is None else A[c]
def ll(y,x): return g['north']-(y+.5)*(g['north']-g['south'])/H, g['west']+(x+.5)*(g['east']-g['west'])/W
G=pickle.load(open(HERE+'/G.pkl','rb'))
main=max(nx.connected_components(G),key=len); G=G.subgraph(main).copy()
nodes=np.array(list(G.nodes())); 
def dist(a,b): return math.hypot((a[0]-b[0])*math.cos(math.radians(18.8))*111320,(a[1]-b[1])*110570)
def snap(lat,lon,name=None,cls=None):
    cand=nodes
    if name or cls is not None:
        S=set()
        for a,b,d in G.edges(data=True):
            if (name and name in d['n']) or (cls is not None and d['c'] in cls): S.add(a);S.add(b)
        cand=np.array(list(S))
    d=((cand[:,0]-lon)*math.cos(math.radians(18.8)))**2+(cand[:,1]-lat)**2
    return tuple(cand[d.argmin()])
CW={0:1.8,1:1.4,2:1.15,3:1.0,4:1.0,5:1.0,6:1.1}
for a,b,d in G.edges(data=True): d['w']=d['len']*CW.get(d['c'],1)
def route(wps):
    path=[wps[0]]
    for a,b in zip(wps,wps[1:]):
        p=nx.shortest_path(G,a,b,weight='w'); path+=p[1:]
    return path
def plen(p): return sum(G[a][b]['len'] for a,b in zip(p,p[1:]))
places=list(csv.DictReader(open(ROOT+'/data/places.csv',encoding='utf-8-sig')))
def near_names(lat,lon,k=3):
    pl=sorted(places,key=lambda p:dist((lon,lat),(float(p['lon']),float(p['lat']))))[:k]
    return [(p['name'],int(dist((lon,lat),(float(p['lon']),float(p['lat']))))) for p in pl]
def near_road(lat,lon):
    best=None
    for a,b,d in G.edges(data=True):
        if not d['n']: continue
        m=((a[0]+b[0])/2,(a[1]+b[1])/2); dd=dist(m,(lon,lat))
        if best is None or dd<best[0]: best=(dd,d['n'])
    return best
