# python3 tools/citygen.py <city> <osm folder> : map data + the course path -> touring/assets/city/<city>.json.gz
# Map data (c) OpenStreetMap contributors, ODbL. Needs work/plan_<city>.json (path) first.
import json,math,sys,gzip,os,re
import numpy as np
from PIL import Image,ImageDraw
C,D=sys.argv[1],sys.argv[2].rstrip('/')+'/'
from cityconf import CONF
K=CONF[C];O=K['o'];kx=111320*math.cos(math.radians(O[0]));kz=110990
P=lambda p:((p['lon']-O[1])*kx,-(p['lat']-O[0])*kz)
L0=lambda k:json.load(open(D+C+'_'+k+'.json'))['elements'] if os.path.exists(D+C+'_'+k+'.json') else []
L=lambda k:[e for e in L0(k) if e['type']!='relation' or 'members' in e]+(L0(k+'r') if k in 'bw' else [])
def join(ws):  # member ways -> closed rings
    ws=[list(w) for w in ws if len(w)>1];o=[]
    while ws:
        r=ws.pop();go=True
        while go and math.dist(r[0],r[-1])>.01:
            go=False
            for k,w in enumerate(ws):
                if math.dist(w[0],r[-1])<.01: r+=w[1:]
                elif math.dist(w[-1],r[-1])<.01: r+=w[::-1][1:]
                else: continue
                ws.pop(k);go=True;break
        o.append(r)
    return o
def rings(e):
    if e['type']=='way': return [[P(p) for p in e.get('geometry',[]) if p]],[]
    m=[(x.get('role'),[P(p) for p in x['geometry'] if p]) for x in e.get('members',[]) if x.get('geometry')]
    return [r for r in join([g for r,g in m if r!='inner']) if math.dist(r[0],r[-1])<.1],[r for r in join([g for r,g in m if r=='inner']) if math.dist(r[0],r[-1])<.1]
area=lambda r:sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:]+r[:1]))/2
def dp(r,t):  # closed ring simplification
    n=len(r)
    if n<5: return r
    a=max(range(n),key=lambda i:math.dist(r[0],r[i]));
    def go(q):
        if len(q)<3: return q
        (x0,y0),(x1,y1)=q[0],q[-1];l=math.hypot(x1-x0,y1-y0) or 1e-9
        k,m=0,0
        for i in range(1,len(q)-1):
            d=abs((q[i][0]-x0)*(y1-y0)-(q[i][1]-y0)*(x1-x0))/l
            if d>m:k,m=i,d
        return [q[0],q[-1]] if m<t else go(q[:k+1])[:-1]+go(q[k:])
    return go(r[:a+1])[:-1]+go(r[a:]+[r[0]])[:-1]
def trace(m,s,x0,z0,tol,amin):  # mask -> rings (outer positive area, holes negative), metres
    m=np.pad(m.astype(np.int8),1);H=np.diff(m,axis=0);V=np.diff(m,axis=1);E={}
    for y,x in zip(*np.nonzero(H)):
        a,b=((x,y+1),(x+1,y+1)) if H[y,x]>0 else ((x+1,y+1),(x,y+1));E.setdefault(a,[]).append(b)
    for y,x in zip(*np.nonzero(V)):
        a,b=((x+1,y+1),(x+1,y)) if V[y,x]>0 else ((x+1,y),(x+1,y+1));E.setdefault(a,[]).append(b)
    o=[]
    while E:
        a=next(iter(E));r=[a];p=a;d=None
        while True:
            c=E[p]
            if len(c)>1 and d: c.sort(key=lambda q:-(d[0]*(q[1]-p[1])-d[1]*(q[0]-p[0])))
            q=c.pop(0)
            if not c: del E[p]
            d=(q[0]-p[0],q[1]-p[1]);p=q
            if q==a: break
            r.append(q)
        r=[((x-1)*s+x0,(z-1)*s+z0) for x,z in map(lambda v:(float(v[0]),float(v[1])),r)];A=area(r)
        if abs(A)>amin: o.append(dp(r,tol))
    return [r for r in o if len(r)>2]
