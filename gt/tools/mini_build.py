from mini import *
import json,sys
T0=time.time();H=float(sys.argv[1]) if len(sys.argv)>1 else .012
O=Out()
P,F=mesh(f,(-2.06,2.14,.10,1.50,-.02,.92),H);P=project(f,P,3);F=orient(P,F,(0,.6,0));
import fast_simplification as fs_
P,F=fs_.simplify(P.astype(np.float32),F.astype(np.int32),target_reduction=.72,agg=4);P=project(f,P.astype(float),3);F=orient(P,F.astype(np.int64),(0,.6,0));print('mc',len(F),round(time.time()-T0,1))
D0=np.zeros
ops=[] # (region fn, material, offset, bevel)
def C(fn,iso=0.):
    global P,F
    P,F,_=cut(P,F,fn,iso=iso,f=f)
n0=len(P);P,F,_=cut(P,F,lambda P:-P[:,2]);P[n0:,2]=0;F=F[P[F].mean(1)[:,2]>0]
reg=[('Paint_ChiliRed',None,0,0),
 ('Gap',lambda P:np.minimum.reduce([r_gap(0)(P),r_gap(1)(P),r_gap(2)(P),r_gap(3)(P),r_hatch(P),r_bump(P),r_hood(P)]),0,0),
 ('Plastic_Clad',r_sill,.004,.004),('Plastic_Clad',r_arch,.008,.005),('Plastic_Clad',r_lip,.005,.005),('Plastic_Clad',r_low,.004,.004),
 ('Paint_Rec',rr(REC),-.010,.012),('Gloss_Black2',rr(GAR),.014,.012),
 ('Gloss_Black',r_house,0,0),('Chrome',r_belt,.003,.003),('Cowl',r_cowl,-.004,.004),
 ('Glass',r_win(0),-.004,.003),('Glass',r_win(1),-.004,.003),('Glass',r_win(2),-.003,.003),('Glass_F',r_ws,-.003,.003),('Glass_R',r_rg,-.003,.003),
 ('Paint_White',r_roof,.003,.004),
 ('X',lambda P:arch(P,True)-.366,0,0),('X',fr(HL),0,0),('X',fr(FOG),0,0),('X',fr(GRL),0,0),('X',fr(INT),0,0),('X',rr(TL),0,0)]
gm=lambda P:np.minimum.reduce([r_gap(i)(P) for i in range(4)]+[r_hatch(P),r_bump(P),r_hood(P)])
for c_ in CL:C(c_)
for n,fn,d,b in reg[1:]:
    C(fn)
    if b:C(fn,-b)
print('cut',len(F),round(time.time()-T0,1))
cen=P[F].mean(1);lab=np.zeros(len(F),int);disp=np.zeros(len(P))
for i,(n,fn,d,b) in enumerate(reg):
    if i==0:continue
    v=fn(cen);m=v<0
    if n in('Gap',):m&=(lab<1)
    lab[m]=i;q=fn(P);w=np.clip(-q/b,0,1) if b else (q<=1e-5)*1.
    if n=='X':continue
    k=q<1e-5
    if n in('Plastic_Clad',):disp[k]=np.maximum(disp[k],d*w[k])
    elif n=='Paint_White':disp[k]=disp[k]*(1-w[k])+d*w[k]
    elif d:disp[k]=disp[k]*(1-w[k])+d*w[k]
keep=np.array([reg[l][0]!='X' for l in lab]);under=(cen[:,1]<.155)
F=F[keep];lab=lab[keep];N=normals(f,P);PB=P.copy();P=P+N*disp[:,None]
fl=np.ptp(disp[F],axis=1)<1e-5
AL={'Paint_Rec':'Paint_ChiliRed','Gloss_Black2':'Gloss_Black'}
for i,(n,_,_,_) in enumerate(reg):
    m=lab==i
    if n=='X' or not m.any():continue
    n=AL.get(n,n);O.add(P,F[m&fl],n,N,True);O.add(P,F[m&~fl],n,None,True,50)
print('body',O.n,round(time.time()-T0,1))
# ---------------------------------------------------------------- inlays along x
def onb(q,sx=1,pad=0.): # (z,y) curve -> points on the smooth skin seen from the front (sx=1) or rear (-1)
    q=np.asarray(q,float);A=np.stack([np.full(len(q),sx*2.35),q[:,1],q[:,0]],1);return cast(f,A,(-sx,0,0),0,1.6,160)
def inlay(q,prof,sx=1,dep=None,mir=True,cen=None,ang=35,mats=None):
    # prof: list of (scale toward centre, depth inwards, material of the band that ends here)
    q=np.asarray(q,float);c=q.mean(0) if cen is None else np.array(cen);R=[]
    dv=np.array([-sx,0,0.]) if dep is None else np.array(dep,float)
    for s,d,_ in prof:R.append(onb(c+(q-c)*s,sx)+dv*d)
    m=len(q)
    i=1
    while i<len(prof):
        j=i
        while j+1<len(prof) and prof[j+1][2]==prof[i][2]:j+=1
        G=np.vstack(R[i-1:j+1]);Fg=gridF(j-i+2,m,True);n=np.cross(G[Fg[:,1]]-G[Fg[:,0]],G[Fg[:,2]]-G[Fg[:,0]]).sum(0)
        O.add(G,Fg,prof[i][2],None,mir,ang);i=j+1
