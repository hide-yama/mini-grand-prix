// Chrome on a Mac does not hand Joy-Cons to games in the usual way, so read them directly (WebHID)
// and add them to navigator.getGamepads() as one ordinary controller. Needs one click the first time.
(()=>{const nav=navigator,hid=nav.hid;const J=window.JOYCON={can:!!hid&&!/iPhone|iPad|Android/.test(nav.userAgent),n:0,sides:()=>Object.keys(S).join(''),connect,onchange:null};if(!hid)return;
const S={},L=0x2006,R=0x2007,PRO=0x2009;const real=nav.getGamepads?nav.getGamepads.bind(nav):()=>[];
// report 0x21/0x30: bit → standard button
const MAP=[[2,[2,3,0,1,5,4,5,7]],[3,[8,9,11,10,16]],[4,[13,12,15,14,5,4,4,6]]];
const fresh=()=>({b:new Array(17).fill(0),x:0,y:0,rx:0,ry:0,c:null});
function stick(d,o,s,k){const x=d.getUint8(o)|(d.getUint8(o+1)&15)<<8,y=d.getUint8(o+1)>>4|d.getUint8(o+2)<<4;if(!x&&!y)return[0,0];const c=(s.c??={});if(!c[k])c[k]=Math.abs(x-2048)<450&&Math.abs(y-2048)<450?[x,y]:[2048,2048];const f=(v,m)=>Math.max(-1,Math.min(1,(v-m)/1250));return[f(x,c[k][0]),-f(y,c[k][1])];}
function report(e,s,side){const d=e.data,id=e.reportId;if((id===0x21||id===0x30)&&d.byteLength>=11){const b=new Array(17).fill(0);for(const[o,m]of MAP){const v=d.getUint8(o);m.forEach((n,i)=>{if(v>>i&1)b[n]=1;});}s.b=b;if(side!=='R')[s.x,s.y]=stick(d,5,s,'l');if(side!=='L')[s.rx,s.ry]=stick(d,8,s,'r');s.t=performance.now();}
 else if(id===0x3f&&d.byteLength>=3){const v=d.getUint8(0),w=d.getUint8(1),b=new Array(17).fill(0);const m=side==='R'?[1,3,0,2]:[14,13,12,15];m.forEach((n,i)=>{if(v>>i&1)b[n]=1;});if(v&16)b[4]=1;if(v&32)b[5]=1;if(w&1)b[8]=1;if(w&2)b[9]=1;if(w&64)b[side==='R'?5:4]=1;if(w&128)b[side==='R'?7:6]=1;s.b=b;const h=d.getUint8(2);if(h<8){const a=h*Math.PI/4+(side==='R'?-Math.PI/2:Math.PI/2);const X=Math.sin(a),Y=-Math.cos(a);if(side==='R'){s.rx=X;s.ry=Y;}else{s.x=X;s.y=Y;}}else s.x=s.y=s.rx=s.ry=0;s.t=performance.now();}}
async function use(d){const side=d.productId===L?'L':d.productId===R?'R':d.productId===PRO?'P':null;if(!side)return;if(!d.opened)await d.open();const s=S[side]=fresh();s.d=d;d.oninputreport=e=>report(e,s,side);let n=0;
 const full=()=>d.sendReport(1,new Uint8Array([n++&15,0,1,64,64,0,1,64,64,3,0x30])).catch(()=>{});await full();setTimeout(()=>{if(S[side]===s)full();},600);J.n=Object.keys(S).length;J.onchange&&J.onchange();}
async function connect(){J.last=null;const l=await hid.requestDevice({filters:[L,R,PRO].map(productId=>({vendorId:0x057e,productId}))});for(const d of l){await use(d);J.last=d.productId===L?'L':d.productId===R?'R':'P';}return J.sides();}
const again=()=>hid.getDevices().then(l=>l.forEach(d=>use(d).catch(()=>{}))).catch(()=>{});
hid.addEventListener('disconnect',e=>{for(const k in S)if(S[k].d===e.device)delete S[k];J.n=Object.keys(S).length;J.onchange&&J.onchange();});hid.addEventListener('connect',again);again();
// One Joy-Con alone is held sideways (as on an iPhone), a pair upright. A single right one follows the button setup:
// if its "right" button is A it is being held upright. The stick / direction buttons turn together with the buttons.
const face=()=>{try{const f=JSON.parse(localStorage.mgp_face||'null');if(f&&[f.R,f.D,f.L,f.U].every(Number.isInteger))return f;}catch(e){}return null;};
// Without the direct connection Chrome numbers a lone sideways Joy-Con differently: R / L arrives as "-" (8) and the stick press as 10.
// Turn them back into the shoulder button and, for the right one, 11, so that both ways of connecting behave the same.
const same=p=>{const m=p&&/joy-?con \((l|r)\)|product: (2006|2007)/i.exec(p.id);if(!m)return p;const right=/r|2007/i.test(m[1]||m[2]),q=[...p.buttons],off={pressed:false,touched:false,value:0},put=(a,b)=>{if(q[a]?.pressed)q[b]=q[a];q[a]=off;};put(8,right?5:4);if(right)put(10,11);return{id:p.id,index:p.index,connected:p.connected,mapping:p.mapping,timestamp:p.timestamp,axes:p.axes,buttons:q,vibrationActuator:p.vibrationActuator};};
nav.getGamepads=()=>{let l=[];try{l=[...real()].map(same);}catch(e){}const k=Object.keys(S);const both=p=>p&&/joy-?con.*l\s*[+/&]\s*r/i.test(p.id);if(!k.length||!J.split&&l.some(both))return l;if(J.split&&(S.L||S.R))l=l.filter(p=>!both(p));
 // the same Joy-Con may also arrive the usual way: count it once
 l=l.filter(p=>!(p&&(S.P&&/2009|pro controller/i.test(p.id)||S.L&&/2006|joy-?con \(l\)/i.test(p.id)||S.R&&/2007|joy-?con \(r\)/i.test(p.id))));
 // Two players on one screen: each of them holds one Joy-Con sideways (SL / SR on top). The buttons always arrive in the same order,
 // whatever was set up for playing alone; the name ends in "・" so that the game can tell. A Pro Controller is one player.
 if(J.split){for(const n of['L','R','P']){const s=S[n];if(!s)continue;const q=s.b;let b=[...q],a=[s.x,s.y,s.rx,s.ry];
  if(n!=='P'){const o=n==='L'?[q[14],q[13],q[12],q[15]]:[q[1],q[3],q[0],q[2]];b=new Array(17).fill(0);o.forEach((v,i)=>b[i]=v);b[4]=q[4]||q[6]?1:0;b[5]=q[5]||q[7]?1:0;b[9]=q[8]||q[9]?1:0;a=[...(n==='L'?[s.y,-s.x]:[-s.ry,s.rx]),0,0];}
  l.push({id:'Joy-Con '+n+'・',index:90+'LRP'.indexOf(n),connected:true,mapping:'standard',timestamp:s.t||0,axes:a,buttons:b.map(v=>({pressed:!!v,touched:!!v,value:v})),vibrationActuator:null});}return l;}
 const F=face(),G=F||{R:1,D:0,L:2,U:3},b=new Array(17).fill(0);for(const s of Object.values(S))s.b.forEach((v,i)=>{if(v)b[i]=1;});
 const a=S.L||S.P,r=S.R||S.P;let ax=a?[a.x,a.y]:[r.rx,r.ry];
 if(S.L&&S.R){const o=[b[1],b[0],b[2],b[3]];b[0]=b[1]=b[2]=b[3]=0;[G.R,G.D,G.L,G.U].forEach((n,i)=>{if(o[i])b[n]=1;});}
 else if(S.L&&!S.P){const o=[b[13],b[14],b[12],b[15]];b[12]=b[13]=b[14]=b[15]=0;[G.R,G.D,G.L,G.U].forEach((n,i)=>{if(o[i])b[n]=1;});ax=[ax[1],-ax[0]];if(b[8]){b[8]=0;b[9]=1;}}
 else if(S.R&&!S.P&&!(F&&F.R===1))ax=[-ax[1],ax[0]];
 l.push({id:'Joy-Con '+k.join('+'),index:l.length,connected:true,mapping:'standard',timestamp:Math.max(...Object.values(S).map(s=>s.t||0)),axes:[...ax,r?r.rx:0,r?r.ry:0],buttons:b.map(v=>({pressed:!!v,touched:!!v,value:v})),vibrationActuator:null});return l;};
})();
