# Satellite-led routes: hotspot clusters (anomaly >= +3 C) in each pilot area plus cool reference points, ordered as a short loop.
from lib import *
from routes import POP,TP,CMUfront,NightBaz,S
from scipy import ndimage
import itertools
nodeA={n:anom(n[1],n[0]) for n in G.nodes()}
lab,n=ndimage.label(A>=3)
sizes=ndimage.sum(np.ones_like(A),lab,range(1,n+1))
# map road nodes to cluster labels
ncl={}
for nd in G.nodes():
    c=cell(nd[1],nd[0])
    if c and lab[c]>0: ncl.setdefault(lab[c],[]).append(nd)
HOT=[]
for i in range(1,n+1):
    sz=sizes[i-1]
    if sz<20 or sz>2000: continue
    if i not in ncl: continue
    tgt=max(ncl[i],key=lambda q:nodeA[q])
    ys,xs=np.where(lab==i); mean=float(np.nanmean(A[lab==i])); mx=float(np.nanmax(A[lab==i]))
    lat,lon=ll(ys.mean(),xs.mean())
    nn=near_names(tgt[1],tgt[0],1)[0]
    score=mean*math.sqrt(sz)+(5 if nn[1]<=250 else 0)
    HOT.append(dict(id=i,lat=tgt[1],lon=tgt[0],node=tgt,size=int(sz),ha=round(sz*0.00268907*0.00268966*111320*math.cos(math.radians(18.8))*110570/1e4/100,2),mean=round(mean,1),max=round(mx,1),near=nn,road=near_road(tgt[1],tgt[0])[1],score=round(score,1)))
HOT.sort(key=lambda h:-h['score'])
AREAS={'old':dict(name='เมืองเก่าและรอบคูเมือง',box=(98.975,18.777,98.997,18.803),start=TP,cool=[S(18.7818,98.9800),S(18.79228,98.9831)]),
       'cmu':dict(name='มช.–นิมมาน–สวนดอก',box=(98.940,18.784,98.975,18.815),start=CMUfront,cool=[S(18.8063,98.9500),S(18.8000,98.9500)]),
       'east':dict(name='ริมปิง–ไนท์บาซาร์–ช้างคลาน',box=(98.995,18.755,99.015,18.800),start=NightBaz,cbox=(98.995,18.765,99.015,18.800))}
def inbox(h,b): return b[0]<=h['lon']<=b[2] and b[1]<=h['lat']<=b[3]
def cool_refs(b,k=2):
    c=[nd for nd in G.nodes() if b[0]<=nd[0]<=b[2] and b[1]<=nd[1]<=b[3] and not np.isnan(nodeA[nd])]
    c.sort(key=lambda q:nodeA[q]); out=[]
    for q in c:
        if all(dist(q,o)>500 for o in out): out.append(q)
        if len(out)==k: break
    return out
def tour(start,pts):
    allp=[start]+pts; D={}
    for a in allp:
        L=nx.single_source_dijkstra_path_length(G,a,weight='w')
        for b in allp: D[a,b]=L[b]
    order=[start];rest=pts[:]
    while rest:
        nx_=min(rest,key=lambda q:D[order[-1],q]);order.append(nx_);rest.remove(nx_)
    order.append(start)
    improved=True
    while improved:
        improved=False
        for i in range(1,len(order)-2):
            for j in range(i+1,len(order)-1):
                a,b,c,d=order[i-1],order[i],order[j],order[j+1]
                if D[a,c]+D[b,d]<D[a,b]+D[c,d]-1:
                    order[i:j+1]=order[i:j+1][::-1];improved=True
    return order
NEED={}
for k,a in AREAS.items():
    hs=[h for h in HOT if inbox(h,a['box'])][:7]
    cools=a['cool'] if a.get('cool') else cool_refs(a.get('cbox',a['box']))
    order=tour(a['start'],[h['node'] for h in hs]+cools)
    p=route(order)
    NEED[k]=dict(area=a['name'],hot=hs,cool=[(c[1],c[0],round(nodeA[c],1),near_road(c[1],c[0])[1],near_names(c[1],c[0],1)[0]) for c in cools],path=p,km=round(plen(p)/1000,2))
if __name__=='__main__':
    print(len(HOT))
    for h in HOT[:25]: print(h['score'],h['mean'],h['max'],h['ha'],round(h['lat'],4),round(h['lon'],4),h['road'],h['near'])
    for k,v in NEED.items():
        print(k,v['area'],v['km'],[ (h['road'],h['mean']) for h in v['hot']],v['cool'])
