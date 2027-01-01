# ダム湖: アーチダムの上(スタート) → らせん高架 → 放水アーチの下 → 川ぞいと発電所 → トンネル → 風車と天文台の尾根 → 湖の橋と水門ジャンプ → 湖岸 → ダムへ
import numpy as np
seed=71
ZD=lambda x:-24+(np.asarray(x,float)/200.)**2*64
RX=lambda z:26*np.sin((np.asarray(z,float)-60)/150.)*np.clip((np.asarray(z,float)-60)/120.,0,1)
LV=80.
P=[(-205,43,86),(-150,12,86),(-80,-14,86),(0,-24,86),(80,-14,86),(150,12,86),(210,52,85.4)]
C=(292,172);R_=58
for k in range(16):
    a=np.radians(-100+k*39.33);P.append((C[0]+R_*np.cos(a),C[1]+R_*np.sin(a),84-k*4.32))
P+=[(222,226,15.6),(160,196,14.6),(112,128,14.4),(58,78,15),(0,64,15.4),(-58,78,15),(-112,128,14.4),(-140,200,13.8),(-128,290,13.2),(-100,370,12.6),(-118,455,13.4),(-190,520,17.5),(-285,520,23.5),(-350,455,30),(-385,375,36.5),(-460,322,43.5),(-552,338,51.5),(-626,300,59.5),(-632,214,67.5),(-560,160,75.5),(-512,88,83.5),(-560,10,91.5),(-650,-12,99),(-738,-52,107),(-770,-142,113),(-712,-222,116),(-612,-236,114),(-560,-306,107.5),(-612,-384,101),(-700,-420,96),(-728,-512,91),(-660,-590,87.5),(-552,-606,86),(-440,-572,86),(-335,-520,86.2),(-235,-484,86.4),(-130,-470,86.4),(-52,-420,86.2),(-62,-330,86.2),(-150,-292,86.2),(-250,-300,86),(-340,-262,86),(-372,-170,86),(-338,-84,86),(-312,-5,86),(-268,46,86)]
bridge=None
via=[((-178,28),(112,128)),((90,102),(-92,104)),((-590,-604),(-318,-276))]
tunnel=((-312,500),(-375,392))
gaps=[((-252,-490),(-222,-480))]
hill=(62,62,52)
rivers=[([(float(RX(z)),float(z),-3.4) for z in np.r_[-4,np.arange(20,2000,30.)]],13,.62)]
lake=LV
def lakem(X,Z): return (Z<ZD(X))&(X>-1000)&(X<700)
def inland(X,Z,n): return np.full_like(X,900.)
def lakeq(X,Z,fbm):
    a=np.hypot((X+130)/300,(Z+330)/300);b=np.hypot((X+390)/300,(Z+590)/150);c=np.hypot((X-60)/330,(Z+620)/260);d=np.hypot((X-0)/215,(Z+60)/120)
    k=9.;return -np.log(np.exp(-k*a)+np.exp(-k*b)+np.exp(-k*c)+np.exp(-k*d))/k+.10*fbm(X,Z,1/120,4,5)
def base(X,Z,inl,wx,wz,smooth,fbm,ridge):
    q=lakeq(X,Z,fbm)
    lk=np.where(q<1,LV-42*np.clip(1-q**2,0,1)**.6,LV+np.clip(q-1,0,9)*115)
    d=np.abs(X-RX(Z));v=1.5+.62*np.clip(d-28,0,None)
    far=smooth(700,1700,np.hypot(X+150,Z+60))*(120+420*ridge(wx,wz,1/900,6,13))
    hills=70+110*ridge(wx,wz,1/420,5,31)
    v=np.minimum(v,hills*(.35+.65*smooth(40,260,d))+45*smooth(-10,200,60-Z))+far
    w=np.minimum(LV+22+90*ridge(wx,wz,1/460,5,31)+far,lk+far*.5)
    t=smooth(-14,-4,Z-ZD(X))
    t=np.where(np.abs(X)>240,smooth(-60,160,Z-40),t)
    h=w*(1-t)+v*t
    return h
pads=[(C[0],C[1],66,9.,40),(-196,330,34,12.2,16),(-196,392,30,12.2,16),(-812,-205,24,None,14),(-400,-20,0,None,1)]
pads=pads[:4]
dmin=0
avenue=[]
def green(x,z):
    sm=lambda a,b,v:np.clip((v-a)/(b-a),0,1)
    g=np.ones_like(x,float);d=np.abs(x-RX(z))
    g=np.where(z>ZD(x)-10,np.minimum(g,sm(26,60,d+np.clip(z-420,0,400)*.2)),g)
    g=np.where((z>ZD(x)-14)&(z<130)&(np.abs(x)<150),0,g)
    for cx,cz,rx,rz in [(-690,-150,150,120),(-812,-205,40,40)]: g=np.minimum(g,.06+.94*sm(.85,1.15,np.hypot((x-cx)/rx,(z-cz)/rz)))
    return g
def species(n1,n2,h,r,x,z):
    con=(n1*.8+n2*.5-.05)>0
    return np.where(con,np.where(r>.85,1,0),np.where(r>.5,1,2)).astype(float)
def keep(x,z):
    # nothing rises in front of the dam face, nor above the plunge pool
    d=np.abs(x);f=np.where((z>ZD(x)-9)&(z<110)&(d<230),np.maximum(1.5,.62*(d-34)-2)+np.clip(z-60,0,99)*.6,999.)
    return f

# 2027/1: more corners and a wider road, laid over the first shape (tools/base, see bend.py). Numbers are samples of the old road
from bend import zig
E=2.2
bends=[zig(799,1076,6,24,42,1,0.95),zig(1154,1332,3,23,42,-1,1.09),zig(1346,1554,4,23,50,-1,0.74),zig(1567,1774,4,16,40,-1,0.36),zig(1777,2005,4,16,50,1,0.59),zig(2013,2159,2,19,40,-1,0.87),zig(2479,2672,3,23,40,1,1.03)]
narrow=[(2670,2704),(0,790)]