pl=json.load(open('work/plan_%s.json'%C));R=np.array(pl['p']);WI=np.array(pl['wid']);I=pl['I']
def near(x,z): d=(R[:,0]-x)**2+(R[:,1]-z)**2;i=int(d.argmin());return math.sqrt(d[i]),i
X0,Z0,X1,Z1=K['box'];S=.5;sz=(int((X1-X0)/S),int((Z1-Z0)/S));T=lambda r:[((x-X0)/S,(z-Z0)/S) for x,z in r]
def sweep(f):
    im=Image.new('L',sz,0);d=ImageDraw.Draw(im)
    for i in range(0,len(R)-1):
        w=f(i)
        if w:
            a,b=R[i],R[i+1];tx,tz=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,tz) or 1;nx,nz=-tz/l*w,tx/l*w
            d.polygon(T([(a[0]+nx,a[1]+nz),(b[0]+nx,b[1]+nz),(b[0]-nx,b[1]-nz),(a[0]-nx,a[1]-nz)]),fill=1);c=T([(a[0],a[1])])[0];q=w/S*.99;d.ellipse([c[0]-q,c[1]-q,c[0]+q,c[1]+q],fill=1)
    return np.array(im)>0
boat=K['boat'](I);road=sweep(lambda i:0 if boat(i) or R[i][2]>K.get('fly',1e9) and not(K.get('hillroad') or i<I.get('lg',0) or i>=I['s0']) else WI[i]+K.get('side',1.6));sea=sweep(lambda i:WI[i]+2 if boat(i) else 0)
if pl.get('ap') and not boat(0): # the grid behind the start line
    im=Image.new('L',sz,0);d=ImageDraw.Draw(im)
    for x,z,w in pl['ap']:
        c=T([(x,z)])[0];q=(w+K.get('side',1.6))/S;d.ellipse([c[0]-q,c[1]-q,c[0]+q,c[1]+q],fill=1)
    road=road|(np.array(im)>0)
# ---- land and water
im=Image.new('L',sz,0 if K['land']=='islands' else 1);d=ImageDraw.Draw(im)
if K['land']=='islands':
    for e in L('i'):
        if e['tags'].get('place') in('island','islet'):
            for r in rings(e)[0]:
                if len(r)>2:d.polygon(T(r),fill=1)
    for r in join([rings(e)[0][0] for e in L('r2')]):  # shores of the big islands
        if len(r)>2:d.polygon(T(r),fill=1)
for e in sorted(L('w'),key=lambda e:-len(json.dumps(e))):
    if e['tags'].get('natural')=='water':
        a,b=rings(e)
        for r in a:
            if len(r)>2:d.polygon(T(r),fill=0)
        for r in b:
            if len(r)>2:d.polygon(T(r),fill=1)
land=np.array(im)>0;land&=~sea
if 'mask' in K: land=K['mask'](land,ImageDraw,Image,T,sz,L,rings)
LR=trace(land,S,X0,Z0,.8,40)
# ---- buildings
fl=lambda v:float(re.sub(r'[^0-9.].*','',str(v).strip()) or 0)
def col(t):
    c=t.get('building:colour') or t.get('colour') or '';return c if re.match(r'^#[0-9a-fA-F]{6}$',c) else ''
def inside(x,z,r):
    c=False;j=len(r)-1
    for i in range(len(r)):
        if (r[i][1]>z)!=(r[j][1]>z) and x<(r[j][0]-r[i][0])*(z-r[i][1])/(r[j][1]-r[i][1])+r[i][0]:c=not c
        j=i
    return c
cen=lambda r:(sum(p[0] for p in r)/len(r),sum(p[1] for p in r)/len(r))
SK=[re.compile(x) for x in K.get('skip',[])];SB=K.get('skipbox',[])
parts=[]
for e in L('p'):
    t=e['tags']
    if 'building:part' not in t or e['type']!='way':continue
    r=rings(e)[0][0]
    if len(r)<4 or math.dist(r[0],r[-1])>.1:continue
    parts.append((t,r[:-1],cen(r[:-1])))
