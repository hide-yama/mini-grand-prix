# shared shapes of the two tall ones (Aceman, Countryman). Numbers come from the car's own file
def lower(P):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);xx=x+cF(z)*ss(.5,XF+.5,x)-cR(z)*ss(-.7,XR-.45,x)
    c=(.026+.014*ss(.6,1.7,x))*(z/.74)**2*ss(YB-.45,YB-.15,y)-FEN*np.exp(-((z-.66)/.13)**2)*ss(.5,1.1,x)*ss(XF+.70,XF+.25,x)*ss(YB-.45,YB-.15,y)
    return smax(gP(np.clip(xx,-2.7,2.7),np.clip(y+c,-.15,1.7)),z-flank(x,y),.055+.030*ss(YB-.40,YB-.1,y)*ss(.9,1.6,np.abs(x)))
def flank(x,y):
    w=plan(x)-insF(np.clip(y,0,1.4))
    for xc in(XF,XR):
        r=np.hypot(x-xc,y-WR);w=w+.016*np.exp(-((r-WR-.17)/.10)**2)*ss(.15,.35,y)*ss(YB+.02,YB-.25,y)
    return w
def side_s(P):return (np.abs(P[:,2])-(gw(np.clip(P[:,1],YB-.08,YR))-shell(P[:,0])))*.95
def ws_s(P):x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);return ((x-(WSX-.26*(z/.74)**2.2))*WSN[0]+(y-WSY)*WSN[1])
def rs_s(P):x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);return ((-x-(RSX-.13*(z/.66)**2.8))*RSN[0]+(y-RSY)*RSN[1])
def house(P):
    y=P[:,1];z=np.abs(P[:,2]);ws=ws_s(P)-.010*np.sin(np.clip((y-WSY)/.44,0,1)*np.pi);t=(y-(roof(np.clip(P[:,0],RX[0],RX[-1]))-.036*(z/.58)**2.6))*.97
    return smax(smax(smax(smax(side_s(P),ws,.055),rs_s(P),.050),t,.045,2.6),YB-.17-y,.02)
def spoiler(P):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);yc=SPY-.036*(z/.58)**2.6+(x-SPX)*.19
    return np.maximum(np.maximum(np.abs(y-yc)-.015,-x-(-SPX+.075-.12*(z/.58)**3)),np.maximum(x-SPX-.32,z-SPZ))*.9
def f(P):return smin(smin(lower(P),house(P),.016),spoiler(P),.018)
def _sup(P,xc,p):return ((np.abs(P[:,0]-xc)**p+np.maximum(np.abs(P[:,1]-WR),1e-4)**p)**(1/p))
def arch(P,inner=False,p=2.):
    y=P[:,1];o=np.full(len(P),BIG)
    for xc in(XF,XR):o=np.minimum(o,np.where(y>=WR,_sup(P,xc,p),np.abs(P[:,0]-xc)+(WR-y)*(-.02 if inner else .06)))
    return dom(o,az(P)>.50)
def r_arch(P):return arch(P,False,ARP)-(WR+ARW)
def r_sill(P):return dom(P[:,1]-SILL,np.abs(P[:,0])<XF)
def r_lip(P):return dom(P[:,1]-(LIP+.04*(az(P)/.8)**2),P[:,0]>XF)
def r_low(P):z=az(P);return dom(P[:,1]-LOW,P[:,0]<XR)
def r_win(i):
    q=WIN[i];return lambda P:np.where((side_s(P)>-.03)&(P[:,1]>YB-.03),sdp(P[:,0],P[:,1],q),BIG)
def r_house(P):return np.where(P[:,1]>YB-.11,house(P)-lower(P),BIG)
belto=lambda P:.0075+.040*ss(.52,.80,P[:,0])
def r_belt(P):return np.where((P[:,1]>YB-.11)&(P[:,0]<.62),np.abs(r_house(P)-belto(P))-.0065,BIG)
def r_cowl(P):return np.where((P[:,0]>.52)&(P[:,1]>YB-.11),r_house(P)-belto(P)+.001,BIG)
def r_ws(P):return np.where((ws_s(P)>-.03)&(P[:,0]>.15)&(P[:,1]>YB-.05),np.maximum.reduce([side_s(P)+.042,P[:,1]-roofedge(P)+.016,-(lower(P)-house(P))+.004]),BIG)
def r_rg(P):return np.where((rs_s(P)>-.03)&(P[:,0]<-1.2),np.maximum.reduce([side_s(P)+.075,P[:,1]-RG[1],RG[0]-P[:,1]]),BIG)
def r_hatch(P):return np.where(P[:,0]<XR-.25,np.minimum(sdl(az(P),P[:,1],HG[0]),sdl(az(P),P[:,1],HG[1]))-.0025,BIG)
_ba=lambda P:np.where((P[:,0]>XF+.30)&(az(P)>BPF[1]),P[:,1]-BPF[0],BIG)
_bb=lambda P:np.where((P[:,0]<XR-.25)&(P[:,0]>XR-.60)&(az(P)>.72),P[:,1]-BPR,BIG)
def r_bump(P):return np.minimum(np.abs(_ba(P)),np.abs(_bb(P)))-.0020
def r_hood(P):return np.where((P[:,0]>XF+.35)&(az(P)<HOD[2]),np.abs(P[:,1]-(HOD[0]-HOD[1]*(az(P)/.5)**2))-.0020,BIG)
CL=[(lambda i:lambda P:np.where(az(P)>.35,sgl(P[:,0],P[:,1],GAPS[i]),BIG))(i) for i in range(4)]+[(lambda i:lambda P:np.where(P[:,0]<XR-.25,sgl(az(P),P[:,1],HG[i]),BIG))(i) for i in range(2)]+[_ba,_bb,lambda P:np.where((P[:,0]>XF+.35)&(az(P)<HOD[2]),P[:,1]-(HOD[0]-HOD[1]*(az(P)/.5)**2),BIG),lambda P:np.where((P[:,0]<.72)&(P[:,1]>YB-.09),r_house(P)-.0075,BIG)]
def sym(q):q=[tuple(p) for p in q];return q+[(-a,b) for a,b in q[::-1] if a>1e-6]
K.update(cross=True,gar=False,rec=False,fog=None,belt='Gloss_Black',strip=False,sc=False,washer=False,fin=True,rails=True,jack=None,rwip=None,ex=[],rfog=None,wheel='turb')
