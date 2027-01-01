# the other MINIs, with the same surface kit as the Piccadilly: python3 mini2_build.py 3dr|clb|ace|cty  -> work/<id>_*.npz (then mini2_pack.py)
import sys,json,time;import mini as M;ID=sys.argv[1]
M.K=dict(cross=False,hx=(-.10,-.91),bounds=(-2.06,2.14,.10,1.50,-.02,.92),ant=-1.03,gar=True,rec=True,strip=True,sc=True,washer=True,fin=False,rails=False,sz=1.,
 jack=[((.05,.99),(.05,.02),.017),((.0,.5),(.99,.5),.030),((.17,.62),(.84,.97),.013),((.17,.38),(.95,.03),.013),((.15,.80),(.38,.99),.008),((.40,.60),(.95,.90),.008),((.15,.20),(.38,.02),.008),((.40,.40),(.98,.10),.008)],
 ex=[],rfog=.34,rwip=(1.075,1.10),slats=(.600,.562,.524,.486),panel=[(.462,1),(.40,.97),(.345,.86)],pf=(.385,.012),pr=(.795,-.004),lf=.728,lr=.936,name='',name_y=.706,name_z=(.35,.48),wip=(.57,.985),mir=(.545,1.0,.905),ms=1.,mb=(.548,.905,.80),
 floor=(-1.75,1.85,.17,.70),cab=(1.,0.,0.,1.),rear_seat=-.80,shelf=-1.42,vh=None,belt='Chrome',fog='round',skid=False,cpil=None,band=None,drl=None,zt=.760,wheel='5w',rail=None,tb=None,capex=None,mz=0.)
D=M.__dict__
if ID in('ace','cty'):exec(compile(open('minis/mcross.py').read(),'mcross','exec'),D)
exec(compile(open(f'minis/m{ID}.py').read(),ID,'exec'),D)
globals().update({k:v for k,v in D.items() if not k.startswith('__')});SZ=K['sz'];CR=K['cross']
T0=time.time();H=.012;O=Out();b=K['bounds']
P,F=mesh(f,b,H);P=project(f,P,3);F=orient(P,F,(0,.6,0))
import fast_simplification as fs_
P,F=fs_.simplify(P.astype(np.float32),F.astype(np.int32),target_reduction=.72,agg=4);P=project(f,P.astype(float),3);F=orient(P,F.astype(np.int64),(0,.6,0))
def C(fn,iso=0.):
    global P,F
    P,F,_=cut(P,F,fn,iso=iso,f=f)
n0=len(P);P,F,_=cut(P,F,lambda P:-P[:,2]);P[n0:,2]=0;F=F[P[F].mean(1)[:,2]>0]
RI=WR+.062;INA=2. if not CR else ARP
iarch=(lambda P:arch(P,True)-RI) if not CR else (lambda P:arch(P,True,ARP)-RI)
gapf=lambda P:np.minimum.reduce([r_gap(i)(P) for i in range(len(GAPS))]+[r_hatch(P),r_bump(P),r_hood(P)])
reg=[('Paint_ChiliRed',None,0,0),('Gap',gapf,0,0),('Plastic_Clad',r_sill,.004,.004),('Plastic_Clad',r_arch,.008,.005),('Plastic_Clad',r_lip,.005,.005),('Plastic_Clad',r_low,.004,.004)]
if K['rec']:reg.append(('Paint_Rec',rr(REC),-.010,.012))
if K['gar']:reg.append(('Gloss_Black2',rr(GAR),.014,.012))
if K['band']:
    _b=K['band'];BN=rpoly([(-_b[2],_b[0]),(_b[2],_b[0]),(_b[2],_b[1]),(-_b[2],_b[1])],.03);reg.append(('Gloss_Black2',rr(BN),.010,.008))
reg+=[('Gloss_Black',r_house,0,0),(K['belt'],r_belt,.003,.003),('Cowl',r_cowl,-.004,.004)]+[('Glass',r_win(i),-.004 if i<2 else -.003,.003) for i in range(len(WIN))]
if K['cpil']:
    _q=rpoly(K['cpil'],.012);reg.append(('Rim_Silver',lambda P:np.where((side_s(P)>-.03)&(P[:,1]>YB-.03),sdp(P[:,0],P[:,1],_q),BIG),.004,.004))
reg+=[('Glass_F',r_ws,-.003,.003),('Glass_R',r_rg,-.003,.003),('Paint_RoofC',lambda P:np.maximum(r_roof(P),.0),.003,.004)]
reg[-1]=('Paint_RoofC',r_roof,.003,.004)
X=[iarch,fr(HL),fr(FOG),fr(GRL),fr(INT),rr(TL)];reg+=[('X',x,0,0) for x in X]
for c_ in CL:C(c_)
for n,fn,d,b_ in reg[1:]:
    C(fn)
    if b_:C(fn,-b_)
print('cut',len(F),round(time.time()-T0,1))
cen=P[F].mean(1);lab=np.zeros(len(F),int);disp=np.zeros(len(P))
for i,(n,fn,d,b_) in enumerate(reg):
    if i==0:continue
    v=fn(cen);m=v<0
    if n=='Gap':m&=(lab<1)
    lab[m]=i;q=fn(P);w=np.clip(-q/b_,0,1) if b_ else (q<=1e-5)*1.
    if n=='X':continue
    k=q<1e-5
    if n=='Plastic_Clad':disp[k]=np.maximum(disp[k],d*w[k])
    elif d:disp[k]=disp[k]*(1-w[k])+d*w[k]