B=[];n0=n1=0
def put(t,r,holes,kind,part):
    global n0,n1
    c=cen(r);ds,i=near(*c)
    if any(a<c[0]<b and q<c[1]<w for a,q,b,w in SB):return
    h=fl(t.get('height',0));lv=fl(t.get('building:levels',0));mh=fl(t.get('min_height',0));hs=(int(abs(c[0]*73.1)+abs(c[1]*191.7))*2654435761)%1000
    if not h:h=lv*3.5+2.6 if lv else K['h'][0]+(K['h'][1]-K['h'][0])*(hs/999)**1.3
    A=abs(area(r))
    if not part and A<K.get('amin',14):return
    if A<60 and not part and not t.get('height'):h=min(h,6.5)
    if ds>K['far'](i,c,h):return
    rr=[r]+holes;cut=False
    if ds<WI[i]+K.get('side',1.6)+75:
        x0,x1=min(p[0] for p in r)-1,max(p[0] for p in r)+1;z0,z1=min(p[1] for p in r)-1,max(p[1] for p in r)+1
        a,b,c0,d0=[int(v) for v in((x0-X0)/S,(z0-Z0)/S,(x1-X0)/S,(z1-Z0)/S)]
        if a<0 or b<0 or c0>=sz[0] or d0>=sz[1]:return
        q=(road|sea)[b:d0,a:c0]
        if q.any():
            s=.25;w,hh=(c0-a)*2,(d0-b)*2;m=Image.new('L',(w,hh),0);dr=ImageDraw.Draw(m);ox,oz=a*S+X0,b*S+Z0;f=lambda g:[((x-ox)/s,(z-oz)/s) for x,z in g];dr.polygon(f(r),fill=1)
            for g in holes:dr.polygon(f(g),fill=0)
            M=np.array(m)>0;ov=M&np.repeat(np.repeat(q,2,0),2,1)
            if ov.sum()>.02*M.sum():
                cut=True;n1+=1;M&=~ov;rr=trace(M,s,ox,oz,.55,K.get('amin',14)*.8)
    out=[g for g in rr if area(g)>0] if cut else [rr[0]]
    hl=[g for g in rr if area(g)<0] if cut else rr[1:]
    for g in out:
        if not cut:g=dp(g,.18)
        if len(g)<3:continue
        if area(g)<0:g=g[::-1]
        hh=[dp(q,.3) for q in hl if inside(*cen(q),g)];n0+=1
        B.append(dict(r=g,o=[q for q in hh if len(q)>2],h=h,b=mh if mh>.9 else 0,k=kind,s=t.get('roof:shape',''),rh=fl(t.get('roof:height',0)),c=col(t),i=i,hs=hs))
def kind(t):
    n=t.get('name','');b=t.get('building','')
    if t.get('man_made')=='pier' or t.get('public_transport')=='platform' or t.get('floating')=='yes':return 6
    if t.get('man_made')=='tower' and not n.startswith('Torre') or t.get('tower:type')=='bell_tower' or n.startswith('Campanile'):return 4
    if re.search(K.get('arcade','^$'),n):return 3
    if b in('church','cathedral','basilica','chapel') or re.match(r'(Chiesa|Basilica|Cattedrale|San |Santa |Oratorio)',n):return 2
    if re.match(r"(Palazz|Ca'|Font|Scuola)",n) or 'wikidata' in t:return 1
    if b in('shed','roof','garage','hut','kiosk','boathouse','service'):return 5
    return 0
allb=[]
for e in L('b'):
    a,b=rings(e);t=e['tags']
    if any(x.search(t.get('name','')) for x in SK):continue
    for r in a:
        if len(r)<4:continue
        r=r[:-1];b2=[g[:-1] for g in b if len(g)>3 and inside(*cen(g[:-1]),r)];allb.append((t,r,b2))
used=set()
for t,r,b in allb:
    x0,x1=min(p[0] for p in r),max(p[0] for p in r);z0,z1=min(p[1] for p in r),max(p[1] for p in r)
    ps=[k for k,(pt,pr,c) in enumerate(parts) if x0<=c[0]<=x1 and z0<=c[1]<=z1 and inside(*c,r)]
    if ps and sum(abs(area(parts[k][1])) for k in ps)>.6*abs(area(r)):
        kd=kind(t)
        for k in ps:
            if k not in used:used.add(k);put(parts[k][0],parts[k][1],[],kd,1)
    else:put(t,r,b,kind(t),0)
# bell towers that are only marked as towers
TC=[cen(b['r']) for b in B if b['k']==4]
for e in L('p')+L('b'):
    t=e['tags']
    if kind(t)!=4 or t.get('building:part') and t.get('height') and e['type']=='way' and any(math.dist(cen(pr),cen([p for p in parts[k][1]]))<1 for k in used for pr in [rings(e)[0][0]]):continue
    if any(x.search(t.get('name','')) for x in SK):continue
    for r in rings(e)[0]:
        c=cen(r)
        if len(r)<4 or any(math.dist(c,q)<6 for q in TC):continue
        TC.append(c);t2=dict(t)
        if not t.get('height'):t2['height']=str(30+int(abs(c[0]*7+c[1]*3))%14)
        put(t2,r[:-1],[],4,0)
