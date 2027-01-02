import * as THREE from 'three';import {far} from './less.js';
import{drawPicc}from'./picc.js';
import {U,G,Q,mat,gz,LAY} from './core.js';
// ---------------------------------------------------------------- materials
// type: 0 plain 1 paint 2 glass 3 clear lens 4 tail lamp 5 head LED 6 tyre 7 metal 8 blinker 9 reverse/white 10 interior 11 screen
const KIND=[[/^Paint_White|Stripe/,[0,.28,0,1]],[/^Paint|Body/,[1,.34,0,1]],[/Gloss|Piano/,[0,.10,0,.6]],[/^Glass|Window/,[2,.03,0,0]],[/^Lens|HeadGlass/,[3,.02,0,0]],[/Tail_Line|Tail_Lit|Brake/,[4,.10,0,1]],[/^Tail|Lamp_Red|Red_Lens/,[4,.08,0,1]],[/LED|Head_?light|DRL/i,[5,.2,0,0]],[/Tire|Tyre/,[6,.82,0,0]],[/Rim|Wheel_S|Alloy/,[7,.26,.9,.3]],[/Chrome|Silver|Mirror/,[7,.07,1,0]],[/Amber|Blink|Orange/,[8,.1,0,1]],[/Plate/,[0,.45,0,0]],[/WheelWell/,[0,.95,0,0]]];
// explicit table for the hand-built MINI: colour, type, rough, metal, coat
const M9={Paint_ChiliRed:[.31,.007,.007,1,.36,0,1],Paint_Shade:[.31,.007,.007,1,.36,0,1],Gap:[.006,.006,.006,0,.9,0,0],Plastic_Clad:[.020,.021,.023,0,.62,0,0],Gloss_Black:[.006,.006,.008,0,.12,0,.8],Chrome:[.82,.83,.84,7,.07,1,0],Cowl:[.012,.012,.013,0,.7,0,0],Paint_White:[.74,.74,.71,0,.35,0,1],Paint_RoofC:[.74,.74,.71,24,.35,0,1],LED_Ring:[.85,.87,.9,5,.25,0,0],Lamp_Bowl:[.35,.36,.40,7,.18,.8,0],Lamp_Lens:[.55,.58,.65,7,.05,.6,1],LED_Main:[.9,.9,.95,5,.1,0,0],LED_Fog:[.7,.7,.75,13,.1,.3,0],Mesh_Black:[.008,.008,.009,0,.6,0,0],Tail_Smoke:[.10,.003,.004,14,.12,0,.6],Tail_Line:[.62,.02,.015,4,.2,0,.5],Tail_Red:[.45,.012,.01,14,.15,0,.8],WheelWell:[.008,.008,.008,0,.95,0,0],Mirror:[.75,.77,.8,7,.02,1,0],Plastic_Black:[.014,.014,.015,0,.5,0,0],Int_Seat:[.022,.021,.021,10,.55,0,0],Int_Dash:[.016,.016,.017,10,.62,0,0],Int_Wheel:[.018,.017,.017,10,.45,0,0],LED_Amb:[.1,.45,.9,11,.3,0,0],Stripe_White:[.80,.80,.78,0,.3,0,1],Tire:[.016,.016,.017,6,.86,0,0],Rim_Silver:[.60,.61,.62,7,.34,.55,.5],Rim_Dark:[.05,.05,.055,7,.45,.6,0],Disc:[.38,.37,.36,7,.32,1,0],Glass:[.02,.025,.025,20,.02,0,0],Glass_F:[.0,.0,.0,21,.02,0,0],Glass_R:[.02,.025,.025,20,.02,0,0],Lens:[.0,.0,.0,22,.02,0,0],Lens_Red:[.30,.006,.006,23,.02,0,0]};
const OV={Rim_Silver:[.62,.63,.64,7,.36,.45,.5],Rim_Dark:[.05,.05,.055,7,.45,.6,0],Tire:M9.Tire,Chrome:M9.Chrome,Reflector:[.55,.57,.6,7,.22,.7,0],DarkChrome:[.22,.225,.235,7,.16,.9,.6],Grille_Dark:[.03,.031,.034,0,.32,0,.7],Brake_Disc:M9.Disc,Lamp_White:[.85,.87,.9,5,.2,0,0]};
export const carUni={uCarEnv:{value:null},uCarC:{value:new THREE.Vector3},uFill:{value:new THREE.Vector3}};
export const CAR_FS=`
in vec3 vW,vN,vL;flat in vec4 vC,vP;in float vAo;uniform samplerCube uCarEnv;uniform vec3 uCarC;uniform vec4 uLamp;uniform float uId,uEnvK,uDirt,uGy,uInd,uGhost;uniform vec3 uSeat,uFill;
vec3 cenv(vec3 wp,vec3 r,float rough){vec3 q=r;if(r.y<-.01){float t=(wp.y-uGy)/-r.y;q=normalize(wp+r*t-uCarC);if(t>6.)q=mix(q,r,min((t-6.)/20.,1.));}
 vec3 e=textureLod(uCarEnv,q,7.*sqrt(rough)*.9).rgb;return mix(textureLod(uEnv,r,uEnvMax*sqrt(rough)*.92).rgb*uAmb,e,uEnvK);}
`;
const FS=CAR_FS+`
in vec3 vLv;uniform vec4 uWa,uWb,uRow;
// what you see through the side windows: seats, roof lining and the view out of the far side, traced in a box
vec3 cabin(vec3 p,vec3 r){float y0=uWa.z,yt=uWa.w,zz=uWb.x-.07,xb=uWa.y,x0=uWa.x+.1;vec3 lo=vec3(x0,y0-.5,-zz),hi=vec3(xb,yt-.03,zz);p=clamp(p,lo+.002,hi-.002);
 vec3 ir=1./(r+vec3(equal(r,vec3(0.)))*1e-5);vec3 tb=(mix(lo,hi,step(0.,r))-p)*ir;float tE=min(tb.x,min(tb.y,tb.z));vec3 pe=p+r*tE;float t=tE;vec3 n=-sign(r)*vec3(equal(tb,vec3(tE)));vec3 al=vec3(.03);bool out_=false;
 if(pe.y>y0+.02&&tE!=tb.y){out_=true;if(tE==tb.z&&(abs(pe.x-uWb.y)<.055||pe.x<x0+.12))out_=false;}else if(tE==tb.y&&r.y>0.)al=vec3(.34,.33,.31);
 vec3 sr=vec3(r.x+.26*r.y,r.y,r.z),is=1./(sr+vec3(equal(sr,vec3(0.)))*1e-5);
 for(int k=0;k<3;k++){float X=k==0?uRow.x:k==1?uRow.y:uRow.z;if(X<-8.)continue;for(int s=-1;s<2;s+=2){vec3 c=vec3(X,y0-.16,float(s)*uWb.x*.46),h=vec3(.07,.30,k==0?.23:uWb.x*.44);vec3 q=p-c;q.x+=.26*q.y;vec3 a=(-h-q)*is,b=(h-q)*is,mn=min(a,b),mx=max(a,b);float tn=max(mn.x,max(mn.y,mn.z)),tf=min(mx.x,min(mx.y,mx.z));if(tn>0.&&tn<tf&&tn<t){t=tn;n=-sign(sr)*vec3(equal(mn,vec3(tn)));vec3 hp=q+sr*tn;al=uSeat*(abs(hp.z)>h.z-.05?.7:1.);out_=false;}
  c=vec3(X-.02,y0+.235,float(s)*uWb.x*.46);h=vec3(.045,.075,.125);q=p-c;q.x+=.26*q.y;a=(-h-q)*is;b=(h-q)*is;mn=min(a,b);mx=max(a,b);tn=max(mn.x,max(mn.y,mn.z));tf=min(mx.x,min(mx.y,mx.z));if(tn>0.&&tn<tf&&tn<t){vec3 hp=q+sr*tn;float cr=length(max(abs(hp.yz)-h.yz+.04,0.));if(cr<.04){t=tn;n=-sign(sr)*vec3(equal(mn,vec3(tn)));al=uSeat*.9;out_=false;}}}}
 {vec3 c=vec3(xb-.22,y0-.14,0.),h=vec3(.24,.17,zz);vec3 q=p-c;vec3 a=(-h-q)*ir,b=(h-q)*ir,mn=min(a,b),mx=max(a,b);float tn=max(mn.x,max(mn.y,mn.z)),tf=min(mx.x,min(mx.y,mx.z));if(tn>0.&&tn<tf&&tn<t){t=tn;n=-sign(r)*vec3(equal(mn,vec3(tn)));al=vec3(.022);out_=false;}}
 {vec3 c=vec3(xb-.52,y0-.02,uWb.x*.46),e=p-c;vec3 wn=normalize(vec3(-.9,.42,0.));float u=-dot(e,wn)/dot(r,wn);if(u>0.&&u<t){vec3 q=e+r*u;float l=length(q);if(abs(l-.175)<.014||(l<.17&&(abs(q.z)>abs(q.y)*3.&&abs(q.y)<.03))||l<.05){t=u;n=wn;al=vec3(.018);out_=false;}}}
 vec3 wr=-normalize(uCam-vW);if(out_)return textureLod(uCarEnv,wr,1.5).rgb*.72;
 vec3 hp=p+r*t;float dy=saturate((hp.y-y0+.35)/.6);return al*(envD(vec3(0.,1.,0.))*(.16+.42*dy*(.6+.4*max(n.y,0.)))+uSunCol*.10*dy*max(dot(n,normalize(vec3(.5,.8,.35))),.12)*(1.-uInd));}
void main(){
#ifdef GH
 if(uGhost>0.&&ign(gl_FragCoord.xy+5.588*mod(uFrame,16.))>uGhost)discard;
#endif
 vec3 v=normalize(uCam-vW);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float ty=vC.w,rough=vP.x,metal=vP.y,coat=vP.z;vec3 base=vC.rgb;float ao=vAo;vec3 em=vec3(0.);
 float d=distance(uCam,vW);if(!gl_FrontFacing&&(ty<1.5)&&vL.y>.3&&uId>.5){base=vec3(.045,.043,.040);coat=0.;rough=.9;ty=0.;ao*=.55;metal=0.;}
 float dirt=uDirt*smoothstep(.75,.15,vL.y)*(.5+.5*texture(uNoise,vL.xy*.9).b);
 if(ty>5.5&&ty<6.5){float r=length(vL.xy);float a=atan(vL.y,vL.x);base=vec3(.018);float side=smoothstep(.3,.9,abs(vN.y)*0.+abs(normalize(vL.xy).x*0.+1.));rough=.88;}
 if(ty>4.5&&ty<5.5){em=vec3(1.,.97,.90)*uLamp.x;base=vec3(.75);}
 if(ty>7.5&&ty<8.5){em=vec3(1.,.38,.02)*uLamp.w;}
 if(ty>8.5&&ty<9.5){em=vec3(1.)*uLamp.z;}
 if(ty>10.5&&ty<11.5)em=base*.5;if(ty>12.5&&ty<13.5)em=vec3(1.,.93,.8)*uLamp.x*.6;if(ty>13.5&&ty<14.5)em=base*uLamp.y*.25;
 base=mix(base,vec3(.16,.14,.115)*.8,dirt*.6);coat*=1.-dirt*.9;rough=mix(rough,.8,dirt*step(ty,8.));if(ty>9.5&&ty<10.5)ao*=.8;
 vec3 f0=mix(vec3(.04),base,metal);vec3 alb=base*(1.-metal);
 if(ty>1.5&&ty<2.5){alb*=.0;f0=vec3(.06);ao=max(ao,.6);if(d<60.&&uWb.w>0.){float pv=smoothstep(uWb.y+.02,uWb.y-.02,vL.x)*uWb.z;em=cabin(vL,-normalize(vLv))*mix(vec3(.66,.70,.68),vec3(.15,.16,.165),pv)*smoothstep(60.,40.,d);}}
 if(ty>2.5&&ty<3.5){alb=vec3(.10);f0=vec3(.06);}
 if(ty>3.5&&ty<4.5){em=base*vec3(1.6,.5,.4)*uLamp.y;f0=vec3(.05);}
 float nv=max(dot(n,v),.001);float sh=sunShadow(vW,n)*(1.-uInd);if(ty>9.5&&ty<10.5)sh*=.35;
 // ambient with the ground & surroundings
 vec3 R=reflect(-v,n);float so=saturate(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao);
 if(uHallN>0)gH=hallAt(vW);vec3 amb=envD(n)*(1.-uInd*.96)+uInd*vec3(1.,.86,.66)*(.35+.5*max(n.y,0.));float up=.5-.5*n.y;amb=mix(amb,(uSunCol*max(uSunDir.y,0.)*.09*sh+amb*.3)*vec3(1.,.98,.95),up*.8);
 vec3 c=vec3(0.);
 if(ty>.5&&ty<1.5){ // solid/metallic paint under clear coat
  vec3 bn=n;float fl=0.;if(d<9.){vec3 q=floor(vL*900.);float h=fract(sin(dot(q,vec3(12.99,78.23,37.71)))*43758.5);fl=step(.93,h)*exp(-d*.4);}
  float face=pow(nv,.6);vec3 a2=alb*mix(.62,1.1,face);vec3 fb=mix(vec3(.03),base*.35,.5);
  c=(brdf(bn,v,uSunDir,a2,fb,.42)*(1.+fl*1.))*uSunCol*sh+amb*a2*ao+cenv(vW,R,.42)*fb*.55*so;
 }else c=brdf(n,v,uSunDir,alb,f0,rough)*uSunCol*sh+amb*alb*ao+cenv(vW,R,rough)*(f0*envAB(rough,nv).x+envAB(rough,nv).y)*so;
 if(coat>.0){float F=(.04+.96*pow(1.-nv,5.))*coat;c*=1.-F;c+=cenv(vW,R,.0)*F*saturate(so*1.15);vec3 h=normalize(v+uSunDir);float a=.0012;c+=uSunCol*sh*coat*min(D_ggx(max(dot(n,h),0.),.022),900.)*V_sm(max(dot(n,uSunDir),0.),nv,.05)*Fs(vec3(.04),max(dot(v,h),0.))*max(dot(n,uSunDir),0.);}
 c+=headL(vW,n,v,alb,f0,max(rough,.2))*step(1.5,uId);
 c+=alb*uFill*ao*(.45+.55*max(n.y,0.)+.35*nv);c+=em;oC=vec4(atmos(c,vW),1.-uId/16.);}`;