keep=np.array([reg[l][0]!='X' for l in lab]);F=F[keep];lab=lab[keep];N=normals(f,P);P=P+N*disp[:,None];fl=np.ptp(disp[F],axis=1)<1e-5
AL={'Paint_Rec':'Paint_ChiliRed','Gloss_Black2':'Gloss_Black'}
for i,(n,_,_,_) in enumerate(reg):
    m=lab==i
    if n=='X' or not m.any():continue
    n=AL.get(n,n);O.add(P,F[m&fl],n,N,True);O.add(P,F[m&~fl],n,None,True,50)
print('body',O.n,round(time.time()-T0,1))
# ---------------------------------------------------------------- inlays along x
FARX=2.6;RD=2.2
def onb(q,sx=1):
    q=np.asarray(q,float);return cast(f,np.stack([np.full(len(q),sx*FARX),q[:,1],q[:,0]],1),(-sx,0,0),0,RD,220)
def inlay(q,prof,sx=1,dep=None,mir=True,cen=None,ang=35):
    q=np.asarray(q,float);c=q.mean(0) if cen is None else np.array(cen);R=[];dv=np.array([-sx,0,0.]) if dep is None else np.array(dep,float)
    for s,d,_ in prof:R.append(onb(c+(q-c)*s,sx)+dv*d)
    m=len(q);i=1
    while i<len(prof):
        j=i
        while j+1<len(prof) and prof[j+1][2]==prof[i][2]:j+=1
        O.add(np.vstack(R[i-1:j+1]),gridF(j-i+2,m,True),prof[i][2],None,mir,ang);i=j+1
def cap(q,s,d,m,sx=1,dep=None,mir=True,cen=None,n=10,dome=0.):
    q=np.asarray(q,float);c=q.mean(0) if cen is None else np.array(cen);dv=np.array([-sx,0,0.]) if dep is None else np.array(dep,float);R=[]
    for k in range(n):
        t=1-k/(n-1)*.999;R.append(onb(c+(q-c)*s*t,sx)+dv*(d-dome*(1-t*t)))
    O.add(np.vstack(R),gridF(n,len(q),True),m,None,mir,60)
