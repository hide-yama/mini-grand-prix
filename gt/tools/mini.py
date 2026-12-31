# MINI Cooper 5-door (F55) Piccadilly — surfaces traced from the photos of the real car
import sys,time;import numpy as np;from body import *
WB=1.2835;WR=.304;XF=WB;XR=-WB
# side silhouette of the lower body at the centre line
PRO=smooth([(2.062,.46),(2.056,.55),(2.012,.635),(1.92,.725),(1.78,.808),(1.60,.868),(1.38,.913),(1.10,.950),(.80,.975),(.40,.985),(0,.995),(-.5,1.010),(-1.0,1.022),(-1.40,1.028),(-1.60,1.012),(-1.72,.955),(-1.79,.86),(-1.825,.76),(-1.850,.675),(-1.888,.612),(-1.94,.565),(-1.958,.50),(-1.948,.40),(-1.90,.31),(-1.78,.235),(-1.5,.20),(-.8,.185),(0,.18),(.8,.18),(1.5,.17),(1.85,.165),(2.0,.19),(2.045,.27),(2.058,.36)],24)
gP=Grid2(PRO,(-2.5,2.7,-.2,1.6))
# roof line and glasshouse ends (centre)
xs=np.array([-1.9,-1.45,-1.2,-.8,-.3,.1,.45,.8]);roof=CubicSpline(xs,[1.262,1.350,1.383,1.416,1.427,1.414,1.372,1.29])
cF=lambda z:.47*(np.abs(z)/.84)**3.3
cR=lambda z:.40*(np.abs(z)/.82)**4.6
plan=PchipInterpolator([-2.2,-1.9,-1.6,-1.28,-.8,-.2,.4,.9,1.28,1.6,1.9,2.2],[.80,.805,.822,.834,.826,.818,.817,.825,.834,.826,.81,.80])
# inset of the flank as a function of height
insF=PchipInterpolator([.0,.15,.24,.32,.42,.55,.66,.74,.80,.86,.92,.97,1.02,1.1],[.075,.050,.026,.013,.004,0,.003,.010,.019,.031,.049,.069,.095,.14])
def flank(x,y):
    w=plan(x)-insF(np.clip(y,0,1.1))
    for xc in(XF,XR):
        r=np.hypot(x-xc,y-WR);w=w+.017*np.exp(-((r-.46)/.10)**2)*ss(.15,.35,y)*ss(1.0,.72,y)
    return w
def lower(P):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);t=ss(-.35,.55,x);xx=x+cF(z)*ss(.4,1.75,x)-cR(z)*ss(-.6,-1.6,x)
    crown=(.030+.020*ss(.6,1.7,x))*(z/.70)**2*ss(.5,.8,y)
    # raised fender line over the lamps
    crown=crown-.016*np.exp(-((z-.60)/.12)**2)*ss(.5,1.1,x)*ss(1.95,1.5,x)*ss(.5,.8,y)
    a=gP(np.clip(xx,-2.4,2.6),np.clip(y+crown,-.15,1.55))
    b=(z-flank(x,y))
    return smax(a,b,.060+.05*ss(.62,.86,y)*ss(.9,1.5,np.abs(x)))
gw=PchipInterpolator([.85,1.0,1.10,1.20,1.30,1.36,1.45],[.735,.714,.682,.640,.590,.553,.48])
def shell(x): # glasshouse plan taper
    return .030*ss(.2,.95,x)+.115*ss(-.45,-1.65,x)**1.25
def house(P):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2])
    s=(z-(gw(np.clip(y,.85,1.45))-shell(x)))*.93
    ws=((x-(1.045-.30*(z/.70)**2.2))*.60+(y-.945)*.80) # windscreen plane, bowed in plan
    ws=ws+.010*np.sin(np.clip((y-.95)/.42,0,1)*np.pi)*-1
    rs=((-x-(1.655-.17*(z/.62)**2.6))*.87+(y-.98)*.50)
    t=(y-(roof(np.clip(x,-1.9,.8))-.040*(z/.55)**2.4))*.97
    return smax(smax(smax(s,ws,.055),rs,.05),t,.045,2.6)