const GFS=CAR_FS+`
void main(){if(uGhost>0.)discard;vec3 v=normalize(uCam-vW),n=normalize(vN);bool bk=dot(n,v)<0.;if(bk)n=-n;if(vC.w>21.5&&vC.w<22.5)bk=false;float nv=max(dot(n,v),.02);float F=.04+.96*pow(1.-nv,5.);F=min(F*1.7,1.);float ty=vC.w;bool ln=ty>21.5&&ty<22.5;if(ln)F=min(F*1.8+.13,1.);vec3 R=reflect(-v,n);float sh=sunShadow(vW,n)*(1.-uInd);
 vec3 c=cenv(vW,R,0.)*F*(bk?.15:1.)*max(vAo,.55);if(!bk){vec3 h=normalize(v+uSunDir);c+=uSunCol*sh*min(D_ggx(max(dot(n,h),0.),.02),900.)*V_sm(max(dot(n,uSunDir),0.),nv,.05)*F*max(dot(n,uSunDir),0.);}
 float a=ty<20.5?.42:ty<21.5?.10:ty<22.5?.03:.30;if(ty>22.5){vec3 q=vec3(.35,.01,.01);c+=q*.12*(envD(n)+uSunCol*max(dot(n,uSunDir),0.)*sh*.2)+vec3(.9,.03,.02)*uLamp.y*.06;}
 if(ln&&!bk){float w=smoothstep(.70,.80,R.y)*(1.-smoothstep(.93,.985,R.y)),e=smoothstep(.62,.25,nv);a=.15+.22*w+.2*e;c+=vec3(.55,.60,.64)*(.11+.34*w+.12*e)*(envD(n)+uSunCol*max(dot(n,uSunDir),0.)*sh*.25);}a=mix(a,1.,F*(bk?.2:.9));
 #ifdef COCK
 if(bk){a=ty<20.5?.12:.04;c*=.35;}
 #endif
 c+=vec3(.25,.28,.26)*.0;oC=vec4(atmos(c,vW)*1.,a);}`;
