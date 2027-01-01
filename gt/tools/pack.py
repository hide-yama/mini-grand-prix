import sys,json,gzip,numpy as np,os,time,bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K=24;k=np.arange(K)+.5;ph=k*2.39996;r=np.sqrt(k/K);D=np.stack([r*np.cos(ph),r*np.sin(ph),np.sqrt(1-r*r)],1)
def bake(parts,skip=(),gy=0.):
    AP=[];AI=[];o=0
    for p in parts:
        if p.get('uv') is not None:continue
        F=p['F'];m=~np.isin(p['M'][F[:,0]],[p['mats'].index(s) for s in skip if s in p['mats']]);AP.append(p['P']+p['T']);AI.append(F[m]+o);o+=len(p['P'])
    AP.append(np.array([[-9,gy,-9],[9,gy,-9],[9,gy,9],[-9,gy,9]],float));AI.append(np.array([[0,2,1],[0,3,2]])+o)
    AP=np.vstack(AP);AI=np.vstack(AI);rc=BVHTree.FromPolygons(AP.tolist(),AI.tolist(),all_triangles=True).ray_cast;done={}
    for p in parts:
        W=p['P']+p['T'];key=np.round(np.concatenate([W*250,p['N']*3],1)).astype(int);_,ui,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
        if p['n'] in done:p['ao']=done[p['n']];continue
        n=p['N'][ui];a=np.where(np.abs(n[:,1:2])<.9,[[0,1.,0]],[[1.,0,0]]);t=np.cross(n,a);t/=np.maximum(np.linalg.norm(t,axis=1),1e-9)[:,None];b=np.cross(n,t);dd=D[None,:,0:1]*t[:,None]+D[None,:,1:2]*b[:,None]+D[None,:,2:3]*n[:,None];og=W[ui]+n*.004;ao=np.zeros(len(ui));og=og.tolist();dd=dd.tolist()
        for i in range(len(ui)):
            s=0.;v=Vector(og[i])
            for d in dd[i]:
                h=rc(v,d,1.8)[3];s+=1. if h is None else min(1,h/1.8)**.6*.7
            ao[i]=s/K
        two=np.isin(p['M'][ui],[p['mats'].index(m) for m in p['mats'] if not m.startswith(('Paint','Gloss_Black','Glass','Gap','WheelW','Plastic_Clad','Cowl'))])
        for i in np.where(two&(ao<.45))[0]:
            s=0.;v=Vector((W[ui[i]]-n[i]*.004).tolist())
            for d in dd[i]:
                h=rc(v,[-q for q in d],1.8)[3];s+=1. if h is None else min(1,h/1.8)**.6*.7
            ao[i]=max(ao[i],s/K)
        p['ao']=ao[inv]
def write(name,mats,parts,ground=0.):
    hd=dict(mats=mats,parts=[],ground=float(ground),**globals().get("EX",{}));out=[]
    for p in parts:
        s=max(np.abs(p['P']).max()/32767,1e-6);q=np.round(p['P']/s).astype(np.int16);n=np.round(np.clip(p['N'],-1,1)*127).astype(np.int8)
        V=np.zeros(len(q),dtype=[('p','<i2',3),('m','u1'),('a','u1'),('n','i1',3),('z','u1')]);V['p']=q;V['m']=p['G'];V['a']=np.round(p['ao']*255);V['n']=n
        h=dict(n=p['n'],t=np.round(p['T'],4).tolist(),s=float(s),v=len(q),i=int(p['F'].size));out+=[V.tobytes(),p['F'].astype('<u4').tobytes()]
        if p.get('uv') is not None:h['uv']=1;out.append(p['uv'].astype('<f4').tobytes())
        if p.get('g'):h['g']=p['g']
        hd['parts'].append(h)
    j=json.dumps(hd,separators=(',',':')).encode();j+=b' '*((-len(j))%4);fn=f'/root/gt/public/assets/cars/{name}.bin.gz';open(fn,'wb').write(gzip.compress(len(j).to_bytes(4,'little')+j+b''.join(out),6));print(name,os.path.getsize(fn)//1000,'KB',sum(h['i'] for h in hd['parts'])//3,'tris')
if __name__=='__main__':
    t0=time.time();import pickle
    z=np.load('/root/gt/work/mini_raw.npz');mm=json.load(open('/root/gt/work/mini_mats.json'));mats=[];parts=[]
    def part(src,n,T,rot=None):
        P,N,M,F=[z[f'{src}_{k}'] for k in 'PNMF'];
        if rot is not None:P=P@rot.T;N=N@rot.T
        for a in mm[src]:
            if a not in mats:mats.append(a)
        return dict(n=n,T=np.array(T,float),P=P,N=N,M=M,F=F,mats=mm[src],G=np.array([mats.index(a) for a in mm[src]])[M])
    Y=np.diag([-1.,1,-1]);a=np.radians(22);St=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]])
    glass=('Glass','Glass_F','Glass_R','Lens','Lens_Red')
    b=part('CarBody','CarBody',(0,0,0));parts=[b]
    for q,x,s in(('FL',1.2835,-1),('FR',1.2835,1),('RL',-1.2835,-1),('RR',-1.2835,1)):parts.append(part('Wheel','Wheel_'+q,(x,.302,s*.760),None if s>0 else Y))
    for q,x,s in(('FL',1.2835,-1),('FR',1.2835,1),('RL',-1.2835,-1),('RR',-1.2835,1)):parts.append(part('Brake','Brake_'+q,(x,.302,s*.760),None if s>0 else Y))
    parts.append(part('Steer','Steer',(.335,.800,.36)))
    bake(parts,glass)
    # glass goes to its own transparent part
    g=np.isin(b['M'][b['F'][:,0]],[b['mats'].index(s) for s in glass]);G=dict(b);G['n']='Glass'
    def sub(p,m):
        u,i=np.unique(p['F'][m],return_inverse=True);q=dict(p)
        for k_ in('P','N','M','G','ao'):q[k_]=p[k_][u]
        q['F']=i.reshape(-1,3);return q
    GL=sub(b,g);GL['n']='Glass';parts[0]=sub(b,~g);parts.append(GL)
    for n,P,N,uv,F in pickle.load(open('/root/gt/work/mini_dec.pkl','rb')):parts.append(dict(n='Decal',g=n,T=np.zeros(3),P=P,N=N,F=F,uv=uv,ao=np.ones(len(P))*.9,G=np.zeros(len(P),int)))
    write('mini',[dict(n=m,c=[1,1,1,1],r=.5,m=0) for m in mats],parts);print(mats,round(time.time()-t0,1))