def spoiler(P):
    x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);yc=1.352-.040*(z/.55)**2.4+(x+1.40)*.22
    d=np.maximum(np.maximum(np.abs(y-yc+.004)-.0125,-x-(1.475-.16*(z/.55)**3)),np.maximum(x+1.15,z-.545));return d*.9
def f(P):return smin(smin(lower(P),house(P),.020),spoiler(P),.018)
_h0=house
def house(P):return smax(_h0(P),.80-P[:,1],.02)
def f(P):return smin(smin(lower(P),house(P),.020),spoiler(P),.018)
def side_s(P):return (np.abs(P[:,2])-(gw(np.clip(P[:,1],.85,1.45))-shell(P[:,0])))*.93
def ws_s(P):x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);return ((x-(1.045-.30*(z/.70)**2.2))*.60+(y-.945)*.80)
def rs_s(P):x,y,z=P[:,0],P[:,1],np.abs(P[:,2]);return ((-x-(1.655-.17*(z/.62)**2.6))*.87+(y-.98)*.50)
BIG=.5
def az(P):return np.abs(P[:,2])
def dom(v,c):return np.where(c,v,BIG)          # curve only exists where c
def inter(*a):return np.maximum.reduce(a)
# ---- outlines
WIN=[rpoly([(.60,.950),(.309,1.311),(-.321,1.323),(-.245,.978)],[.02,.07,.03,.03]),rpoly([(-.42,1.323),(-.948,1.323),(-1.055,1.006),(-.405,.985)],[.03,.03,.03,.03]),rpoly([(-1.020,1.320),(-1.17,1.318),(-1.36,1.022),(-1.115,1.010)],[.03,.08,.03,.02])]
GAPS=[smooth([(.752,.955),(.784,.82),(.797,.62),(.790,.42),(.764,.27)],12,False),smooth([(-.330,1.33),(-.262,.985),(-.274,.80),(-.268,.6),(-.271,.42),(-.284,.285)],12,False),smooth([(-1.070,1.004),(-1.092,.90),(-1.106,.75),(-1.107,.60)],12,False),smooth([(.775,.955),(.885,.900),(1.015,.835),(1.062,.77),(1.085,.70)],12,False)]
HL=np.array([(.640+.131*np.cos(t)*1.-.016*np.sin(t),.754+.124*np.sin(t)) for t in np.linspace(0,2*np.pi,96,endpoint=False)])
FOG=np.array([(.668+.064*np.cos(t),.392+.064*np.sin(t)) for t in np.linspace(0,2*np.pi,48,endpoint=False)])
_g=[(0,.648),(.22,.645),(.40,.630),(.52,.588),(.583,.515),(.590,.44),(.555,.365),(.46,.322),(.25,.306),(0,.303)]
GRL=smooth(_g+[(-a,b) for a,b in _g[-2:0:-1]],10)
INT=rpoly([(-.43,.283),(.43,.283),(.475,.262),(.452,.205),(-.452,.205),(-.475,.262)],.02)
TL=smooth([(.623,.988),(.562,.980),(.527,.925),(.520,.80),(.528,.705),(.566,.681),(.660,.684),(.708,.712),(.719,.768),(.703,.858),(.672,.944)],8)
GAR=smooth([(0,.982),(.17,.976),(.29,.962),(.338,.935),(.342,.905),(.315,.882),(.17,.878),(0,.880),(-.17,.878),(-.315,.882),(-.342,.905),(-.338,.935),(-.29,.962),(-.17,.976)],8)
REC=rpoly([(-.335,.90),(.335,.90),(.335,.76),(.27,.690),(-.27,.690),(-.335,.76)],[.02,.02,.07,.07,.07,.07])
def arch(P,inner=False):
    x,y=P[:,0],P[:,1];o=np.full(len(P),BIG)
    for xc in(XF,XR):o=np.minimum(o,np.where(y>=WR,np.hypot(x-xc,y-WR),np.abs(x-xc)+(WR-y)*(-.02 if inner else .10)))
    return dom(o,az(P)>.50)