const DFS=CAR_FS+`in vec2 vUv;uniform sampler2D uAtl;void main(){vec4 t=texture(uAtl,vUv);if(t.a<.02)discard;vec3 v=normalize(uCam-vW),n=normalize(vN);if(dot(n,v)<-.2)discard;float m=vP.y,nv=max(dot(n,v),.02);vec3 b=t.rgb/max(t.a,.01);b=pow(b,vec3(2.2));vec3 f0=mix(vec3(.04),b,m);float sh=sunShadow(vW,n);float r=mix(.4,.15,m);
 vec3 c=brdf(n,v,uSunDir,b*(1.-m),f0,r)*uSunCol*sh+envD(n)*b*(1.-m)*vAo+cenv(vW,reflect(-v,n),r)*(f0*envAB(r,nv).x+envAB(r,nv).y);c+=headL(vW,n,v,b*(1.-m),f0,.4)*step(1.5,uId);oC=vec4(atmos(c,vW),t.a);}`;
const VS=`
#ifdef DECAL
in vec2 uv2;out vec2 vUv;uniform vec4 uRc;
#endif
in vec3 pq;in vec2 ma;in vec3 nq;uniform float uS;uniform vec4 uMc[40],uMp[40];uniform vec3 uPaint,uRoof;uniform vec2 uPR;out vec3 vW,vN,vL,vLv;flat out vec4 vC,vP;out float vAo;
void main(){int m=int(ma.x+.5);vL=pq*uS;
#ifdef DECAL
vUv=uRc.xy+uv2*uRc.zw;
#endif
vC=uMc[m];vP=uMp[m];if(vC.w==1.){vC.rgb=uPaint;}else if(vC.w==24.){vC.rgb=uRoof;vC.w=0.;}vAo=ma.y/255.;vec4 w=modelMatrix*vec4(vL,1.);vW=w.xyz;vN=mat3(modelMatrix)*nq;vLv=(cameraPosition-vW)*mat3(modelMatrix);gl_Position=projectionMatrix*viewMatrix*w;}`;
const PL={gtr:['GT 32'],fit:['GR 1'],prius:['PR 60'],axela:['BM 20'],roadster:['NA 6'],ae86:['AE 86'],n500:['FI 500'],beetle:['TYPE 1'],harrier:['HR 80'],jimny:['JB 64',1],hustler:['MR 52',1],alphard:['AL 40'],m3dr:['F 56'],mclb:['F 54'],mace:['J 05'],mcty:['U 25'],rover:['MK 10'],every:['DA 17',1],nbox:['JF 3',1],vell:['AH 40'],crown:['CR 220'],beat:['PP 1',1],carry:['DA 16',1],fiat500:['312 A'],passo:['M 700']};
const plT={};export function plateTex(nm){if(plT[nm])return plT[nm];const[tx,k]=PL[nm]||['GP 1'],c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.fillStyle=k?'#e9b80a':'#f3f3ee';x.beginPath();x.roundRect(2,2,508,252,18);x.fill();x.strokeStyle='#8a8f8a';x.lineWidth=3;x.stroke();x.fillStyle=k?'#141414':'#0e5a34';x.font='700 58px "Hiragino Sans","Noto Sans CJK JP",sans-serif';x.fillText('MINI GP',256,48);x.font='800 142px "Helvetica Neue",Arial,sans-serif';const w=x.measureText(tx).width;x.save();x.translate(256,162);x.scale(Math.min(1,460/w),1);x.fillText(tx,0,0);x.restore();const t=new THREE.CanvasTexture(c);t.premultiplyAlpha=true;t.anisotropy=8;return plT[nm]=t;}
let atl=null;const RC={picc:[0,0,512,150],picR:0,cooper:[0,150,512,126],jack:[0,276,256,96],plate:[0,372,512,256],logo:[256,276,384,96*1.0],clubman:[520,0,500,60],aceman:[520,64,500,70],countryman:[520,138,500,52]};
export function atlas(){if(atl)return atl;const c=document.createElement('canvas');c.width=1024;c.height=640;const x=c.getContext('2d');const W='#f4f3ee';
 x.textAlign='center';x.textBaseline='middle';drawPicc(x,8,6,.64,W);x.fillStyle=W;
 x.save();x.translate(256,213);x.font='italic 900 104px "Arial Black","Helvetica Neue",Arial,sans-serif';const w2=x.measureText('COOPER').width;x.scale(490/w2,1);x.fillStyle='#e9ecee';x.strokeStyle='#555';x.lineWidth=5;x.strokeText('COOPER',0,0);x.fillText('COOPER',0,0);x.restore();
 // side scuttle : union flag in red/white on black
 x.save();x.beginPath();x.rect(0,276,256,96);x.clip();x.fillStyle='#16357f';x.fillRect(0,276,256,96);x.translate(128,324);const L=(a,b,c,d,w,s)=>{x.strokeStyle=s;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke();};L(-140,-56,140,56,20,'#eef0f2');L(-140,56,140,-56,20,'#eef0f2');L(-140,-56,140,56,6,'#c4141c');L(-140,56,140,-56,6,'#c4141c');L(-140,0,140,0,34,'#eef0f2');L(0,-60,0,60,38,'#eef0f2');L(-140,0,140,0,18,'#c4141c');L(0,-60,0,60,20,'#c4141c');x.restore();
 // number plate
 x.fillStyle='#f3f3ee';x.beginPath();x.roundRect(2,374,508,252,18);x.fill();x.strokeStyle='#8a8f8a';x.lineWidth=3;x.stroke();x.fillStyle='#0e5a34';x.font='700 62px "Hiragino Sans","Noto Sans CJK JP",sans-serif';x.fillText('MINI GP',256,420);x.font='800 150px "Helvetica Neue",Arial,sans-serif';x.fillText('F 55',256,532);
 // winged badge
 x.save();x.translate(448,324);x.fillStyle='#e6e9ec';for(const s of[1,-1]){x.save();x.scale(s,1);for(let i=0;i<4;i++){const y=-26+i*15,l=182-i*24;x.beginPath();x.moveTo(40,y);x.lineTo(l,y);x.quadraticCurveTo(l-14,y+9,l-26,y+9);x.lineTo(40,y+9);x.fill();}x.restore();}
 x.beginPath();x.arc(0,0,46,0,7);x.fill();x.fillStyle='#101114';x.beginPath();x.arc(0,0,39,0,7);x.fill();x.fillStyle='#e6e9ec';x.font='900 30px "Arial Black","Helvetica Neue",Arial,sans-serif';x.fillRect(-46,-17,92,34);x.fillStyle='#101114';x.fillRect(-43,-14,86,28);x.fillStyle='#e6e9ec';x.fillText('MINI',0,2);x.restore();
 x.fillStyle='#e9ecee';x.textAlign='center';x.textBaseline='middle';for(const[k,t]of[['clubman','CLUBMAN'],['aceman','ACEMAN'],['countryman','COUNTRYMAN']]){const r=RC[k];x.save();x.translate(r[0]+r[2]/2,r[1]+r[3]/2);x.font=`800 ${r[3]*.92}px "Arial Black","Helvetica Neue",Arial,sans-serif`;const w=[...t].reduce((a,q)=>a+x.measureText(q).width,0),g=(r[2]-8-w)/(t.length-1);let X=-r[2]/2+4;x.textAlign='left';if(g<0){x.scale((r[2]-8)/w,1);X=-w/2;}for(const q of t){x.fillText(q,X,2);X+=x.measureText(q).width+Math.max(g,0);}x.restore();}
 atl=new THREE.CanvasTexture(c);atl.premultiplyAlpha=true;atl.anisotropy=8;atl.generateMipmaps=true;atl.minFilter=THREE.LinearMipmapLinearFilter;return atl;}
