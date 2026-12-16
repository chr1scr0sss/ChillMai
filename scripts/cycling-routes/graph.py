# Build the road graph from the site's OSM road tiles (data/heat3d/roads, zoom 15). Writes G.pkl next to this file.
# Needs: pip install mapbox-vector-tile networkx
import os
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.abspath(HERE+'/../..')
import mapbox_vector_tile as m,glob,math,json,pickle,collections
import networkx as nx
Z=15
def t2ll(x,y,tx,ty,ext):
    n=2**Z; X=(tx+x/ext)/n; Y=(ty+(1-y/ext))/n  # mvt y-up after decode
    lon=X*360-180; lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*Y))))
    return lon,lat
G=nx.Graph(); segs=[]
for f in glob.glob(ROOT+'/data/heat3d/roads/15/*/*.pbf'):
    tx,ty=map(int,f.split('/')[-2:][0:1]+[f.split('/')[-1][:-4]])
    t=m.decode(open(f,'rb').read())
    if 'r' not in t: continue
    ext=t['r']['extent']
    for ft in t['r']['features']:
        p=ft['properties'];c=p.get('c')
        if c==7: continue
        geom=ft['geometry'];lines=[geom['coordinates']] if geom['type']=='LineString' else geom['coordinates']
        for L in lines:
            pts=[t2ll(x,y,tx,ty,ext) for x,y in L]
            for a,b in zip(pts,pts[1:]):
                ka=(round(a[0],5),round(a[1],5));kb=(round(b[0],5),round(b[1],5))
                if ka==kb: continue
                d=math.hypot((a[0]-b[0])*math.cos(math.radians(18.8))*111320,(a[1]-b[1])*110570)
                if not G.has_edge(ka,kb) or G[ka][kb]['len']>d:
                    G.add_edge(ka,kb,len=d,c=c,n=p.get('n',''))
print(G.number_of_nodes(),G.number_of_edges())
cc=sorted(nx.connected_components(G),key=len,reverse=True);print([len(c) for c in cc[:5]])
pickle.dump(G,open(HERE+'/G.pkl','wb'))