def cap(q,s,d,m,sx=1,dep=None,mir=True,cen=None,n=10,dome=0.):
    q=np.asarray(q,float);c=q.mean(0) if cen is None else np.array(cen);dv=np.array([-sx,0,0.]) if dep is None else np.array(dep,float);R=[]
    for k in range(n):
        t=1-k/(n-1)*.999;R.append(onb(c+(q-c)*s*t,sx)+dv*(d-dome*(1-t*t)))
    O.add(np.vstack(R),gridF(n,len(q),True),m,None,mir,60)
# headlamps
dH=-normals(f,onb([(.64,.757)]))[0];dH=dH/np.linalg.norm(dH)
inlay(HL,[(1.0,0,''),(1.0,-.004,'Chrome'),(.975,-.007,'Chrome'),(.950,-.003,'Chrome'),(.945,.004,'Chrome')],dep=dH)
inlay(HL,[(.945,.004,''),(.94,.030,'Gloss_Black'),(.86,.034,'Gloss_Black'),(.84,.032,'Gloss_Black')],dep=dH)
inlay(HL,[(.84,.032,''),(.82,.022,'LED_Ring'),(.74,.018,'LED_Ring'),(.66,.022,'LED_Ring'),(.645,.032,'LED_Ring')],dep=dH)
inlay(HL,[(.645,.032,''),(.60,.055,'Lamp_Bowl'),(.45,.070,'Lamp_Bowl'),(.2,.075,'Lamp_Bowl'),(.001,.076,'Lamp_Bowl')],dep=dH)
hc=onb([(.64,.757)])[0]+dH*.052
def ball(c,r,m,sq=(1,1,1),n=20,mir=True):
    u=np.linspace(0,np.pi,n//2+2);v=np.arange(n)/n*2*np.pi;G=np.stack([np.outer(np.sin(u),np.cos(v)),np.repeat(np.cos(u)[:,None],n,1),np.outer(np.sin(u),np.sin(v))],-1).reshape(-1,3)*r*np.array(sq)+np.array(c);Fg=gridF(len(u),n,True);O.add(G,orient(G,Fg,c),m,None,mir,80)
tz=np.array([0,0,1.])-dH*dH[2];tz/=np.linalg.norm(tz);ty=np.cross(tz,dH);ty*=np.sign(ty[1])
for a,b,r,m in[(-.028,.012,.030,'Lamp_Lens'),(.034,.012,.030,'Lamp_Lens'),(.0,-.040,.020,'LED_Main'),(-.045,-.034,.016,'Lamp_Lens'),(.045,-.034,.016,'Lamp_Lens')]:ball(hc+tz*a+ty*b,r,m)
for a,b,w,h in[(0,.050,.13,.006),(0,-.012,.14,.005),(.003,.02,.006,.07)]:
    G,Fg=box((0,0,0),(h,h,w) if w>h*2 else (h,h,w));e=np.stack([dH,ty,tz],1)
    G=G*[1,1,1];O.add(hc-dH*.012+tz*a+ty*b+G@e.T*([1,1,1]),Fg,'Chrome',None,True)
cap(HL,.962,-.0055,'Lens',dep=dH,n=22,dome=.026)
# fog lamps
inlay(FOG,[(1.0,0,''),(.97,.006,'Paint_ChiliRed'),(.90,.012,'Paint_ChiliRed')]);inlay(FOG,[(.90,.012,''),(.89,.008,'Gloss_Black'),(.80,.009,'Gloss_Black')]);inlay(FOG,[(.80,.009,''),(.78,.014,'Chrome'),(.70,.020,'Chrome'),(.5,.040,'Lamp_Bowl'),(.001,.050,'Lamp_Bowl')]);cap(FOG,.82,.007,'Lens',dome=.004)
fc=onb([(.668,.392)])[0]+np.array([-.03,0,0]);ball(fc,.020,'LED_Fog')
# grille
def inset(q,d): # move a closed outline inwards by an even distance
    t=np.roll(q,-1,0)-np.roll(q,1,0);n=np.stack([-t[:,1],t[:,0]],1);n/=np.linalg.norm(n,axis=1)[:,None];n*=np.sign(((q.mean(0)-q)*n).sum(1).mean());return q+n*np.asarray(d).reshape(-1,1)
gw=.028+.010*np.clip(np.abs(GRL[:,0])/.59,0,1)**4;R=[onb(inset(GRL,gw*k))-[d,0,0] for k,d in[(0,.002),(0,-.010),(.12,-.015),(.34,-.0185),(.62,-.018),(.86,-.013),(1.,-.004),(1.01,.012)]]
G=np.vstack(R);Fg=gridF(len(R),len(GRL),True);O.add(G,Fg,'Chrome',None,False,50)
GRI=inset(GRL,gw*1.01)
inlay(GRI,[(1.,.012,''),(.99,.032,'Gloss_Black'),(.90,.038,'Mesh_Black'),(.6,.040,'Mesh_Black'),(.3,.040,'Mesh_Black'),(.001,.040,'Mesh_Black')],mir=False,cen=(0,.47))
from numpy import interp
def gw_at(y):
    k=np.where(np.diff(np.sign(GRL[:,1]-y)))[0];return np.abs(GRL[k,0]).max()*.925
for y,h in[(.600,.022),(.562,.022),(.524,.022),(.486,.022)]:
    w=gw_at(y)-.012;zz=np.linspace(-w,w,61);b=onb(np.stack([zz,np.full(61,y)],1));sec=[(.030,.55),(.012,.50),(.006,.2),(.006,-.2),(.012,-.5),(.030,-.55)]
    G=np.stack([np.stack([b[:,0]-dx,np.full(61,y)+dy*h-.006*(zz/.55)**2,zz],1) for dx,dy in sec]);O.add(G.reshape(-1,3),gridF(6,61),'Gloss_Black',None,False,50)
# lower solid panel behind the plate
zz=np.linspace(-.53,.53,41);b=[onb(np.stack([zz*k,np.full(41,y)],1))-[.022,0,0] for y,k in[(.462,1),(.40,.97),(.345,.86)]];O.add(np.vstack(b),gridF(3,41),'Gloss_Black')
# lower intake
inlay(INT,[(1.0,0,''),(.985,.010,'Plastic_Clad'),(.965,.050,'Plastic_Clad'),(.95,.055,'Mesh_Black'),(.5,.055,'Mesh_Black'),(.001,.055,'Mesh_Black')],mir=False,cen=(0,.245))
for y in(.262,.244,.226):
    zz=np.linspace(-.44,.44,31);b=onb(np.stack([zz,np.full(31,y)],1));G,Fg=tube(b-[.026,0,0],.0035,6);O.add(G,orient(G,Fg,(0,y,0)),'Plastic_Clad')
# tail lamps
inlay(TL,[(1.0,0,''),(1.0,-.004,'Chrome'),(.965,-.010,'Chrome'),(.90,-.009,'Chrome'),(.885,-.002,'Chrome')],-1)
inlay(TL,[(.885,-.002,''),(.875,.020,'Gloss_Black'),(.86,.024,'Tail_Smoke'),(.45,.026,'Tail_Smoke'),(.001,.026,'Tail_Smoke')],-1)
# Union Jack halves (x along z towards the outside, y up) inside the lamp
q=TL.mean(0)+(TL-TL.mean(0))*.80;zi,zo=q[:,0].min()+.004,q[:,0].max()-.006;yt,yb=q[:,1].max()-.010,q[:,1].min()+.030;ym=(yt+yb)/2+.004
def bar(a,b,w,d=.010,clip=True):
    a=np.array(a,float);b=np.array(b,float);u=(b-a)/np.linalg.norm(b-a);n=np.array([-u[1],u[0]])*w/2;L=[]
    for s in np.linspace(0,1,15):
        for t in(-1,-.8,.8,1):L.append(np.r_[a+(b-a)*s+n*t,0.002 if abs(t)==1 else -.0])
    L=np.array(L);g=onb(L[:,:2],-1)+np.stack([d+L[:,2]*1.5,0*L[:,0],0*L[:,0]],1);O.add(g,gridF(15,4),'Tail_Line',None,True)
bar((zi+.010,yt-.004),(zi+.010,yb),.017);bar((zi+.002,ym),(zo-.002,ym),.030,.0095)
for s in(1,-1):
    e=yt-.012 if s>0 else yb+.014
    bar((zi+.024,ym+s*.024),(zo-.026 if s>0 else zo-.008,e),.013);bar((zi+.022,ym+s*.062),(zi+.060,e+s*.004),.008);bar((zi+.058,ym+s*.022),(zo-.004 if s<0 else zo-.012,ym+s*.075),.008)
cap(TL,.885,-.003,'Lens_Red',-1,dome=.003)
# rear fog, exhaust
RF=rpoly([(-.115,.362),(.115,.362),(.115,.318),(-.115,.318)],.021);inlay(RF,[(1.0,-.004,''),(1.0,-.010,'Gloss_Black'),(.93,-.008,'Gloss_Black'),(.92,-.001,'Tail_Red'),(.001,-.002,'Tail_Red')],-1,mir=False)
ex=onb([(-.43,.292)],-1)[0];G,Fg=revolve([(.044,-.12),(.044,.012),(.042,.018),(.038,.018),(.036,.012),(.036,-.10),(.001,-.10)],40);G=np.stack([-G[:,2],G[:,1],G[:,0]],1)+[ex[0]+.012,ex[1],ex[2]];O.add(G,Fg,'Chrome')
G,Fg=revolve([(.058,.0),(.056,.006),(.050,.006),(.046,-.03)],40);G=np.stack([-G[:,2],G[:,1],G[:,0]],1)+ex-[.004,0,0];O.add(G,Fg,'Gloss_Black')
# wheel houses
for xc in(XF,XR):
    t=np.linspace(-.42,np.pi+.42,60);R=[]
    rad=np.where(t<0,1/np.maximum(np.cos(t),.2),np.where(t>np.pi,1/np.maximum(-np.cos(t),.2),1.));edge=np.stack([xc+.366*rad*np.cos(t),WR+.366*rad*np.sin(t)],1)
    A=np.stack([edge[:,0],edge[:,1],np.full(60,1.3)],1);A=cast(f,A,(0,0,-1),0,.9,120);A=A+normals(f,A)*.008;R=[A,A-[0,0,.03],A-[0,0,.27]];R[1][:,:2]+=(R[1][:,:2]-[xc,WR])*.02
    O.add(np.vstack(R[:2]),gridF(2,60),'Plastic_Clad',None,True);O.add(np.vstack(R[1:]+[np.tile([xc,WR,A[:,2].mean()-.27],(60,1))]),gridF(3,60),'WheelWell',None,True)
# floor
G=np.array([(x,.17,z) for x in np.linspace(-1.75,1.85,9) for z in(-.70,-.3,.3,.70)]);O.add(G,gridF(9,4),'WheelWell')
# door handles, mirrors, scuttles, aerial, wipers
def onside(x,y,off=0):A=np.stack([np.broadcast_to(x,np.shape(y)) if np.ndim(x)==0 else x,y,np.full(len(y),1.3)],1).astype(float);p=cast(f,A,(0,0,-1),0,.9,120);return p+normals(f,p)*off
stY=lambda x:.821-.033*x
for x0 in(-.10,-.91):
    t=np.linspace(-1,1,25);xx=x0+.118*t;b=onside(xx,stY(xx));n=normals(f,b);off=.030-.022*np.abs(t)**4;rad=.0115*(1-.45*np.abs(t)**6);G,Fg=tube(b+n*off[:,None],rad,12,flat=.6 if 0 else .75);O.add(G,orient(G,Fg,b.mean(0)+n.mean(0)*.03),'Chrome',None,True,60)
    r=np.linspace(0,1,6)[1:];th=np.arange(28)/28*2*np.pi;S=[]
    for a in r[::-1]:q=np.stack([x0+.052*a*np.cos(th),stY(x0)-.002+.042*a*np.sin(th)],1);S.append(onside(q[:,0],q[:,1],.0015-.0*(1-a*a)))
    O.add(np.vstack(S),gridF(5,28,True),'Paint_Shade',None,True)
bx=np.linspace(0,1,41);sc=rpoly([(.995,.812),(.845,.812-.018*0+.004),(.810,.788),(.840,.757),(.985,.742),(1.02,.752)],[.018,.02,.01,.015,.01,.01]);
sp=onside(sc[:,0],sc[:,1]);c=np.array([.915,.780]);R=[onside(c[0]+(sc[:,0]-c[0])*k,c[1]+(sc[:,1]-c[1])*k,o) for k,o in[(1,0),(1,.006),(.93,.009),(.86,.007),(.84,.003)]];O.add(np.vstack(R),gridF(5,len(sc),True),'Chrome',None,True)
R=[onside(c[0]+(sc[:,0]-c[0])*k,c[1]+(sc[:,1]-c[1])*k,.003) for k in(.84,.4,.001)];O.add(np.vstack(R),gridF(3,len(sc),True),'Lamp_Bowl',None,True)
# the two thin white lines on the bonnet, from the chrome at the windscreen down to the grille
_x=np.linspace(.70,2.03,240);_z=.425+.047*np.clip((1.97-_x)/1.05,0,1.1)**1.2;_p=cast(f,np.stack([_x,np.full(240,1.6),_z],1),(0,-1,0),0,1.2,160);_k=(r_cowl(_p)>.018)&(_p[:,1]>.80*0+.672)&(sdp(_z,_p[:,1],GRL)>.016)
_x=np.linspace(_x[_k][0],_x[_k][-1],60);_z=.425+.047*np.clip((1.97-_x)/1.05,0,1.1)**1.2;_p=[cast(f,np.stack([_x,np.full(60,1.6),_z+d],1),(0,-1,0),0,1.2,160) for d in(-.0055,.0055)];_p=np.vstack(_p);_n=normals(f,_p);G=_p+_n*.0010;Fg=gridF(2,60);_g=np.cross(G[Fg[:,1]]-G[Fg[:,0]],G[Fg[:,2]]-G[Fg[:,0]]).sum(0)
O.add(G,Fg if _g[1]>0 else Fg[:,::-1],'Stripe_White',_n,True);print('bonnet lines',_x[[0,-1]],_p[[0,59]])
# chrome along the back edge of the bonnet, as one clean strip
_c=[]
for _q in np.linspace(0,.80,81):
    _x=np.linspace(1.35,.56,320);_p=cast(f,np.stack([_x,np.full(320,1.6),np.full(320,_q)],1),(0,-1,0),0,1.2,160);_v=r_house(_p)-belto(_p);_i=np.where((_v[:-1]>0)&(_v[1:]<=0)&(_p[1:,1]>.86))[0]
    if len(_i):_i=_i[0];_c.append(_p[_i]+(_p[_i+1]-_p[_i])*_v[_i]/(_v[_i]-_v[_i+1]))
_c=np.array(_c);_c=np.array([_c[max(0,i-2):i+3].mean(0) if 1<i<len(_c)-2 else _c[i] for i in range(len(_c))]);print('strip',len(_c),_c[[0,-1]])
_c=np.vstack([_c[::-1],_c[1:]*[1,1,-1]]);_m=normals(f,_c);G,Fg=tube(_c+_m*.0015,.0065,10);O.add(G,orient(G,Fg,_c.mean(0)-[0,.3,0]),'Chrome',None,False,60)
# washer nozzles
def blob(c,s,m,n=28,p=2.6,mir=True,cutx=None):
    u=np.linspace(-np.pi/2,np.pi/2,n//2+3);v=np.arange(n)/n*2*np.pi;pw=lambda a:np.sign(a)*np.abs(a)**(2/p);G=np.stack([np.outer(pw(np.cos(u)),pw(np.cos(v))),np.repeat(pw(np.sin(u))[:,None],n,1),np.outer(pw(np.cos(u)),pw(np.sin(v)))],-1).reshape(-1,3)
    if cutx is not None:G[:,0]=np.maximum(G[:,0],cutx)
    G=G*np.array(s)+np.array(c);Fg=gridF(len(u),n,True);O.add(G,orient(G,Fg,c),m,None,mir,45);return G
_q=cast(f,np.array([[1.10,1.6,.245]]),(0,-1,0),0,1.2,160)[0];blob(_q+[0,.002,0],(.020,.007,.012),'Plastic_Black',14,2.2)
mc=np.array([.545,1.000,.905]);blob(mc,(.090,.083,.128),'Paint_White',40,2.35,True,-.62);blob(mc-[.052,0,0],(.012,.066,.108),'Mirror',32,3.2)
G,Fg=tube(np.array([(.55,.90,.80),(.548,.905,.85),(.545,.935,.875)]),np.array([.045,.042,.034]),14,flat=.6);O.add(G,orient(G,Fg,(.55,.91,.85)),'Plastic_Black',None,True)
G,Fg=tube(np.array([(.545,.925,.905),(.545,.94,.905)]),.06,18,up=(1,0,0));O.add(G,orient(G,Fg,(.545,.93,.905)),'Plastic_Black',None,True)
rfy=lambda x,z:cast(f,np.array([[x,1.8,z]]),(0,-1,0),0,.8,100)[0]
a=rfy(-1.03,0);blob(a+[0,.006,0],(.055,.022,.024),'Plastic_Black',20,2.2,False);G,Fg=tube([a+[-.01,.02,0],a+[-.045,.24,0]],[.0035,.0018],8,up=(1,0,0));O.add(G,orient(G,Fg,G.mean(0)),'Plastic_Black')
for s,(z0,z1) in enumerate([(.10,.62),(-.50,.04)]):
    zz=np.linspace(z0,z1,20);b=cast(f,np.stack([np.full(20,1.5),.985+.012*np.sin(np.linspace(0,np.pi,20)),zz],1),(-1,0,0),0,1.2,160);b=b+normals(f,b)*.012;G,Fg=tube(b,.006,6);O.add(G,orient(G,Fg,b.mean(0)),'Plastic_Black')
b=cast(f,np.stack([np.full(16,-2.2),np.linspace(1.075,1.10,16),np.linspace(.0,-.36,16)],1),(1,0,0),0,1.2,160);b+=normals(f,b)*.015;G,Fg=tube(b,np.linspace(.010,.005,16),8);O.add(G,orient(G,Fg,b.mean(0)),'Plastic_Black')
# ---------------------------------------------------------------- cabin (right-hand drive: driver at +z)
def B(c,s,m,r=.02,mir=False,rot=None):
    G,Fg=box((0,0,0),s,r)
    if rot:a=np.radians(rot);G=np.stack([G[:,0]*np.cos(a)-G[:,1]*np.sin(a),G[:,0]*np.sin(a)+G[:,1]*np.cos(a),G[:,2]],1)
    O.add(G+np.array(c),Fg,m,None,mir,50)
for x0,k in((.02,1),(-.80,.94)):
    B((x0,.44,.36),(.50,.14,.50),'Int_Seat',.05,True,6);B((x0-.27,.76,.36),(.13,.60*k,.48),'Int_Seat',.05,True,14);B((x0-.355,1.12*k**.5,.36),(.09,.17,.25),'Int_Seat',.04,True,14)
    for q in(-.215,.215):B((x0-.235,.74,.36+q),(.13,.50*k,.07),'Int_Seat',.03,True,14)
dz=np.linspace(-.70,.70,41);sec=[(.98,.93),(.80,.985),(.62,.985),(.545,.965),(.525,.93),(.53,.86),(.55,.80),(.58,.70),(.62,.60)]
G=np.stack([np.stack([np.full(41,x)-.05*(dz/.7)**2*0+.0*dz,np.full(41,y)-.035*(dz/.7)**4+(.022*np.exp(-((dz-.36)/.19)**4) if i in(1,2,3) else 0),dz],1) for i,(x,y) in enumerate(sec)]);O.add(G.reshape(-1,3),gridF(9,41),'Int_Dash',None,False,60)
def disc(c,prof,m,tilt=14,n=48,mir=False): # facing the driver (-x), tilted up
    G,Fg=revolve(prof,n);a=np.radians(tilt);x=-G[:,2];y=G[:,1];G=np.stack([x*np.cos(a)-y*np.sin(a)*-1*-1,y*np.cos(a)+x*-np.sin(a),G[:,0]],1);O.add(G+np.array(c),Fg,m,None,mir,50)
cc=(.515,.875,0);disc(cc,[(.128,-.05),(.128,.012),(.124,.018),(.116,.018),(.112,.010)],'Chrome');disc(cc,[(.112,.010),(.100,.012),(.098,.004)],'LED_Amb');disc(cc,[(.098,.004),(.001,.004)],'Gloss_Black')
for z in(-.62,.62):disc((.52,.875,z),[(.062,-.03),(.062,.010),(.056,.013),(.050,.008),(.045,-.01),(.001,-.012)],'Chrome' if 0 else 'Gloss_Black');disc((.52,.875,z),[(.050,.009),(.047,.012),(.044,.008)],'Chrome')
B((.522,.895,-.33),(.03,.085,.36),'Gloss_Black',.012);B((.515,.70,0),(.06,.09,.24),'Int_Dash',.02)
for z in(-.07,0,.07):disc((.483,.715,z),[(.026,0),(.026,.012),(.022,.015),(.001,.015)],'Chrome',8,24)
B((.20,.46,0),(.80,.26,.20),'Int_Dash',.04);ball((.16,.66,0),.026,'Gloss_Black',mir=False);G,Fg=tube([(.18,.58,0),(.16,.66,0)],.012,8,up=(1,0,0));O.add(G,orient(G,Fg,G.mean(0)),'Chrome')
for z in(.70,):
    B((.10,.62,z),(1.0,.60,.05),'Int_Dash',.02,True);B((.05,.70,z-.045),(.55,.05,.06),'Int_Seat',.02,True);B((-.75,.65,z),(.60,.55,.05),'Int_Dash',.02,True)
B((-1.18,.70,0),(.06,.50,1.26),'Int_Seat',.03,False,14);B((-1.42,.93,0),(.42,.02,1.10),'Int_Dash',.008)
G=np.array([(x,.26,z) for x in(-1.6,-.5,.6,1.0) for z in(-.74,0,.74)]);O.add(G,gridF(4,3)[:,::-1],'Int_Dash')
G=np.array([(x,y,z) for x,y in((1.0,.26),(.94,.86)) for z in(-.72,0,.72)]);O.add(G,gridF(2,3),'Int_Dash')
B((.335,1.255,0),(.03,.065,.23),'Gloss_Black',.02);B((.318,1.255,0),(.004,.052,.21),'Mirror',.001)
Q=[O]
body=O
# steering wheel as its own part so that it can turn
S=Out();O=S;t=np.linspace(0,2*np.pi,64,endpoint=False);G,Fg=tube(np.stack([0*t,.183*np.cos(t),.183*np.sin(t)],1),.0165,14,True,1.,(1,0,0));O.add(G,Fg,'Int_Wheel',None,False,60)
blob((-.012,0,0),(.030,.062,.072),'Int_Dash',26,2.6,False)
for a in(0,180,270):
    a=np.radians(a);d=np.array([0,np.sin(a),np.cos(a)]);G,Fg=tube([d*.05,d*.12+[.004,0,0],d*.178],[.024,.018,.020],10,flat=.35,up=(1,0,0));O.add(G,orient(G,Fg,d*.11),'Int_Dash' if a<3.5 else 'Chrome')
G,Fg=revolve([(.027,0),(.026,.004),(.001,.004)],30);O.add(np.stack([-.040-G[:,2],G[:,1],G[:,0]],1),Fg,'Chrome')
# ---------------------------------------------------------------- 15-inch five-spoke wheel, axle along z, outside = +z
W=Out();O=W;R0=.304
pr=[(.198,.078),(.205,.086),(.222,.0895),(.245,.0890),(.268,.084),(.283,.076),(.293,.066),(.299,.056)];
tr=[]
for a,b in[(.056,.034),(.028,.004),(-.004,-.028),(-.034,-.056)]:
    e=lambda h:.299+.005*(1-(h/.06)**2);tr+=[(e(a),a),(e(b),b)]
    if b>-.05:tr+=[(e(b)-.007,b-.001),(e(b)-.007,b-.005)]
pp=pr+tr+[(.293,-.066),(.27,-.084),(.23,-.088),(.198,-.078)];G,Fg=revolve(pp,96);O.add(G,Fg[:,::-1] if 0 else Fg,'Tire',None,False,28)
G,Fg=revolve([(.198,.078),(.203,.082),(.2015,.0865),(.196,.0865),(.188,.080),(.184,.072)],96);O.add(G,Fg,'Rim_Silver',None,False,40)
G,Fg=revolve([(.186,.074),(.176,.02),(.176,-.06),(.198,-.078)],64);O.add(G,Fg,'Rim_Dark',None,False,40)
nr,na=40,300;rr_=np.linspace(.034,.187,nr);th=np.arange(na)/na*2*np.pi;Rg,Tg=np.meshgrid(rr_,th,indexing='ij');pol=lambda P:(np.hypot(P[:,0],P[:,1]),np.arctan2(P[:,1],P[:,0]))
def hz(r,t):
    a=np.angle(np.exp(1j*(t*5)))/5;w=r*np.abs(a);sp=np.clip(1-(w/(.030+.24*np.maximum(r-.06,0)))**2,0,1);return .052+.028*ss(.05,.18,r)+.006*sp*ss(.055,.09,r)-.010*np.exp(-((r-.050)/.016)**2)*0+.0
WD=rpoly([(.082,-.0085),(.082,.0085),(.172,.062),(.177,.0),(.172,-.062)],[.006,.006,.018,.03,.018],6)
def hole(P):
    r,t=pol(P);a=np.angle(np.exp(1j*((t-np.pi/5)*5)))/5;return sdp(r*np.cos(a),r*np.sin(a),WD)
def lug(P):
    r,t=pol(P);a=np.angle(np.exp(1j*((t-np.pi/5*0)*5)))/5;return np.hypot(r*np.cos(a)-.052,r*np.sin(a))-.0085
G=np.stack([Rg*np.cos(Tg),Rg*np.sin(Tg),hz(Rg,Tg)],-1).reshape(-1,3);Fg=gridF(nr,na,True)
for fn in(hole,lambda P:hole(P)-.004,lug):G,Fg,_=cut(G,Fg,fn)
c=G[Fg].mean(1);k=hole(c)>0;hv=hole(G);
r,t=pol(G);G[:,2]=hz(r,t)-.005*np.clip(1-hv/.004,0,1)**2*(hv>=-1e-6);l=lug(c)<0
O.add(G,Fg[k&~l],'Rim_Silver',None,False,32);
g2=G.copy();g2[:,2]-=.012;O.add(g2,Fg[k&l],'Rim_Dark')
e=np.vstack([WD,WD[:1]]);st=np.sqrt(((e[1:]-e[:-1])**2).sum(1));tt=np.r_[0,np.cumsum(st)];u=np.linspace(0,tt[-1],70)[:-1];e=np.stack([np.interp(u,tt,e[:,0]),np.interp(u,tt,e[:,1])],1)
for i in range(5):
    a=np.pi/5+i*2*np.pi/5;x=e[:,0]*np.cos(a)-e[:,1]*np.sin(a);y=e[:,0]*np.sin(a)+e[:,1]*np.cos(a);r=np.hypot(x,y);z=hz(r,np.arctan2(y,x))-.005;w=np.vstack([np.stack([x,y,z],1),np.stack([x*.985,y*.985,z-.030],1)]);Fq=gridF(2,69,True);O.add(w,Fq,'Rim_Silver',None,False,40)
    b=i*2*np.pi/5;G,Fg=revolve([(.0075,-.006),(.0075,.006),(.004,.008),(.001,.008)],10);O.add(G+[.052*np.cos(b),.052*np.sin(b),hz(np.array(.052),0)-.012],Fg,'Rim_Dark')
G,Fg=revolve([(.036,.048),(.035,.055),(.031,.057),(.028,.055),(.001,.056)],40);O.add(G,Fg,'Rim_Silver',None,False,40);G,Fg=revolve([(.0275,.0575),(.001,.0585)],32);O.add(G,Fg,'Gloss_Black')
Wm=W;K=Out();O=K # brake disc & caliper (do not spin visibly, own part)
G,Fg=revolve([(.140,.004),(.140,.012),(.080,.012),(.078,.030),(.001,.030)],56);O.add(G,Fg,'Disc',None,False,30);B((-.085,.085,.012),(.075,.12,.055),'Rim_Dark',.012,False,45)
print('built',round(time.time()-T0,1),[ (n,x.n,sum(map(len,x.F))) for n,x in(('body',body),('steer',S),('wheel',Wm),('brake',K))])
# ---------------------------------------------------------------- decals (uv patches lying on the skin)
DEC=[]
def patch(name,fnp,nu,nv,off=.0012):
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');p=fnp(u.ravel(),v.ravel());n=normals(f,p);DEC.append((name,p+n*off,n,np.stack([u.ravel(),v.ravel()],1),gridF(nu,nv)))
S_=lambda x,y,s:onside(x,y)*[1,1,s]
def sideP(x0,x1,y0,y1,sk=0.):return lambda s:(lambda u,v:S_(x0+(x1-x0)*u,y0+(y1-y0)*v+sk*(x0+(x1-x0)*u-(x0+x1)/2),1)*[1,1,s])
for s in(1,-1):
    a,b=(-1.36,-1.565) if s>0 else (-1.565,-1.36)
    a,b=(a,b) if s<0 else (b,a)
    a,b=(-1.512,-1.367) if s>0 else (-1.367,-1.512)
    fn=sideP(a,b,.878,.9225,-.033);p=(lambda fn,s:lambda u,v:fn(s)(u,v))(fn,s)
    u,v=np.meshgrid(np.linspace(0,1,12),np.linspace(0,1,5),indexing='ij');q=p(u.ravel(),v.ravel());qa=q*[1,1,s];n=normals(f,qa)*[1,1,s];DEC.append(('picc',q+n*.0012,n,np.stack([u.ravel(),v.ravel()],1),gridF(12,5)))
    # thin white coach line
    for x0,x1 in((.822,.024),(-.222,-.788),(-1.032,-1.548)):
        xx=np.linspace(x0,x1,30);pts=np.vstack([onside(xx,stY(xx)+d) for d in(-.0048,.0048)]);n=normals(f,pts);Fg=gridF(2,30);O=body;O.add((pts+n*.0010)*[1,1,s],Fg[:,::-1] if s>0 else Fg,'Stripe_White',n*[1,1,s])
    a,b=(.985,.874) if s<0 else (.874,.985)
    u,v=np.meshgrid(np.linspace(0,1,8),np.linspace(0,1,4),indexing='ij');x=a+(b-a)*u.ravel();q=onside(x,.752+.056*v.ravel());n=normals(f,q);DEC.append(('jack',(q+n*.0036)*[1,1,s],n*[1,1,s],np.stack([u.ravel(),v.ravel()],1),gridF(8,4)))
def rear(z0,z1,y0,y1,off=0):return lambda u,v:onb(np.stack([z0+(z1-z0)*u,y0+(y1-y0)*v],1),-1)
patch('piccR',rear(-.480,-.335,.690,.7345),10,4);patch('cooper',rear(.350,.480,.690,.722),10,4)
def flat(name,c,w,h,nrm,offs=0): # flat plate facing +-x
    c=np.array(c,float);s=nrm;P4=np.array([(c[0],c[1]-h/2,c[2]+s*w/2*-1*-1*(-1)),(c[0],c[1]-h/2,c[2]+s*w/2),(c[0],c[1]+h/2,c[2]+s*w/2),(c[0],c[1]+h/2,c[2]-s*w/2)]);DEC.append((name,P4,np.tile([s,0,0.],(4,1)),np.array([(1,0),(0,0),(0,1),(1,1)],float),np.array([(0,1,2),(0,2,3)])))
fx=onb([(0,.385)])[0][0]+.012;flat('plate',(fx+.003,.385,0),.33,.165,1);O=body;B((fx-.004,.385,0),(.012,.172,.337),'Plastic_Black',.004)
rx=onb([(0,.795)],-1)[0][0]-.004;flat('plate',(rx-.006,.795,0),.33,.165,-1);B((rx+.002,.795,0),(.012,.172,.337),'Plastic_Black',.004)
def logo(z,y,sx,w,h,off):
    u,v=np.meshgrid(np.linspace(0,1,8),np.linspace(0,1,5),indexing='ij');u=u.ravel();v=v.ravel();q=onb(np.stack([(z+(.5-u)*w)*1. if sx>0 else z+(u-.5)*w,y+(v-.5)*h],1),sx);n=normals(f,q);DEC.append(('logo',q+n*off,n,np.stack([u,v],1),gridF(8,5)))
logo(0,.728,1,.120,.024,.004);logo(0,.936,-1,.130,.040,.022)
np.savez('/root/gt/work/mini_raw.npz',**{f'{n}_{k}':v for n,x in(('CarBody',body),('Steer',S),('Wheel',Wm),('Brake',K)) for k,v in zip('PNMF',x.get())})
json.dump({n:x.names for n,x in(('CarBody',body),('Steer',S),('Wheel',Wm),('Brake',K))},open('/root/gt/work/mini_mats.json','w'))
import pickle;pickle.dump(DEC,open('/root/gt/work/mini_dec.pkl','wb'));print('done',round(time.time()-T0,1))