const cache={};
export async function loadCar(base,name){if(cache[name])return cache[name];const[b,lb]=await Promise.all([gz(base+'cars/'+name+'.bin.gz'),/^raleigh/.test(name)?null:gz(base+'cars/'+name+'_l.bin.gz').catch(()=>null)]);const buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);const L=new DataView(buf).getUint32(0,true);const h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,L)));let o=4+L;
 const parts=[];for(const p of h.parts){const ib=new THREE.InterleavedBuffer(new Int16Array(buf.slice(o,o+p.v*12)),6);const raw=new Uint8Array(ib.array.buffer);const u=new THREE.InterleavedBuffer(raw,12),s=new THREE.InterleavedBuffer(new Int8Array(raw.buffer),12);
  const g=new THREE.BufferGeometry();g.setAttribute('pq',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('ma',new THREE.InterleavedBufferAttribute(u,2,6));g.setAttribute('nq',new THREE.InterleavedBufferAttribute(s,3,8));o+=p.v*12;
  const ix=new Uint32Array(buf.slice(o,o+p.i*4));o+=p.i*4;if(p.uv){g.setAttribute('uv2',new THREE.BufferAttribute(new Float32Array(buf.slice(o,o+p.v*8)),2));o+=p.v*8;}g.setIndex(new THREE.BufferAttribute(p.v<65536?new Uint16Array(ix):ix,1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,/^(CarB|Gla|Dec|Win)/.test(p.n)?.7:0,0),/^(CarB|Gla|Dec|Win)/.test(p.n)?2.7:.45);parts.push({...p,g_:g});}
 const mk=name==='mini'||!!h.mk,mc=[],mp=[];for(let i=0;i<40;i++){const m=h.mats[i];if(!m){mc.push(new THREE.Vector4());mp.push(new THREE.Vector4());continue;}if(mk&&M9[m.n]){const q=M9[m.n];mc.push(new THREE.Vector4(q[0],q[1],q[2],q[3]));mp.push(new THREE.Vector4(q[4],q[5],q[6],0));continue;}const ov=OV[m.n.replace(/\..*/,'')];if(ov){mc.push(new THREE.Vector4(ov[0],ov[1],ov[2],ov[3]));mp.push(new THREE.Vector4(ov[4],ov[5],ov[6],0));continue;}const k=(KIND.find(k=>k[0].test(m.n))||[0,[0,m.r,m.m,0]])[1].slice();if(/^rover/.test(name)&&/^(Paint_Roof|Stripe_White)/.test(m.n))k[0]=24;mc.push(new THREE.Vector4(m.c[0],m.c[1],m.c[2],k[0]));mp.push(new THREE.Vector4(k[1],k[2],k[3],0));}
 if(lb){const u=lb.buffer.slice(lb.byteOffset,lb.byteOffset+lb.length),n=new DataView(u).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(u,4,n)));let q=4+n;H.forEach((r,k)=>{const p=parts[k],w=p.v<65536;carLevels(p,r.map(c=>{const a=w?new Uint16Array(u,q,c):new Uint32Array(u,q,c);q+=w?(c*2+3)&~3:c*4;return a;}));});}
 return cache[name]={nm:name.replace(/_p$/,''),h,parts,mc,mp,mk,win:mk?null:winBox(name,h,parts,mc)};}