# ---- small bridges, trees, jetties
BR=[]
for e in L('w'):
    if e['tags'].get('man_made')=='bridge' and e['type']=='way':
        r=rings(e)[0][0][:-1]
        if len(r)<4:continue
        a=np.array(r);c=a.mean(0);u,s,v=np.linalg.svd(a-c);q=(a-c)@v.T;l,w=np.ptp(q[:,0]),np.ptp(q[:,1]);c=c+((q.max(0)+q.min(0))/2)@v;ds,i=near(*c)
        if ds<WI[i]+3 or ds>260 or l>40 or l<4:continue
        # the steps lie along the crossing: pick the axis whose ends are on land
        on=lambda x,z:0<=int((z-Z0)/S)<sz[1] and 0<=int((x-X0)/S)<sz[0] and land[int((z-Z0)/S),int((x-X0)/S)]
        sc=[sum(bool(on(*(c+sg*v[k]*([l,w][k]/2+1.2)))) for sg in(-1,1)) for k in(0,1)];k=1 if sc[1]>sc[0] else 0
        ln,wd=([l,w][k],[l,w][1-k]);BR.append([round(c[0],1),round(c[1],1),round(math.atan2(v[k][1],v[k][0]),3),round(max(ln,6),1),round(min(wd,9),1)])
TR=[];PI=[]
for e in L('i'):
    t=e['tags']
    if e['type']=='node' and t.get('natural')=='tree':
        p=P(e);ds,i=near(*p)
        if WI[i]+2.5<ds<220:TR.append([round(p[0],1),round(p[1],1)])
    if t.get('man_made')=='pier' and e['type']=='way':
        r=rings(e)[0][0]
        if len(r)>4 and math.dist(r[0],r[-1])<.1:
            c=cen(r);ds,i=near(*c)
            if ds<260 and min(near(*p)[0]-WI[near(*p)[1]] for p in r)>2:PI.append([v for p in dp(r[:-1],.3) for v in(round(p[0],1),round(p[1],1))])
# what lies under and beside the road, every sample: 1 under, 2 left, 4 right
def g(x,z):
    a,b=int((x-X0)/S),int((z-Z0)/S);return 0<=a<sz[0] and 0<=b<sz[1] and bool(land[b,a])
fl2=[]
for i in range(len(R)):
    a,b=R[i],R[min(i+1,len(R)-1)];tx,tz=b[0]-a[0],b[1]-a[1];l=math.hypot(tx,tz) or 1;w=WI[i]+2.5;fl2.append(int(g(a[0],a[1]))|2*int(g(a[0]+tz/l*w,a[1]-tx/l*w))|4*int(g(a[0]-tz/l*w,a[1]+tx/l*w)))
q=lambda r:[int(round(v*10)) for p in r for v in p]
def dl(r):
    o=q(r);return o[:2]+[o[i]-o[i-2] for i in range(2,len(o))]
out=dict(src='(c) OpenStreetMap contributors, ODbL',land=[dl(r) for r in LR],b=[[b['k'],int(b['h']*10),int(b['b']*10),b['hs'],b['s'][:3],int(b['rh']*10),b['c'],b['i'],dl(b['r'])]+[dl(o) for o in b['o']] for b in B],br=BR,tr=TR,pi=PI,f=fl2)
os.makedirs('../touring/assets/city',exist_ok=True);raw=json.dumps(out,separators=(',',':')).encode();f='../touring/assets/city/%s.json.gz'%C
open(f,'wb').write(gzip.compress(raw,9,mtime=0))
print(C,'buildings',len(B),'cut',n1,'verts',sum(len(b['r']) for b in B),'land rings',len(LR),sum(map(len,LR)),'bridges',len(BR),'trees',len(TR),'piers',len(PI),'KB',len(raw)//1024,'->',os.path.getsize(f)//1024)
# picture to look at
s=1.0;im=Image.new('RGB',(int((X1-X0)*s),int((Z1-Z0)*s)),(90,150,180));d=ImageDraw.Draw(im);t=lambda r:[((x-X0)*s,(z-Z0)*s) for x,z in r]
for r in sorted(LR,key=lambda r:-abs(area(r))):d.polygon(t(r),fill=(226,218,200) if area(r)>0 else (90,150,180))
CL=[(200,160,130),(214,120,80),(170,120,170),(230,200,90),(120,120,120),(160,160,160)]
for b in B:
    d.polygon(t(b['r']),fill=CL[b['k']%len(CL)],outline=(90,70,50))
    for o in b['o']:d.polygon(t(o),fill=(226,218,200))
for b in BR:
    x,z,a,l,w=b;d.line(t([(x-math.cos(a)*l/2,z-math.sin(a)*l/2),(x+math.cos(a)*l/2,z+math.sin(a)*l/2)]),fill=(220,0,0),width=3)
d.line(t([(p[0],p[1]) for p in R]),fill=(0,0,0),width=2);im.save('../../shots/gen_%s.png'%C)
