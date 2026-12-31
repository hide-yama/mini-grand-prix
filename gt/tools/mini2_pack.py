# AO bake + write for the cars of mini2_build.py: python3 mini2_pack.py <id> <out id>
import sys,json,numpy as np,time,pickle;import pack
ID,OUT=sys.argv[1:3];t0=time.time();z=np.load(f'/root/gt/work/{ID}_raw.npz');X=pickle.load(open(f'/root/gt/work/{ID}_x.pkl','rb'));mats=[]
def part(src,n,T,rot=None):
    P,N,M,F=[z[f'{src}_{k}'] for k in 'PNMF']
    if rot is not None:P=P@rot.T;N=N@rot.T
    nm=X['mats'][src];[mats.append(a) for a in nm if a not in mats];return dict(n=n,T=np.array(T,float),P=P,N=N,M=M,F=F,mats=nm,G=np.array([mats.index(a) for a in nm])[M])
Y=np.diag([-1.,1,-1]);glass=('Glass','Glass_F','Glass_R','Lens','Lens_Red');b=part('CarBody','CarBody',(0,0,0));parts=[b]
for src in('Wheel','Brake'):
    for q,x,s in(('FL',X['XF'],-1),('FR',X['XF'],1),('RL',X['XR'],-1),('RR',X['XR'],1)):parts.append(part(src,src+'_'+q,(x,X['WR']-.002,s*X['zt']),None if s>0 else Y))
sx,dx,dy,sz=X['cab'];parts.append(part('Steer','Steer',(.335*sx+dx,.800+dy,.36*sz)));pack.bake(parts,glass)
g=np.isin(b['M'][b['F'][:,0]],[b['mats'].index(s) for s in glass])
def sub(p,m):
    u,i=np.unique(p['F'][m],return_inverse=True);q=dict(p)
    for k in('P','N','M','G','ao'):q[k]=p[k][u]
    q['F']=i.reshape(-1,3);return q
GL=sub(b,g);GL['n']='Glass';parts[0]=sub(b,~g);parts.append(GL)
for n,P,N,uv,F in X['dec']:parts.append(dict(n='Decal',g=n,T=np.zeros(3),P=P,N=N,F=F,uv=uv,ao=np.ones(len(P))*.9,G=np.zeros(len(P),int)))
pack.EX=dict(mk=1,cab=[round(float(v),4) for v in X['cab']],dim=[round(v,3) for v in X['dim']]);pack.write(OUT,[dict(n=m,c=[1,1,1,1],r=.5,m=0) for m in mats],parts);print(X['dim'],round(time.time()-t0,1))