const PRIV=/alphard|harrier|hustler|jimny|fit|prius|axela/;
function winBox(name,h,parts,mc){const A=[];let H=0;const A0=[9,-9];for(const p of parts){if(p.n!=='CarBody'&&p.n!=='Win')continue;const q=p.g_.attributes.pq,m=p.g_.attributes.ma,n=p.g_.attributes.nq,s=p.s;for(let i=0;i<p.v;i++){const y=q.getY(i)*s;H=Math.max(H,y);const X=q.getX(i)*s;if(X<A0[0])A0[0]=X;if(X>A0[1])A0[1]=X;if(mc[m.getX(i)].w===2)A.push([q.getX(i)*s,y,q.getZ(i)*s,n.getX(i)/127,n.getZ(i)/127]);}}
 const g=h.ground,W=A.filter(a=>a[1]>g+(H-g)*.56);if(!W.length)return null;const F=W.filter(a=>a[3]>.25&&Math.abs(a[4])<.75&&a[0]>-.25),pc=(a,k,f)=>{const b=a.map(o=>o[k]).sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(b.length*f))];};
 const yt=pc(F,1,1),yb=pc(F,1,0),av=(a,k)=>a.reduce((s,o)=>s+o[k],0)/a.length;const xt=av(F.filter(a=>a[1]>yt-.05),0),xb=av(F.filter(a=>a[1]<yb+.06),0);const S=W.filter(a=>Math.abs(a[4])>.7);const y0=S.length?pc(S,1,.02):yb,z=pc(W,2,1),x0=pc(W,0,0);const len=xt-x0;
 const r1=xt-(len<1.2?.28:.36),rows=[r1,len>2.6?r1-1.05:len>1.15?Math.max(r1-.92,x0+.32):-9,len>2.6?r1-1.95:-9];return{x0,xb,xt,y0,yb,yt,z,b:r1-.18,rows,X0:Math.min(...A0),X1:Math.max(...A0),pv:PRIV.test(name)?1:0,H,g};}
