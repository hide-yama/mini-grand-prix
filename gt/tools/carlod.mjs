// Lighter triangle lists for phones: assets/cars/<id>_l.bin.gz holds 3 extra index lists per part, on the same vertices.
// usage: node tools/carlod.mjs [id ...]   (needs meshoptimizer: MESHOPT=/path/to/node_modules/meshoptimizer)
import fs from 'fs';import zlib from 'zlib';import path from 'path';import {fileURLToPath,pathToFileURL} from 'url';
const {MeshoptSimplifier:S}=await import(pathToFileURL((process.env.MESHOPT||'/tmp/mo/node_modules/meshoptimizer')+'/index.js'));await S.ready;
const D=path.join(path.dirname(fileURLToPath(import.meta.url)),'../public/assets/cars/');const want=process.argv.slice(2);
// [share of triangles, largest error in metres]
const LV=n=>/_p$|^mini$|^m(3dr|clb|ace|cty)$/.test(n)?[[/^m(ini$|3dr|clb|ace|cty)/.test(n)?.27:.36,.0022],[.10,.012],[.022,.05]]:[[.42,.004],[.13,.016],[.03,.06]];
for(const f of fs.readdirSync(D).filter(f=>/\.bin\.gz$/.test(f)&&!/_l\.bin/.test(f)&&(!want.length||want.includes(f.replace('.bin.gz',''))))){const id=f.replace('.bin.gz','');const b=zlib.gunzipSync(fs.readFileSync(D+f)),L=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+L));if(!h.parts){console.log('skip',id);continue;}let o=4+L;const out=[],hd=[];const tot=[0,0,0,0];
 for(const p of h.parts){const P=new Float32Array(p.v*3),N=new Float32Array(p.v*3);for(let i=0;i<p.v;i++){const q=o+i*12;for(let k=0;k<3;k++){P[i*3+k]=b.readInt16LE(q+k*2)*p.s;N[i*3+k]=b.readInt8(q+8+k)/127;}}o+=p.v*12;const ix=new Uint32Array(p.i);for(let i=0;i<p.i;i++)ix[i]=b.readUInt32LE(o+i*4);o+=p.i*4;if(p.uv)o+=p.v*8;const r=[];tot[0]+=p.i/3;
  LV(id).forEach(([s,e],k)=>{let R=ix;if(p.i>600&&!p.uv){const t=Math.max(60,Math.floor(p.i*s/3))*3;R=S.simplifyWithAttributes(ix,P,3,N,3,[.012,.012,.012].map(v=>v*(k?1:2)),null,t,e,['ErrorAbsolute',...(k?['Prune']:[])])[0];
    if(k===2&&R.length>t*1.6&&S.simplifySloppy)R=S.simplifySloppy(ix,P,3,null,t,e*2)[0].length>30?S.simplifySloppy(ix,P,3,null,t,1)[0]:R;}
   tot[k+1]+=R.length/3;r.push(R.length);out.push(Buffer.from(p.v<65536?new Uint16Array(R).buffer:new Uint32Array(R).buffer));if(p.v<65536&&R.length%2)out.push(Buffer.alloc(2));});hd.push(r);}
 const j=Buffer.from(JSON.stringify(hd).padEnd(Math.ceil(JSON.stringify(hd).length/4)*4)),n=Buffer.alloc(4);n.writeUInt32LE(j.length);const z=zlib.gzipSync(Buffer.concat([n,j,...out]),{level:9});fs.writeFileSync(D+id+'_l.bin.gz',z);console.log(id,tot.map(v=>v|0).join(' '),(z.length/1024|0)+'KB');}