def ball(c,r,m,sq=(1,1,1),n=20,mir=True):
    u=np.linspace(0,np.pi,n//2+2);v=np.arange(n)/n*2*np.pi;G=np.stack([np.outer(np.sin(u),np.cos(v)),np.repeat(np.cos(u)[:,None],n,1),np.outer(np.sin(u),np.sin(v))],-1).reshape(-1,3)*r*np.array(sq)+np.array(c);Fg=gridF(len(u),n,True);O.add(G,orient(G,Fg,c),m,None,mir,80)
def blob(c,s,m,n=28,p=2.6,mir=True,cutx=None):
    u=np.linspace(-np.pi/2,np.pi/2,n//2+3);v=np.arange(n)/n*2*np.pi;pw=lambda a:np.sign(a)*np.abs(a)**(2/p);G=np.stack([np.outer(pw(np.cos(u)),pw(np.cos(v))),np.repeat(pw(np.sin(u))[:,None],n,1),np.outer(pw(np.cos(u)),pw(np.sin(v)))],-1).reshape(-1,3)
    if cutx is not None:G[:,0]=np.maximum(G[:,0],cutx)
    G=G*np.array(s)+np.array(c);Fg=gridF(len(u),n,True);O.add(G,orient(G,Fg,c),m,None,mir,45)
def B(c,s,m,r=.02,mir=False,rot=None):
    G,Fg=box((0,0,0),s,r)
    if rot:a=np.radians(rot);G=np.stack([G[:,0]*np.cos(a)-G[:,1]*np.sin(a),G[:,0]*np.sin(a)+G[:,1]*np.cos(a),G[:,2]],1)
    O.add(G+np.array(c),Fg,m,None,mir,50)
# headlamps
hm=HL.mean(0);hw=np.ptp(HL[:,0])/2;hh=np.ptp(HL[:,1])/2;dH=-normals(f,onb([hm]))[0]
if CR:dH=dH*.6+np.array([-1.,0,0])*.4
dH=dH/np.linalg.norm(dH)
rim='Chrome' if not CR else 'Gloss_Black'
inlay(HL,[(1.0,0,''),(1.0,-.004,rim),(.975,-.007,rim),(.950,-.003,rim),(.945,.004,rim)],dep=dH)
hc=onb([hm])[0];tz=np.array([0,0,1.])-dH*dH[2];tz/=np.linalg.norm(tz);ty=np.cross(tz,dH);ty*=np.sign(ty[1])
if not CR:
    inlay(HL,[(.945,.004,''),(.94,.030,'Gloss_Black'),(.86,.034,'Gloss_Black'),(.84,.032,'Gloss_Black')],dep=dH)
    inlay(HL,[(.84,.032,''),(.82,.022,'LED_Ring'),(.74,.018,'LED_Ring'),(.66,.022,'LED_Ring'),(.645,.032,'LED_Ring')],dep=dH)
    inlay(HL,[(.645,.032,''),(.60,.055,'Lamp_Bowl'),(.45,.070,'Lamp_Bowl'),(.2,.075,'Lamp_Bowl'),(.001,.076,'Lamp_Bowl')],dep=dH);hc=hc+dH*.052
    for a,b_,r,m in[(-.028,.012,.030,'Lamp_Lens'),(.034,.012,.030,'Lamp_Lens'),(.0,-.040,.020,'LED_Main'),(-.045,-.034,.016,'Lamp_Lens'),(.045,-.034,.016,'Lamp_Lens')]:ball(hc+tz*a+ty*b_,r,m)
    for a,b_,w,h in[(0,.050,.13,.006),(0,-.012,.14,.005),(.003,.02,.006,.07)]:
        G,Fg=box((0,0,0),(h,h,w) if w>h*2 else (h,h,w));e=np.stack([dH,ty,tz],1);O.add(hc-dH*.012+tz*a+ty*b_+G@e.T,Fg,'Chrome',None,True)
else:
    inlay(HL,[(.945,.004,''),(.93,.030,'Gloss_Black'),(.90,.034,'Gloss_Black')],dep=dH)
    inlay(HL,[(.90,.034,''),(.89,.022,'LED_Ring'),(.835,.020,'LED_Ring'),(.82,.034,'LED_Ring')],dep=dH)
    inlay(HL,[(.82,.034,''),(.78,.050,'Gloss_Black'),(.45,.056,'Gloss_Black'),(.001,.058,'Gloss_Black')],dep=dH)
    for b_ in K['drl']:
        zz=np.linspace(-.70,.70,15)*hw;p=onb(np.stack([hm[0]+zz,np.full(15,hm[1]+b_*hh)],1))+dH*.030;G,Fg=tube(p,.0065,8);O.add(G,orient(G,Fg,p.mean(0)),'LED_Ring',None,True)
    hc=hc+dH*.045
    for a in(-.42,.06,.50):ball(onb([(hm[0]+a*hw,hm[1]+.15*hh)])[0]+dH*.040,.026,'Lamp_Lens');ball(onb([(hm[0]+a*hw,hm[1]+.15*hh)])[0]+dH*.024,.009,'LED_Main')
cap(HL,.962,-.0055,'Lens',dep=dH,n=22,dome=.026 if not CR else .008)
if K['fog']=='round':
    inlay(FOG,[(1.0,0,''),(.97,.006,'Paint_ChiliRed'),(.90,.012,'Paint_ChiliRed')]);inlay(FOG,[(.90,.012,''),(.89,.008,'Gloss_Black'),(.80,.009,'Gloss_Black')]);inlay(FOG,[(.80,.009,''),(.78,.014,'Chrome'),(.70,.020,'Chrome'),(.5,.040,'Lamp_Bowl'),(.001,.050,'Lamp_Bowl')]);cap(FOG,.82,.007,'Lens',dome=.004);ball(onb([FOG.mean(0)])[0]+np.array([-.03,0,0]),.020,'LED_Fog')
else:inlay(FOG,[(1.0,0,''),(1.0,-.004,'Gloss_Black'),(.90,-.004,'Gloss_Black'),(.86,.030,'Gloss_Black'),(.80,.050,'Mesh_Black'),(.001,.050,'Mesh_Black')])
# grille
def inset(q,d):
    t=np.roll(q,-1,0)-np.roll(q,1,0);n=np.stack([-t[:,1],t[:,0]],1);n/=np.linalg.norm(n,axis=1)[:,None];n*=np.sign(((q.mean(0)-q)*n).sum(1).mean());return q+n*np.asarray(d).reshape(-1,1)
gmx=np.abs(GRL[:,0]).max();gcy=(GRL[:,1].max()+GRL[:,1].min())/2
gwd=.028+.010*np.clip(np.abs(GRL[:,0])/gmx,0,1)**4 if not CR else np.full(len(GRL),.030)
ks=[(0,.002),(0,-.010),(.12,-.015),(.34,-.0185),(.62,-.018),(.86,-.013),(1.,-.004),(1.01,.012)];R=[onb(inset(GRL,gwd*k))-[d,0,0] for k,d in ks]
O.add(np.vstack(R),gridF(len(R),len(GRL),True),'Chrome',None,False,50);GRI=inset(GRL,gwd*1.01)
inlay(GRI,[(1.,.012,''),(.99,.032,'Gloss_Black'),(.90,.038,'Mesh_Black'),(.6,.040,'Mesh_Black'),(.3,.040,'Mesh_Black'),(.001,.040,'Mesh_Black')],mir=False,cen=(0,gcy))
def gw_at(y):
    k=np.where(np.diff(np.sign(np.r_[GRL[:,1],GRL[0,1]]-y)))[0]%len(GRL);return np.abs(GRL[k,0]).max()-.045
for y in K['slats']:
    h=.022;w=gw_at(y)-.004;zz=np.linspace(-w,w,61);b_=onb(np.stack([zz,np.full(61,y)],1));sec=[(.030,.55),(.012,.50),(.006,.2),(.006,-.2),(.012,-.5),(.030,-.55)];G=np.stack([np.stack([b_[:,0]-dx,np.full(61,y)+dy*h-.006*(zz/.55)**2,zz],1) for dx,dy in sec]);O.add(G.reshape(-1,3),gridF(6,61),'Gloss_Black',None,False,50)
pw_=gw_at(K['panel'][0][0])+.002;zz=np.linspace(-pw_,pw_,41);b_=[onb(np.stack([zz*k,np.full(41,y)],1))-[.022 if not CR else .012,0,0] for y,k in K['panel']];O.add(np.vstack(b_),gridF(len(b_),41),'Gloss_Black' if not CR else 'Paint_ChiliRed')
if CR:
    for sy in(0,-1):O.add(np.vstack([b_[sy],b_[sy]-[.03,0,0]]),gridF(2,41),'Gloss_Black')
# lower intake
ic=(0,INT[:,1].mean());inlay(INT,[(1.0,0,''),(.985,.010,'Plastic_Clad'),(.965,.050,'Plastic_Clad'),(.95,.055,'Mesh_Black'),(.5,.055,'Mesh_Black'),(.001,.055,'Mesh_Black')],mir=False,cen=ic)
iy=INT[:,1].min(),INT[:,1].max();iw=np.abs(INT[:,0]).max()-.035
for q in(.75,.5,.25):
    y=iy[0]+(iy[1]-iy[0])*q;zz=np.linspace(-iw,iw,31);b_=onb(np.stack([zz,np.full(31,y)],1));G,Fg=tube(b_-[.026,0,0],.0035,6);O.add(G,orient(G,Fg,(0,y,0)),'Plastic_Clad')
if K['skid']:
    for sx,y0,y1,w in((1,.285,.255,.44),(-1,.40,.335,.42)):
        zz=np.linspace(-1,1,33);L=[onb(np.stack([zz*w*k,np.full(33,y)],1),sx)+[sx*o_,0,0] for y,k,o_ in((y0+.004,1.04,-.004),(y0,1.02,.012),((y0+y1)/2,1.,.014),(y1,.96,.010),(y1-.004,.94,-.02))];G=np.vstack(L);Fg=gridF(5,33);n=np.cross(G[Fg[:,1]]-G[Fg[:,0]],G[Fg[:,2]]-G[Fg[:,0]]).sum(0);O.add(G,Fg if n[0]*sx>0 else Fg[:,::-1],'Rim_Silver',None,False,40)
# tail lamps
rim='Chrome' if not CR else 'Gloss_Black'
inlay(TL,[(1.0,0,''),(1.0,-.004,rim),(.965,-.010,rim),(.90,-.009,rim),(.885,-.002,rim)],-1);inlay(TL,[(.885,-.002,''),(.875,.020,'Gloss_Black'),(.86,.024,'Tail_Smoke'),(.45,.026,'Tail_Smoke'),(.001,.026,'Tail_Smoke')],-1)
tq=TL.mean(0)+(TL-TL.mean(0))*.80;zi,zo=tq[:,0].min()+.004,tq[:,0].max()-.004;yb,yt=tq[:,1].min()+.004,tq[:,1].max()-.004
def clipq(p):# keep the light bars inside the lens
    c=TL.mean(0);p=np.array(p,float)
    for _ in range(30):
        if sdp(p[:1],p[1:],TL)[0]<-.020:break
        p=c+(p-c)*.96
    return p
def bar(a,b,w,d=.010):
    a,b=[clipq((zi+(zo-zi)*q[0],yb+(yt-yb)*q[1])) for q in(a,b)];u=(b-a)/np.linalg.norm(b-a);n=np.array([-u[1],u[0]])*w/2;L=[]
    for s in np.linspace(0,1,15):
        for t in(-1,-.8,.8,1):L.append(np.r_[a+(b-a)*s+n*t,.002 if abs(t)==1 else 0])
    L=np.array(L);g=onb(L[:,:2],-1)+np.stack([d+L[:,2]*1.5,0*L[:,0],0*L[:,0]],1);O.add(g,gridF(15,4),'Tail_Line',None,True)
for k,q in enumerate(K['jack'] or K['tb']):bar(*q,d=.010-.0004*k)
cap(TL,.885,-.003,'Lens_Red',-1,dome=.003)
if K['rfog']:
    y=K['rfog'];RF=rpoly([(-.115,y+.022),(.115,y+.022),(.115,y-.022),(-.115,y-.022)],.021);inlay(RF,[(1.0,-.004,''),(1.0,-.010,'Gloss_Black'),(.93,-.008,'Gloss_Black'),(.92,-.001,'Tail_Red'),(.001,-.002,'Tail_Red')],-1,mir=False)
for z_,y_ in K['ex']:
    ex=onb([(z_,y_)],-1)[0];G,Fg=revolve([(.044,-.12),(.044,.012),(.042,.018),(.038,.018),(.036,.012),(.036,-.10),(.001,-.10)],40);G=np.stack([-G[:,2],G[:,1],G[:,0]],1)+[ex[0]+.012,ex[1],ex[2]];O.add(G,Fg,'Chrome');G,Fg=revolve([(.058,.0),(.056,.006),(.050,.006),(.046,-.03)],40);G=np.stack([-G[:,2],G[:,1],G[:,0]],1)+ex-[.004,0,0];O.add(G,Fg,'Gloss_Black')
# wheel houses
for xc in(XF,XR):
    t=np.linspace(-.42,np.pi+.42,60);rad=np.where(t<0,1/np.maximum(np.cos(t),.2),np.where(t>np.pi,1/np.maximum(-np.cos(t),.2),1.))
    if CR:rad=np.where((t>0)&(t<np.pi),(np.abs(np.cos(t))**ARP+np.abs(np.sin(t))**ARP)**(-1/ARP),rad)
    edge=np.stack([xc+RI*rad*np.cos(t),WR+RI*rad*np.sin(t)],1);A=cast(f,np.stack([edge[:,0],edge[:,1],np.full(60,1.3)],1),(0,0,-1),0,.9,120);A=A+normals(f,A)*.008;R=[A,A-[0,0,.03],A-[0,0,.27]];R[1][:,:2]+=(R[1][:,:2]-[xc,WR])*.02
    O.add(np.vstack(R[:2]),gridF(2,60),'Plastic_Clad',None,True);O.add(np.vstack(R[1:]+[np.tile([xc,WR,A[:,2].mean()-.27],(60,1))]),gridF(3,60),'WheelWell',None,True)
x0,x1,y,zf=K['floor'];G=np.array([(x,y,z) for x in np.linspace(x0,x1,9) for z in(-zf,-.3,.3,zf)]);O.add(G,gridF(9,4),'WheelWell')
def onside(x,y,off=0):A=np.stack([np.broadcast_to(x,np.shape(y)) if np.ndim(x)==0 else x,y,np.full(len(y),1.3)],1).astype(float);p=cast(f,A,(0,0,-1),0,.9,120);return p+normals(f,p)*off
if not CR:stY=lambda x:.821-.033*x
for x0 in K['hx']:
    t=np.linspace(-1,1,25);xx=x0+.118*t;b_=onside(xx,stY(xx));n=normals(f,b_)
    if CR: # flush pulls
        q=rpoly([(x0-.115,stY(x0)+.016),(x0+.115,stY(x0)+.014),(x0+.115,stY(x0)-.016),(x0-.115,stY(x0)-.014)],.014);c=q.mean(0);O.add(np.vstack([onside(c[0]+(q[:,0]-c[0])*k,c[1]+(q[:,1]-c[1])*k,o_) for k,o_ in((1,0),(.98,.010),(.9,.013),(.001,.014))]),gridF(4,len(q),True),'Paint_ChiliRed',None,True,40)
        g=[onside(q[:,0]+(q[:,0]-c[0])*k,q[:,1]+(q[:,1]-c[1])*k*4,.0012) for k in(0,.028)];O.add(np.vstack(g[::-1]),gridF(2,len(q),True),'Gap',None,True);continue
    off=.030-.022*np.abs(t)**4;rad=.0115*(1-.45*np.abs(t)**6);G,Fg=tube(b_+n*off[:,None],rad,12,flat=.75);O.add(G,orient(G,Fg,b_.mean(0)+n.mean(0)*.03),'Chrome',None,True,60)
    r=np.linspace(0,1,6)[1:];th=np.arange(28)/28*2*np.pi;S=[]
    for a in r[::-1]:q=np.stack([x0+.052*a*np.cos(th),stY(x0)-.002+.042*a*np.sin(th)],1);S.append(onside(q[:,0],q[:,1],.0015))
    O.add(np.vstack(S),gridF(5,28,True),'Paint_Shade',None,True)
if K['vh']:
    for z_,y_ in K['vh']:
        yy=np.linspace(y_-.075,y_+.075,17);b_=onb(np.stack([np.full(17,z_),yy],1),-1);G,Fg=tube(b_-[.022,0,0]+np.stack([.018*np.abs(np.linspace(-1,1,17))**4,0*yy,0*yy],1),.012,12,up=(0,0,1));O.add(G,orient(G,Fg,b_.mean(0)-[.022,0,0]),'Chrome',None,True,60)
if K['sc']:
    sc=rpoly([(.995,.812),(.845,.816),(.810,.788),(.840,.757),(.985,.742),(1.02,.752)],[.018,.02,.01,.015,.01,.01]);c=np.array([.915,.780]);S_=lambda k,o_:onside(c[0]+(sc[:,0]-c[0])*k,c[1]+(sc[:,1]-c[1])*k,o_)
    O.add(np.vstack([S_(k,o_) for k,o_ in[(1,0),(1,.006),(.93,.009),(.86,.007),(.84,.003)]]),gridF(5,len(sc),True),'Chrome',None,True);O.add(np.vstack([S_(k,.003) for k in(.84,.4,.001)]),gridF(3,len(sc),True),'Gloss_Black',None,True)
    for y_ in(.772,.790):xx=np.linspace(.865,.975,12);b_=onside(xx,np.full(12,y_)-.05*(xx-.92)*0,.005);G,Fg=tube(b_,.0032,6);O.add(G,orient(G,Fg,b_.mean(0)),'Chrome',None,True)
if K['strip']: # chrome along the back edge of the bonnet
    _c=[]
    for _q in np.linspace(0,.80*SZ,81):
        _x=np.linspace(1.35,.56,320);_p=cast(f,np.stack([_x,np.full(320,1.6),np.full(320,_q)],1),(0,-1,0),0,1.2,160);_v=r_house(_p)-belto(_p);_i=np.where((_v[:-1]>0)&(_v[1:]<=0)&(_p[1:,1]>.86))[0]
        if len(_i):_i=_i[0];_c.append(_p[_i]+(_p[_i+1]-_p[_i])*_v[_i]/(_v[_i]-_v[_i+1]))
    _c=np.array(_c);_c=np.array([_c[max(0,i-2):i+3].mean(0) if 1<i<len(_c)-2 else _c[i] for i in range(len(_c))]);_c=np.vstack([_c[::-1],_c[1:]*[1,1,-1]]);_m=normals(f,_c);G,Fg=tube(_c+_m*.0015,.0065,10);O.add(G,orient(G,Fg,_c.mean(0)-[0,.3,0]),'Chrome',None,False,60)
if K['washer']:_q=cast(f,np.array([[1.10,1.6,.245]]),(0,-1,0),0,1.2,160)[0];blob(_q+[0,.002,0],(.020,.007,.012),'Plastic_Black',14,2.2)
ms=K['ms'];mc=np.array(K['mir'])+[0,0,K['mz']];mb=np.array(K['mb']);blob(mc,(.090*ms,.083*ms,.128*ms),'Paint_RoofC',40,2.35,True,-.62);blob(mc-[.052*ms,0,0],(.012,.066*ms,.108*ms),'Mirror',32,3.2)
G,Fg=tube(np.array([mb,mb*.4+(mc-[0,.065,.03])*.6-[0,.02,0],mc-[0,.065,.03]]),np.array([.045,.042,.034]),14,flat=.6);O.add(G,orient(G,Fg,G.mean(0)),'Plastic_Black',None,True);G,Fg=tube(np.array([mc-[0,.075,0],mc-[0,.060,0]]),.06,18,up=(1,0,0));O.add(G,orient(G,Fg,G.mean(0)),'Plastic_Black',None,True)
rfy=lambda x,z:cast(f,np.array([[x,1.9,z]]),(0,-1,0),0,.9,120)[0]
a=rfy(K['ant'],0)
if K['fin']:
    n=22;u=np.linspace(0,1,n);w=np.sin(u*np.pi)**.6;hgt=.062*np.clip(np.minimum((1-u)*1.6,u*9),0,1);L=[np.stack([a[0]+.085-.17*u,a[1]-.006+hgt*k-.02*(u-.5)**2,s*.021*w*(1-k)**.6],1) for s,k in((1,0),(1,.35),(1,.7),(1,.93),(0,1),(-1,.93),(-1,.7),(-1,.35),(-1,0))];G=np.vstack(L);Fg=gridF(9,n);O.add(G,orient(G,Fg,a),'Gloss_Black',None,False,60)
else:blob(a+[0,.006,0],(.055,.022,.024),'Plastic_Black',20,2.2,False);G,Fg=tube([a+[-.01,.02,0],a+[-.045,.24,0]],[.0035,.0018],8,up=(1,0,0));O.add(G,orient(G,Fg,G.mean(0)),'Plastic_Black')
if K['rails']:
    x1,x0,z0,h=K['rail'];xx=np.linspace(x1,x0,40);b_=cast(f,np.stack([xx,np.full(40,1.95),z0-.03*ss(-.9,x0,xx)],1),(0,-1,0),0,.9,140);u=np.linspace(-1,1,40);G,Fg=tube(b_+np.stack([0*u,h*(1-np.abs(u)**9)+.002,0*u],1),.0135,10,flat=.8);O.add(G,orient(G,Fg,b_.mean(0)+[0,h,0]),'Rim_Silver',None,True,60)
wx,wy=K['wip']
for z0,z1 in((.10*SZ,.62*SZ),(-.50*SZ,.04)):
    zz=np.linspace(z0,z1,20);b_=cast(f,np.stack([np.full(20,wx+.93),wy+.012*np.sin(np.linspace(0,np.pi,20)),zz],1),(-1,0,0),0,1.2,160);b_=b_+normals(f,b_)*.012;G,Fg=tube(b_,.006,6);O.add(G,orient(G,Fg,b_.mean(0)),'Plastic_Black')
ry=K['rwip'] or ((RG[0]+.012,RG[0]+.035) if CR else None)
if ry:b_=cast(f,np.stack([np.full(16,-FARX),np.linspace(ry[0],ry[1],16),np.linspace(.0,-.36,16)],1),(1,0,0),0,RD,220);b_+=normals(f,b_)*.015;G,Fg=tube(b_,np.linspace(.010,.005,16),8);O.add(G,orient(G,Fg,b_.mean(0)),'Plastic_Black')
# ---------------------------------------------------------------- cabin, in the 5-door's coordinates, then fitted to the car
body=O;O=Out()
for x0,k in((.02,1),(K['rear_seat'],.94)):
    B((x0,.44,.36),(.50,.14,.50),'Int_Seat',.05,True,6);B((x0-.27,.76,.36),(.13,.60*k,.48),'Int_Seat',.05,True,14);B((x0-.355,1.12*k**.5,.36),(.09,.17,.25),'Int_Seat',.04,True,14)
    for q in(-.215,.215):B((x0-.235,.74,.36+q),(.13,.50*k,.07),'Int_Seat',.03,True,14)
dz=np.linspace(-.70,.70,41);sec=[(.98,.93),(.80,.985),(.62,.985),(.545,.965),(.525,.93),(.53,.86),(.55,.80),(.58,.70),(.62,.60)]
G=np.stack([np.stack([np.full(41,x),np.full(41,y)-.035*(dz/.7)**4+(.022*np.exp(-((dz-.36)/.19)**4) if i in(1,2,3) else 0),dz],1) for i,(x,y) in enumerate(sec)]);O.add(G.reshape(-1,3),gridF(9,41),'Int_Dash',None,False,60)
def disc(c,prof,m,tilt=14,n=48,mir=False):
    G,Fg=revolve(prof,n);a=np.radians(tilt);x=-G[:,2];y=G[:,1];G=np.stack([x*np.cos(a)-y*np.sin(a)*-1*-1,y*np.cos(a)+x*-np.sin(a),G[:,0]],1);O.add(G+np.array(c),Fg,m,None,mir,50)
cc=(.515,.875,0);disc(cc,[(.128,-.05),(.128,.012),(.124,.018),(.116,.018),(.112,.010)],'Chrome' if not CR else 'Gloss_Black');disc(cc,[(.112,.010),(.100,.012),(.098,.004)],'LED_Amb');disc(cc,[(.098,.004),(.001,.004)],'Gloss_Black')
for z in(-.62,.62):disc((.52,.875,z),[(.062,-.03),(.062,.010),(.056,.013),(.050,.008),(.045,-.01),(.001,-.012)],'Gloss_Black');disc((.52,.875,z),[(.050,.009),(.047,.012),(.044,.008)],'Chrome')
B((.522,.895,-.33),(.03,.085,.36),'Gloss_Black',.012);B((.515,.70,0),(.06,.09,.24),'Int_Dash',.02)
for z in(-.07,0,.07):disc((.483,.715,z),[(.026,0),(.026,.012),(.022,.015),(.001,.015)],'Chrome',8,24)
B((.20,.46,0),(.80,.26,.20),'Int_Dash',.04);ball((.16,.66,0),.026,'Gloss_Black',mir=False);G,Fg=tube([(.18,.58,0),(.16,.66,0)],.012,8,up=(1,0,0));O.add(G,orient(G,Fg,G.mean(0)),'Chrome')
B((.10,.62,.70),(1.0,.60,.05),'Int_Dash',.02,True);B((.05,.70,.655),(.55,.05,.06),'Int_Seat',.02,True);B((K['rear_seat']+.05,.65,.70),(.60,.55,.05),'Int_Dash',.02,True);B((K['rear_seat']-.38,.70,0),(.06,.50,1.26),'Int_Seat',.03,False,14)
G=np.array([(x,.26,z) for x in(K['floor'][0]+.15,-.5,.6,1.0) for z in(-.74,0,.74)]);O.add(G,gridF(4,3)[:,::-1],'Int_Dash');G=np.array([(x,y,z) for x,y in((1.0,.26),(.94,.86)) for z in(-.72,0,.72)]);O.add(G,gridF(2,3),'Int_Dash')
B((.335,1.255,0),(.03,.065,.23),'Gloss_Black',.02);B((.318,1.255,0),(.004,.052,.21),'Mirror',.001)
sx,dx,dy,szc=K['cab'];cab=O;O=body
for p,n,m,f_ in zip(cab.P,cab.N,cab.M,cab.F):
    pass
Pc,Nc,Mc,Fc=cab.get()
Pc=Pc*[sx,1,szc*SZ]+[dx,dy,0]
for i,n in enumerate(cab.names):
    k=Mc[Fc[:,0]]==i
    if k.any():O.add(Pc,Fc[k],n,Nc)
B((K['shelf'],stY(0)+.11+0*dy if not CR else YB-.10,0),(.42 if not CR else .60,.02,1.10*szc*SZ),'Int_Dash',.008)
# steering wheel
S=Out();O=S;t=np.linspace(0,2*np.pi,64,endpoint=False);G,Fg=tube(np.stack([0*t,.183*np.cos(t),.183*np.sin(t)],1),.0165,14,True,1.,(1,0,0));O.add(G,Fg,'Int_Wheel',None,False,60);blob((-.012,0,0),(.030,.062,.072),'Int_Dash',26,2.6,False)
for a in(0,180,270):
    a=np.radians(a);d=np.array([0,np.sin(a),np.cos(a)]);G,Fg=tube([d*.05,d*.12+[.004,0,0],d*.178],[.024,.018,.020],10,flat=.35,up=(1,0,0));O.add(G,orient(G,Fg,d*.11),'Int_Dash' if a<3.5 else 'Chrome')
G,Fg=revolve([(.027,0),(.026,.004),(.001,.004)],30);O.add(np.stack([-.040-G[:,2],G[:,1],G[:,0]],1),Fg,'Chrome')
# ---------------------------------------------------------------- wheel: tyre radius WR, rim radius per design. axle along z, outside = +z
W=Out();O=W;DES={'5w':(.2010,5,[((.080,-.007),(.080,.007),(.172,.060),(.178,0),(.172,-.060))]),
 'star':(.2140,5,[((.075,.004),(.180,.040),(.186,.060),(.178,.078),(.080,.016)),((.075,-.004),(.080,-.016),(.178,-.078),(.186,-.060),(.180,-.040)),((.120,.0),(.182,.024),(.185,0),(.182,-.024))]),
 'turb':(.2290,5,[((.070,-.010),(.070,.012),(.180,.092),(.196,.060),(.120,.010)),((.130,-.006),(.192,.036),(.197,0),(.186,-.050),(.118,-.022))])}[K['wheel']]
RB,NS,HO=DES;g=RB/.2010;TW=1. if not CR else 1.06;r0=RB-.003;top=WR-.005
def tp(k):return r0+(top-r0)*k
pr=[(r0,.078),(r0+.007,.086),(tp(.24),.0895),(tp(.46),.0890),(tp(.69),.084),(tp(.84),.076),(tp(.94),.066),(top,.056)];tr=[]
for a,b_ in[(.056,.034),(.028,.004),(-.004,-.028),(-.034,-.056)]:
    e=lambda h:top+.005*(1-(h/.06)**2);tr+=[(e(a),a),(e(b_),b_)]
    if b_>-.05:tr+=[(e(b_)-.007,b_-.001),(e(b_)-.007,b_-.005)]
G,Fg=revolve([(r,h*TW) for r,h in pr+tr+[(tp(.94),-.066),(tp(.71),-.084),(tp(.32),-.088),(r0,-.078)]],96);O.add(G,Fg,'Tire',None,False,28)
s_=lambda q:[(r+RB-.201,h*TW) for r,h in q];G,Fg=revolve(s_([(.198,.078),(.203,.082),(.2015,.0865),(.196,.0865),(.188,.080),(.184,.072)]),96);O.add(G,Fg,'Rim_Silver',None,False,40);G,Fg=revolve(s_([(.186,.074),(.176,.02),(.176,-.06),(.198,-.078)]),64);O.add(G,Fg,'Rim_Dark',None,False,40)
nr,na=44,320;rr_=np.linspace(.034,.187*g,nr);th=np.arange(na)/na*2*np.pi;Rg,Tg=np.meshgrid(rr_,th,indexing='ij');pol=lambda P:(np.hypot(P[:,0],P[:,1]),np.arctan2(P[:,1],P[:,0]))
def hz(r,t):r=r/g;return (.052+.028*ss(.05,.18,r))*TW
HP=[rpoly(np.array(q)*g,.008*g,6) for q in HO];ph=np.pi/NS
def hole(P):
    r,t=pol(P);a=np.angle(np.exp(1j*((t-ph)*NS)))/NS;return np.minimum.reduce([sdp(r*np.cos(a),r*np.sin(a),q) for q in HP])
def lug(P):r,t=pol(P);a=np.angle(np.exp(1j*(t*5)))/5;return np.hypot(r*np.cos(a)-.052,r*np.sin(a))-.0085
G=np.stack([Rg*np.cos(Tg),Rg*np.sin(Tg),hz(Rg,Tg)],-1).reshape(-1,3);Fg=gridF(nr,na,True)
for fn in(hole,lambda P:hole(P)-.004,lug):G,Fg,_=cut(G,Fg,fn)
c=G[Fg].mean(1);k=hole(c)>0;hv=hole(G);r,t=pol(G);G[:,2]=hz(r,t)-.005*np.clip(1-hv/.004,0,1)**2*(hv>=-1e-6);l=lug(c)<0;O.add(G,Fg[k&~l],'Rim_Silver',None,False,32);g2=G.copy();g2[:,2]-=.012;O.add(g2,Fg[k&l],'Rim_Dark')
for q in HP:
    e=np.vstack([q,q[:1]]);st=np.sqrt(((e[1:]-e[:-1])**2).sum(1));tt=np.r_[0,np.cumsum(st)];u=np.linspace(0,tt[-1],70)[:-1];e=np.stack([np.interp(u,tt,e[:,0]),np.interp(u,tt,e[:,1])],1)
    for i in range(NS):
        a=ph+i*2*np.pi/NS;x=e[:,0]*np.cos(a)-e[:,1]*np.sin(a);y=e[:,0]*np.sin(a)+e[:,1]*np.cos(a);z=hz(np.hypot(x,y),0)-.005;w=np.vstack([np.stack([x,y,z],1),np.stack([x*.985,y*.985,z-.030],1)]);O.add(w,gridF(2,69,True),'Rim_Dark' if K['wheel']!='5w' else 'Rim_Silver',None,False,40)
for i in range(5):
    b_=i*2*np.pi/5;G,Fg=revolve([(.0075,-.006),(.0075,.006),(.004,.008),(.001,.008)],10);O.add(G+[.052*np.cos(b_),.052*np.sin(b_),hz(np.array(.052),0)-.012],Fg,'Rim_Dark')
G,Fg=revolve([(.036,.048),(.035,.055),(.031,.057),(.028,.055),(.001,.056)],40);G[:,2]*=TW;O.add(G,Fg,'Rim_Silver',None,False,40);G,Fg=revolve([(.0275,.0575),(.001,.0585)],32);G[:,2]*=TW;O.add(G,Fg,'Gloss_Black')
J=Out();O=J;G,Fg=revolve([(.140,.004),(.140,.012),(.080,.012),(.078,.030),(.001,.030)],56);O.add(G*[g,g,1],Fg,'Disc',None,False,30);B((-.085,.085,.012),(.075,.12,.055),'Rim_Dark',.012,False,45)
print('built',round(time.time()-T0,1),[(n,x.n,sum(map(len,x.F))) for n,x in(('body',body),('wheel',W))])
# ---------------------------------------------------------------- decals
DEC=[];O=body
def flat(name,c,w,h,s):
    c=np.array(c,float);DEC.append((name,np.array([(c[0],c[1]-h/2,c[2]-s*w/2),(c[0],c[1]-h/2,c[2]+s*w/2),(c[0],c[1]+h/2,c[2]+s*w/2),(c[0],c[1]+h/2,c[2]-s*w/2)]),np.tile([s,0,0.],(4,1)),np.array([(1,0),(0,0),(0,1),(1,1)],float),np.array([(0,1,2),(0,2,3)])))
for s,(y_,o_) in((1,K['pf']),(-1,K['pr'])):
    q=onb([(z,y_+d) for z in(-.16,0,.16) for d in(-.08,0,.08)],s)[:,0]*s;x=(q.max()+max(o_*s if s>0 else -o_*0,0)+.004)*s;flat('plate',(x+.007*s,y_,0),.33,.165,s);B((x,y_,0),(.012,.172,.337),'Plastic_Black',.004)
def patch(name,z,y,sx,w,h,off,nu=10,nv=5):
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');u=u.ravel();v=v.ravel();q=onb(np.stack([z+((.5-u) if sx>0 else (u-.5))*w,y+(v-.5)*h],1),sx);n=normals(f,q);DEC.append((name,q+n*off,n,np.stack([u,v],1),gridF(nu,nv)))
patch('logo',0,K['lf'],1,.120,.024,.004)
if K['lr']:patch('logo',0,K['lr'],-1,.130,.040,.022 if K['gar'] else .012)
if K['name']:
    a,b_=K['name_z'];patch(K['name'],(a+b_)/2,K['name_y'],-1,b_-a,(b_-a)*{'clubman':.12,'aceman':.14,'countryman':.105}[K['name']],K.get('name_off',.0175) if K['band'] else .0025,28,5)
else:patch('cooper',.415,.706,-1,.130,.032,.0015)
xm=(XF+XR)/2;out={}
for n,x in(('CarBody',body),('Steer',S),('Wheel',W),('Brake',J)):
    p=list(x.get())
    if n=='CarBody':p[0]=p[0]-[xm,0,0]
    for k,v in zip('PNMF',p):out[f'{n}_{k}']=v
np.savez(f'/root/gt/work/{ID}_raw.npz',**out)
import pickle;pickle.dump(dict(dec=[(a,b_-[xm,0,0],c,d,e) for a,b_,c,d,e in DEC],mats={n:x.names for n,x in(('CarBody',body),('Steer',S),('Wheel',W),('Brake',J))},XF=XF-xm,XR=XR-xm,WR=WR,zt=K['zt']*SZ,cab=[sx,dx-xm,dy,szc*SZ],dim=[float(np.ptp(out['CarBody_P'][:,0])),float(out['CarBody_P'][:,2].max()*2),float(cast(f,np.array([[-.4,1.9,0]]),(0,-1,0),0,.9,120)[0][1])]),open(f'/root/gt/work/{ID}_x.pkl','wb'));print('done',round(time.time()-T0,1))