const id0=d=>d.nm;const SEAT={alphard:[.42,.38,.32],beetle:[.30,.24,.17],n500:[.24,.05,.04],roadster:[.16,.09,.05],harrier:[.10,.055,.035]};let base=null;
import {carLevels,lodCar,lodSet} from './lod.js';
export const dropCar=n=>{const c=cache[n];if(!c)return;for(const p of c.parts)for(const g of p.lv||[p.g_])g.dispose();delete cache[n];};
export class CarModel{constructor(def,id,paint,gh){this.id=id;this.def=def;const g=this.grp=new THREE.Group();this.wheels={};
 if(!base)base=mat({name:'car',vs:VS,fs:FS,dfs:''});const lamp=this.lamp={value:new THREE.Vector4(0,0,0,0)},gy=this.gy={value:0};
 this.paint={value:new THREE.Color(...(paint||def.mc.find(c=>c.w===1)?.toArray().slice(0,3)||[.5,.02,.02]))};this.roof={value:new THREE.Color(...(paint&&paint.roof||[.74,.74,.71]))};this.uid={value:id};this.dirt={value:0};this.ind={value:0};this.ghost={value:0};this.envK={value:1};const w=def.win;this.seat={value:new THREE.Color(...(SEAT[id0(def)]||[.045,.044,.043]))};this.wu={uWa:{value:w?new THREE.Vector4(w.x0,w.xb,w.y0,w.yt):new THREE.Vector4},uWb:{value:w?new THREE.Vector4(w.z,w.b,w.pv,1):new THREE.Vector4},uRow:{value:w?new THREE.Vector4(...w.rows,0):new THREE.Vector4}};
 const mk=p=>{const u={...base.uniforms,...carUni,uS:{value:p.s},uMc:{value:def.mc},uMp:{value:def.mp},uPaint:this.paint,uRoof:this.roof,uPR:{value:new THREE.Vector2},uLamp:lamp,uId:this.uid,uEnvK:this.envK,uDirt:this.dirt,uGy:gy,uInd:this.ind,uGhost:this.ghost,uSeat:this.seat,...this.wu};
  if(p.n==='Glass'||p.uv){const dc=!!p.uv;if(dc){const r=RC[p.g==='piccR'?'picc':p.g];u.uRc={value:new THREE.Vector4(r[0]/1024,1-(r[1]+r[3])/640,r[2]/1024,r[3]/640)};u.uAtl={value:atlas()};if(!def.mk||def.nm!=='mini'&&p.g==='plate'){u.uRc={value:new THREE.Vector4(0,0,1,1)};u.uAtl={value:plateTex(def.nm)};}u.uMp={value:[new THREE.Vector4(.3,p.g==='logo'||p.g==='cooper'?.85:0,0,0),...def.mp.slice(1)]};}
   const src=mat({vs:VS,fs:dc?DFS:GFS,transparent:true,premul:true,uniforms:u,defines:dc?{DECAL:1}:{},side:THREE.DoubleSide,depthWrite:false,...(dc?{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}:{})});src.uniforms=u;const me=new THREE.Mesh(p.g_,src);me.userData.cast=false;me.renderOrder=dc?60:62;return me;}
  const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,defines:Q.mobile&&id===1&&!gh?base.defines:{...base.defines,GH:1},vertexShader:base.vertexShader,fragmentShader:base.fragmentShader,side:THREE.DoubleSide});
  const dm=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:u,defines:base.userData.depth.defines,vertexShader:base.userData.depth.vertexShader,fragmentShader:base.userData.depth.fragmentShader,side:THREE.DoubleSide,colorWrite:false});
  const me=new THREE.Mesh(p.g_,m);me.userData.depth=dm;me.userData.casc=[1,1,0];me.renderOrder=0;return me;};
 const lp=[];for(const p of def.parts){const me=mk(p);if(p.lv)lp.push([me,p]);if(p.n==='CarBody')g.add(this.body=me);else if(p.n==='Win')g.add(this.win=me);else if(p.n==='Glass'){g.add(this.glass=me);if(def.mk&&id===1){
  // headlamp cover also writes depth, so screen-space shading follows the glass and not the hollow behind it
  const z=mat({vs:VS,fs:CAR_FS+'void main(){oC=vec4(0.);if(uGhost>0.||vC.w<21.5||vC.w>22.5)discard;}',uniforms:me.material.uniforms,side:THREE.DoubleSide});z.uniforms=me.material.uniforms;z.colorWrite=false;z.transparent=true;const zm=new THREE.Mesh(p.g_,z);zm.userData.cast=false;zm.renderOrder=63;g.add(zm);lp.push([zm,p]);}}else if(p.uv)g.add(me);else if(p.n==='Steer'){const q=new THREE.Group();q.position.set(...p.t);q.rotation.z=.384;q.add(me);g.add(q);this.steer=me;}else if(p.n[0]==='_'){(this.bone??={})[p.n.slice(1)]=[me,p.n==='_crank'?null:mk(p)].filter(Boolean);for(const o of this.bone[p.n.slice(1)])g.add(o);if(p.n==='_crank')me.position.set(...p.t);}else if(p.n.startsWith('Brake')){me.position.set(...p.t);g.add(me);(this.brakes??={})[p.n.slice(-2)]=me;}else{const piv=new THREE.Group();piv.position.set(...p.t);piv.add(me);g.add(piv);this.wheels[p.n.slice(-2)]={piv,me,r:p.t[1]-def.h.ground,t:p.t};}}if(def.parts[0].lv)lodCar(this,lp);if(this.bone)this.pedal(0);}
 // the rider's legs: two bones that follow the pedals
 pedal(d){const b=this.bone,th=this.ca=(this.ca||0)-d;b.crank[0].rotation.z=th;const bx=-.08,by=.27,cr=.17,hx=-.305,hy=1.0,A=.47,L=.475;for(let k=0;k<2;k++){const s=k?-1:1,a=th+(k?Math.PI:0),fp=-.20+.20*Math.sin(a),c=Math.cos(fp),q=Math.sin(fp),px=bx+cr*Math.cos(a)-.10*c-.045*q,py=by+cr*Math.sin(a)-.10*q+.052*c;const dx=px-hx,dy=py-hy,D=Math.min(Math.hypot(dx,dy),A+L-.003),t=Math.atan2(dy,dx)+Math.acos(Math.max(-1,Math.min(1,(A*A+D*D-L*L)/(2*A*D))));const kx=hx+A*Math.cos(t),ky=hy+A*Math.sin(t);b.thigh[k].position.set(hx,hy,s*.088);b.thigh[k].rotation.set(0,-s*.045,t,'ZYX');b.shin[k].position.set(kx,ky,s*.112);b.shin[k].rotation.set(0,0,Math.atan2(py-ky,px-kx));b.foot[k].position.set(px,py,s*.122);b.foot[k].rotation.set(0,-s*.05,fp,'ZYX');}}
}
// live reflections: one cube face per frame around the player car
export class CarCube{bind(p){carUni.uCarEnv.value=this.t.texture;carUni.uCarC.value.copy(p);}constructor(R){this.R=R;this.less=1;const s=Q.cube;this.t=new THREE.WebGLCubeRenderTarget(s,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});this.cc=new THREE.CubeCamera(.6,6000,this.t);this.cc.children.forEach(c=>c.layers.set(LAY.CUBE));this.f=0;carUni.uCarEnv.value=this.t.texture;}
 update(scene,p,all){const c=this.cc,R=this.R;if(!all&&Q.mobile&&(this.sk=!this.sk))return;lodSet('cube',{position:p});carUni.uCarC.value.copy(p);c.position.copy(p);if(c.coordinateSystem!==R.coordinateSystem){c.coordinateSystem=R.coordinateSystem;c.updateCoordinateSystem();}c.updateMatrixWorld(true);
  const ssr=U.uSSR.value,cam=U.uCam.value.clone();U.uCam.value.copy(p);U.uSSR.value=0;const dk=this.sky&&this.sky.su.uDisc,dv=dk&&dk.value;if(dk)dk.value=0;const hid=this.less?far(scene,p,Q.cube):[];const n=all?6:1;for(let i=0;i<n;i++){const k=this.f++%6;this.t.texture.generateMipmaps=all?i===5:true;R.setRenderTarget(this.t,k);R.clear(true,true,false);R.render(scene,c.children[k]);}for(const o of hid)o.visible=true;
  if(dk)dk.value=dv;U.uCam.value.copy(cam);U.uSSR.value=ssr;}}

