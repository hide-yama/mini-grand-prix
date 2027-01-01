# もみじ峠（2027/1 カーブを増やして道を広げた版）: 道の駅 → 湖ぞい → ヘアピンの登り → 山頂の茶屋 → もみじのトンネル → 下りS字 → 沢をとぶジャンプ → 赤い橋 → 千本鳥居 → 湖ぞい
import numpy as np
seed=11
E=2.2 # how much wider than the standard road on each side (asphalt 14 m, wall to wall 16 m)
# corners: polygon points with the radius of the bend at each, heights along the way
V=[ # x, z, R, height(or None)
 (-235,447,60,6),(-120,398,50,6),(10,454,50,6.3),(120,452,60,6.6),(235,404,55,8.2),(362,394,46,11),(410,296,44,16),(352,228,34,20),(428,160,34,26),(338,128,42,31),
 (190,160,50,38),(10,134,30,46),(10,68,30,49.5),(140,92,50,55),(250,48,46,61),(335,64,46,67),(434,64,30,72.5),(434,2,30,76.5),(310,20,50,82),(190,-20,50,89),(100,10,46,94.5),(14,0,31,99),(14,-66,31,102),
 (130,-66,50,107),(240,-110,50,111),(340,-96,46,114),(372,-190,55,116.5),(330,-326,48,118.5),(90,-326,80,118),(-30,-284,70,116),(-150,-316,70,112),
 (-250,-392,55,104),(-400,-360,46,94),(-440,-262,40,86),(-545,-262,42,79),(-610,-334,44,72),(-700,-300,44,66),(-672,-212,40,61.5),(-774,-190,44,55),(-776,-40,60,44.5),(-726,14,42,42),(-768,72,44,39),
 (-768,232,50,28),(-832,310,44,22),(-782,400,44,15.5),(-838,488,36,9.5),(-740,500,40,7.5),(-690,447,50,6.5)]
def path(V=V,st=4.,x0=-520):
    v=np.array([a[:2] for a in V],float);n=len(V);out=[];hs=[]
    for i in range(n):
        a,b,c=v[i-1],v[i],v[(i+1)%n];u=(a-b)/np.hypot(*(a-b));w=(c-b)/np.hypot(*(c-b))
        al=np.arccos(np.clip(u@w,-1,1));R=V[i][2];t=R/np.tan(al/2);out.append((b+u*t,b+w*t,b,R,np.pi-al,t))
    L=[np.hypot(*(v[(i+1)%n]-v[i]))-out[i][5]-out[(i+1)%n][5] for i in range(n)]
    pts=[];S=0;HA=[]
    for i,(p,q,b,R,ang,t) in enumerate(out):
        m=(u:=((p-b)/t+(q-b)/t));m=m/np.hypot(*m);C=b+m*np.hypot(R,t);a0=np.arctan2(*(p-C)[::-1]);a1=np.arctan2(*(q-C)[::-1]);d=(a1-a0+np.pi)%(2*np.pi)-np.pi
        k=max(int(R*abs(d)/1.),2);A=a0+np.linspace(0,d,k);HA.append((len(pts)+k//2,V[i][3]));pts+=[C+R*np.array([np.cos(x),np.sin(x)]) for x in A]
        q2=out[(i+1)%n][0];l=max(L[i],0);k=int(l);pts+=[q+(q2-q)*j/max(k,1) for j in range(1,k)]
    P=np.array(pts);ds=np.hypot(*(np.roll(P,-1,0)-P).T);s=np.r_[0,np.cumsum(ds)];T=s[-1]
    hx=[s[j] for j,_ in HA];hy=[h for _,h in HA];hh=np.interp(s[:-1],[hx[-1]-T]+hx+[hx[0]+T],[hy[-1]]+hy+[hy[0]])
    i0=min((i for i in range(len(P)) if abs(P[i,1]-447)<1),key=lambda i:abs(P[i,0]-x0))
    Q=np.c_[P,hh];Q=np.roll(Q,-i0,0);ds=np.hypot(*(np.roll(Q[:,:2],-1,0)-Q[:,:2]).T);s=np.r_[0,np.cumsum(ds)];T=s[-1]
    ss=np.arange(int(T/st))*T/int(T/st);QQ=np.vstack([Q,Q[:1]]);return np.stack([np.interp(ss,s,QQ[:,k]) for k in range(3)],1),L
P=path()[0]
bridge=((-768,80),(-768,222))
tunnel=None
gaps=[((-775,-128),(-775,-102))]
hill=None
rivers=[([(-1700,700,-2.4),(-1300,520,-2.4),(-1080,330,-2.2),(-940,190,-1.8),(-770,132,-1.4),(-620,110,-.9),(-480,60,4),(-330,40,16),(-190,0,34),(-90,-90,62)],15,.62),
 ([(-1250,-20,-1),(-1000,-90,16),(-880,-112,28),(-777,-115,35),(-650,-125,44),(-520,-150,56),(-380,-170,76)],3.5,1.15)]
def inland(X,Z,n):
    q=(np.abs((X+60)/1180)**4+np.abs((Z-860)/395)**4)**.25
    return (q-1)*395+32*n(1/160,4,5)+34*n(1/300,3,6)
def base(X,Z,inl,wx,wz,smooth,fbm,ridge):
    b=np.where(inl>0,3+20*smooth(0,220,inl)+.13*np.clip(inl-100,0,None),inl*.10)
    m=ridge(wx,wz,1/820,6,3)
    h=b+smooth(40,600,inl)*(m-.30)*300+smooth(0,200,inl)*12*fbm(X,Z,1/160,5,8)
    h+=smooth(80,800,inl)*(ridge(wx,wz,1/360,5,55)-.35)*95
    h+=smooth(700,2200,inl)*300*ridge(wx,wz,1/1200,5,40)
    h+=smooth(100,700,inl)*smooth(850,1200,Z)*160
    return np.where(inl<0,np.minimum(h,inl*.10),h)
pads=[(-360,408,30,None,16),(-300,408,30,None,16),(-420,408,28,None,16),(238,-350,20,None,12),(190,-352,18,None,12)]
dmin=.35
avenue=[(((130,-326),(-215,-365)),4.4,7.4,3,1.28,1.6),(((-575,-295),(-712,-285)),6.,7.6,3,.8,1.05),(((-20,452),(250,412)),13.,8.4,3,.75,.95)]
def species(n1,n2,h,r,x,z):
    con=(n1*.8+n2*.45-(.18))>.10
    t=np.where(con,0,np.where(r<.62,3,np.where(n2>.1,1,2)))
    t=np.where(con&(r>.80),3,t)
    return t.astype(float)