sillY=lambda x:.293-.017*x
def r_arch(P):return arch(P)-.440
def r_sill(P):return dom(P[:,1]-sillY(P[:,0]),(np.abs(P[:,0])<1.25))
def r_lip(P):return dom(P[:,1]-(.190+.052*(az(P)/.8)**2),P[:,0]>1.25)
def r_low(P):z=az(P);return dom(P[:,1]-(.395-.022*ss(.54,.61,z)),P[:,0]<-1.25)
def r_win(i):
    q=WIN[i]
    return lambda P:np.where((side_s(P)>-.03)&(P[:,1]>.93),sdp(P[:,0],P[:,1],q),BIG)
def r_ws(P):return np.where((ws_s(P)>-.03)&(P[:,0]>.2)&(P[:,1]>.93),inter(side_s(P)+.040,P[:,1]-roofedge(P)+.016,-(house(P)*0+ (lower(P)-house(P)))+.004),BIG)
def r_rg(P):return np.where((rs_s(P)>-.03)&(P[:,0]<-1.1),inter(side_s(P)+.060,P[:,1]-1.300,1.048-P[:,1]),BIG)
def roofedge(P):return 1.334+.017*ss(.15,.42,P[:,0])*np.clip(1-(P[:,2]/.52)**2,0,1)
def r_roof(P):return roofedge(P)-P[:,1]
def r_house(P):return np.where(P[:,1]>.86,house(P)-lower(P),BIG)
belto=lambda P:.0075+.0525*ss(.52,.80,P[:,0]) # the chrome line runs on around the back edge of the bonnet
def r_belt(P):return np.where((P[:,1]>.86)&(P[:,0]<.60),np.abs(r_house(P)-belto(P))-.0065,BIG)
def r_cowl(P):return np.where((P[:,0]>.52)&(P[:,1]>.86),r_house(P)-belto(P)+.001,BIG)
def fr(q,x0=1.2):return lambda P:np.where(P[:,0]>x0,sdp(az(P),P[:,1],q),BIG)
def rr(q,x0=-1.45):return lambda P:np.where(P[:,0]<x0,sdp(az(P),P[:,1],q),BIG)
def r_gap(i):
    def g(P):
        d=sdl(P[:,0],P[:,1],GAPS[i])-.0022
        return np.where(az(P)>.35,d,BIG)
    return g
HG=[smooth([(.545,1.050),(.60,.985)],6,False),smooth([(.575,.70),(.562,.645),(.52,.620),(.35,.607),(0,.601)],10,False)]
def r_hatch(P):return np.where(P[:,0]<-1.5,np.minimum(sdl(az(P),P[:,1],HG[0]),sdl(az(P),P[:,1],HG[1]))-.0025,BIG)
def r_bump(P):
    x,y,z=P[:,0],P[:,1],az(P);a=np.where((x>1.5)&(z>.575),np.abs(y-(.602+.02*ss(1.9,1.6,x))),BIG);b=np.where((x<-1.45)&(x>-1.80)&(z>.66),np.abs(y-(.690+.05*(x+1.6))),BIG);return np.minimum(a,b)-.0020
def r_hood(P): # front shut line of the bonnet above the grille
    return np.where((P[:,0]>1.5)&(az(P)<.60),np.abs(sdp(az(P),P[:,1],GRL)-.0045)-.0015,BIG)

# signed centre lines: cutting along these first keeps thin shut lines unbroken
CL=[(lambda i:lambda P:np.where(az(P)>.35,sgl(P[:,0],P[:,1],GAPS[i]),BIG))(i) for i in range(4)]+[(lambda i:lambda P:np.where(P[:,0]<-1.5,sgl(az(P),P[:,1],HG[i]),BIG))(i) for i in range(2)]
CL+=[lambda P:np.where((P[:,0]>1.5)&(az(P)>.575),P[:,1]-(.602+.02*ss(1.9,1.6,P[:,0])),BIG),lambda P:np.where((P[:,0]<-1.45)&(P[:,0]>-1.80)&(az(P)>.66),P[:,1]-(.690+.05*(P[:,0]+1.6)),BIG),lambda P:np.where((P[:,0]>1.5)&(az(P)<.60),sdp(az(P),P[:,1],GRL)-.0045,BIG),lambda P:np.where((P[:,0]<.70)&(P[:,1]>.88),r_house(P)-.0075,BIG)]