// live instruments of the MINI: round centre display + speedometer pod
export class Dials{constructor(m){const mk=(w)=>{const c=document.createElement('canvas');c.width=c.height=w;const t=new THREE.CanvasTexture(c);t.anisotropy=4;return[c.getContext('2d'),t,c];};this.a=mk(384);this.b=mk(384);this.k=0;
  const C=m.def.h.cab||[1,0,0,1];const q=(tx,r,x,y,z,tilt)=>{x=x*C[0]+C[1];y+=C[2];z*=C[3];const g=new THREE.CircleGeometry(r,48);const ma=mat({vs:'in vec3 position;in vec2 uv;out vec2 vUv;out vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}'.replace('in vec3 position;in vec2 uv;',''),fpre:'in vec2 vUv;in vec3 vW;uniform sampler2D uT;uniform float uEm;',fs:'void main(){vec3 t=pow(texture(uT,vUv).rgb,vec3(2.2));vec3 v=normalize(uCam-vW);oC=vec4(t*(uEm+dot(envD(vec3(0.,1.,0.)),vec3(.12))),1.-1./16.);}',uniforms:{uT:{value:tx},uEm:this.em},side:THREE.DoubleSide});const me=new THREE.Mesh(g,ma);me.userData.cast=false;const h=new THREE.Group();h.position.set(x,y,z);h.rotation.set(0,-Math.PI/2,0);me.rotation.x=-tilt;h.add(me);m.grp.add(h);};this.em={value:.9};
  q(this.a[1],.097,.5095,.876,0,.24);q(this.b[1],.056,.470,.955,.36,.30);}
 draw(o){if(this.k++%3)return;{const[x,t]=this.b,W=384,c=W/2;x.fillStyle='#07080a';x.fillRect(0,0,W,W);x.save();x.translate(c,c);const A=v=>(135+v/240*270)*Math.PI/180;x.lineCap='butt';for(let v=0;v<=240;v+=10){const a=A(v),b=v%20===0;x.strokeStyle='#f4f1e8';x.lineWidth=b?6:3;x.beginPath();x.moveTo(Math.cos(a)*178,Math.sin(a)*178);x.lineTo(Math.cos(a)*(b?152:162),Math.sin(a)*(b?152:162));x.stroke();if(v%40===0){x.fillStyle='#f4f1e8';x.font='600 34px "Helvetica Neue",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(v,Math.cos(a)*122,Math.sin(a)*122);}}
   x.fillStyle='#dfe6ea';x.font='700 58px "Helvetica Neue",Arial';x.textAlign='center';x.fillText(o.gear,0,86);x.font='600 28px "Helvetica Neue",Arial';x.fillText(Math.round(o.kmh)+' km/h',0,136);const a=A(Math.min(o.kmh,245));x.strokeStyle='#ff5a1e';x.lineWidth=8;x.beginPath();x.moveTo(-Math.cos(a)*26,-Math.sin(a)*26);x.lineTo(Math.cos(a)*150,Math.sin(a)*150);x.stroke();x.fillStyle='#1b1d20';x.beginPath();x.arc(0,0,20,0,7);x.fill();x.restore();t.needsUpdate=true;}
  {const[x,t]=this.a,W=384,c=W/2;x.fillStyle='#05070a';x.fillRect(0,0,W,W);x.save();x.translate(c,c);x.save();x.beginPath();x.rect(-168,-86,336,172);x.clip();x.fillStyle='#10202a';x.fillRect(-168,-86,336,172);x.rotate(-o.yaw-Math.PI/2);x.scale(.62,.62);x.translate(-o.x,-o.z);x.lineJoin='round';for(const[w,s]of[[30,'#28414e'],[17,'#e9eef0']]){x.lineWidth=w;x.strokeStyle=s;x.beginPath();const n=o.pts.length/2;for(let k=-60;k<=90;k++){const i=((o.i>>1)+k*2+n*2)%n;const X=o.pts[i*2],Z=o.pts[i*2+1];k===-60?x.moveTo(X,Z):x.lineTo(X,Z);}x.stroke();}x.restore();x.fillStyle='#e2402a';x.beginPath();x.moveTo(0,-18);x.lineTo(13,15);x.lineTo(0,8);x.lineTo(-13,15);x.fill();
   x.fillStyle='#cfd8dc';x.font='600 25px "Helvetica Neue",Arial';x.textAlign='center';x.fillText(o.lap,0,-108);x.fillText(o.time,0,128);const f=Math.min(1,o.rpm);for(let k=0;k<60;k++){const a=(140+k/59*260)*Math.PI/180;x.fillStyle=k/59<f?(k>50?'#ff4a2a':k>40?'#ffc23a':'#67c7ff'):'#1a2329';x.beginPath();x.arc(Math.cos(a)*180,Math.sin(a)*180,4.4,0,7);x.fill();}x.restore();t.needsUpdate=true;}}}
