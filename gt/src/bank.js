// purse, cars bought and parts fitted. The money exists only inside the game: round steps, never the price of the real car
import {LS} from './core.js';import {GAR} from './garage.js';
export const UNIT='ピカ',pk=n=>Math.round(n).toLocaleString('ja-JP')+'<small class="pk">'+UNIT+'</small>',pt=n=>Math.round(n).toLocaleString('ja-JP')+' '+UNIT;
export const PRICE={mini:3000,hustler:1000,n500:1500,jimny:1500,fit:1500,beetle:2000,roadster:2000,axela:2000,prius:3000,ae86:3000,harrier:3000,alphard:5000,gtr:8000,rover:2000,m3dr:3000,mclb:3000,mcty:5000,mace:5000,every:500,carry:500,passo:1000,nbox:1500,beat:1500,fiat500:2000,crown:4000,vell:6000};
export const PARTS=[['エンジン','いちばん高いスピードが上がる'],['ターボ','出だしと、カーブを出たあとの加速が速くなる'],['タイヤ','よく曲がる。ドリフトもねばる'],['サスペンション','道の外に出ても遅くなりにくい。雨の日もよく曲がる'],['軽量化','車が軽くなって、ぜんぶ少しずつよくなる']];
export const TP=[50,100,200,300,500];
const J=(k,d)=>{try{return JSON.parse(LS[k]||'null')??d;}catch(e){return d;}};const put=(k,v)=>{try{LS[k]=JSON.stringify(v);}catch(e){}};
// everybody starts with one car of their own choice. Who played before this was possible keeps the MINI and picks one more
let own=J('gt_own',null),tn=J('gt_tn',{}),st=J('gt_st',0);
if(!own){own=Object.keys(tn).length||Object.keys(J('mgp_tour_rec',{})).length?['mini']:[];put('gt_own',own);}
// the bicycle is never kept: reloading the page takes it away. Only when the game itself loads the page again
// (another course, time of day or picture quality) a note goes along, and it is torn up on arrival
const note=k=>{try{const v=sessionStorage.gt_bike;if(k)sessionStorage.gt_bike='1';else delete sessionStorage.gt_bike;return v==='1';}catch(e){return false;}};
export const secret={bike:note(0)};export const carry=()=>{if(secret.bike)note(1);};
export const money=()=>Math.max(0,+J('gt_pk',0)||0);export const add=n=>{const v=Math.max(0,money()+Math.round(n));put('gt_pk',v);return v;};
// first visit: a little to start with, plus the prizes for the courses that were already won
export function gift(rec){if(LS.gt_pk!=null)return 0;const g=1000+Object.values(rec||{}).reduce((s,r)=>s+(r.r===1?300:r.r&&r.r<4?150:0),0);put('gt_pk',g);return g;}
export const first=()=>!st&&GAR.some(g=>g.id!=='raleigh'&&!own.includes(g.id));export const fresh=()=>!own.length;
export function start(id){if(!first()||PRICE[id]==null||own.includes(id))return false;own=[...own,id];put('gt_own',own);st=1;put('gt_st',1);return true;}
// any car that is surely there, when the one in use is not yours
export const main=()=>own[0]||'mini';
export const owns=id=>id==='raleigh'?secret.bike:own.includes(id);export const count=()=>GAR.filter(g=>g.id!=='raleigh'&&owns(g.id)).length;
export function buy(id){const p=PRICE[id];if(p==null||owns(id)||money()<p)return false;add(-p);own=[...own,id];put('gt_own',own);return true;}
export const lv=id=>{const a=tn[id];return Array.isArray(a)&&a.length===5?a:[0,0,0,0,0];};
export function fit(id,k){const a=lv(id).slice();if(a[k]>=5||money()<TP[a[k]])return false;add(-TP[a[k]]);a[k]++;tn={...tn,[id]:a};put('gt_tn',tn);return true;}
// what the parts do: top speed, push at low speed, grip, rough ground, weight
export const fx=a=>({top:(1+.022*a[0])*(1+.004*a[4]),push:1+.05*a[1]+.008*a[4],grip:1+.012*a[2]+.004*a[4]+.004*a[3],rough:a[3]/5,mass:1-.022*a[4],sum:a.reduce((x,y)=>x+y,0)});
const SHARE=[1,.7,.5,.35,.3,.25,.2,.2,.15,.15,.15,.15];
export function prize(p,S,first){const base=[150,300,500][S.lv]??300,l=[0,1,1.6,2.2][S.laps]??1,a=Math.round(base*l*(SHARE[p-1]??.15)/10)*10,b=first?200:0;return{a,b,sum:a+b};}
