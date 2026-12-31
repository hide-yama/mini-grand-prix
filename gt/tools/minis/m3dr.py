# MINI 3-door (F56): the 5-door's nose, 72 mm less wheelbase, 89 mm less tail. Front stays where it is on the 5-door
XR=XF-2.495
_sh=lambda x:-.072*ss(-.05,-.95,x)-.085*ss(-1.22,-1.80,x)
def _W(P):Q=P.copy();Q[:,0]=P[:,0]+_sh(P[:,0]);Q[:,1]=P[:,1]+.010*ss(1.0,1.36,P[:,1]);return Q
for _n in('lower','house','spoiler','side_s','ws_s','rs_s','roofedge'):exec(f"_o_{_n}={_n}\ndef {_n}(P):return _o_{_n}(_W(P))")
WIN=[rpoly([(.60,.950),(.309,1.302),(-.505,1.314),(-.415,.985)],[.02,.07,.03,.03]),rpoly([(-.60,1.313),(-1.055,1.304),(-1.262,1.022),(-.570,.990)],[.03,.09,.03,.03])]
GAPS=[GAPS[0],smooth([(-.515,1.32),(-.432,.99),(-.452,.80),(-.446,.6),(-.452,.42),(-.468,.285)],12,False),GAPS[3]]
K.update(floor=(-1.58,1.85,.17,.70),hx=(-.27,),bounds=(-1.90,2.14,.10,1.50,-.02,.92),ant=-.93,rear_seat=-.74,name='',ex=[(-.43,.292)],wheel='5w')
CL=CL[:3]+CL[4:]
