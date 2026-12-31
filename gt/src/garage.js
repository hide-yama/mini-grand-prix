// the cars you can drive: names, colours, character. Everything is open from the start
import {CARS} from './phys.js';
// sp/ha: top speed and cornering relative to the MINI; mass, drive and height come from the real car in CARS
export const GAR=[
 {id:'mini',n:'MINI クーパー ピカデリー',s:'MINI',t:'白い屋根と細いストライプの愛車。速さも曲がりやすさもちょうどいい',sp:1,ha:1,c:[['チリ・レッド',0]]},
 {id:'alphard',n:'トヨタ アルファード',s:'アルファード',t:'大きくてどっしり。曲がるのはゆっくりだけど、ぶつかっても負けない',sp:.99,ha:.955,c:[['ホワイトパール',0xefeee9],['ブラック',0x121316],['レオブロンド',0xa8977c]]},
 {id:'fit',n:'ホンダ フィット',s:'フィット',t:'小さくて素直。はじめてでも運転しやすい',sp:.99,ha:1.01,c:[['ブルー',0x1c4fa0],['ホワイト',0xeeeeea],['シルバー',0xb4b7bb],['レッド',0xb3141b]]},
 {id:'axela',n:'マツダ アクセラスポーツ',s:'アクセラ',t:'思ったとおりに曲がる「人馬一体」の走り',sp:1,ha:1.03,c:[['ソウルレッド',0x9b0f14],['ホワイトパール',0xecebe5],['ジェットブラック',0x111214],['マシーングレー',0x5b5e62],['ディープブルー',0x1d2b48]]},
 {id:'prius',n:'トヨタ プリウス',s:'プリウス',t:'モーターの力で、出だしがすっと速い',sp:1,ha:1,c:[['アッシュ',0x8d9095],['マスタード',0xc8a032],['ホワイトパール',0xeeeeea],['レッド',0xa3101c],['ブラック',0x141518],['ダークブルー',0x1f2b44]]},
 {id:'roadster',n:'ユーノス ロードスター',s:'ロードスター',t:'屋根なしで風を感じる。軽くて、いちばんよく曲がる',sp:.985,ha:1.065,c:[['ネオグリーン',0x173d2b],['クラシックレッド',0xb5121b],['シルバー',0xb3b6ba],['ホワイト',0xeeeee8],['マリナーブルー',0x1d4a8c]]},
 {id:'ae86',n:'トヨタ スプリンタートレノ',s:'ハチロク',t:'後ろのタイヤで走る名車。ドリフトが気持ちいい',sp:1,ha:1.05,c:[['ホワイト',0xf2f2ee],['レッド',0xb3141b],['シルバー',0xb9bcc0]]},
 {id:'gtr',n:'日産 スカイラインGT-R',s:'GT-R',t:'いちばん速い。4つのタイヤ全部で地面をける',sp:1.04,ha:1.01,c:[['ガングレー',0x4b4e54],['クリスタルホワイト',0xeeeeea],['スパークシルバー',0xb7babd],['ブラックパール',0x16171b]]},
 {id:'harrier',n:'トヨタ ハリアー',s:'ハリアー',t:'背の高い上品なSUV。まっすぐが得意',sp:1.01,ha:.97,c:[['ブラック',0x131418],['ホワイトパール',0xeeeeea],['グレー',0x6a6d72],['レッド',0x8c1018]]},
 {id:'jimny',n:'スズキ ジムニー',s:'ジムニー',t:'カーブは苦手。でも雪の道と、道の外では頼もしい',sp:.965,ha:.98,c:[['キネティックイエロー',0xd9d21c],['ジャングルグリーン',0x3b4a33],['アイボリー',0xd8ccae],['グレー',0x6f7276],['ブラックパール',0x1a1c22],['ホワイト',0xf0f0ec]]},
 {id:'hustler',n:'スズキ ハスラー',s:'ハスラー',t:'小さな体で元気いっぱい。軽くて動きがかわいい',sp:.97,ha:1,c:[['オレンジ',0xf08a1e],['オフブルー',0x8fc4d8],['ホワイト',0xf2f1ec]]},
 {id:'beetle',n:'フォルクスワーゲン ビートル',s:'ビートル',t:'ゆっくりでも、いるだけで絵になるカブトムシ',sp:.96,ha:1,c:[['ライトブルー',0x8fb3cf],['アイボリー',0xe8dfc4],['レッド',0xa8221e],['ブラック',0x141416],['ミント',0x9cc7a6],['イエロー',0xe0b53a]]},
 {id:'n500',n:'フィアット 500（初代）',s:'チンクエチェント',t:'とびきり小さくて軽い。せまい所もくるっと曲がる',sp:.95,ha:1.045,c:[['パステルイエロー',0xecd98c],['ロッソ',0xb3201f],['アズーロ',0x8fb4cf],['ビアンコ',0xece8dc],['ヴェルデ',0xa9cdb0]]},
 {id:'raleigh',n:'ラレー ロードバイク',s:'ラレー',t:'エンジンなし。自分の脚で車を追いぬく、英国の自転車',sp:.99,ha:1.07,c:[['クラブグリーン',0x1d4a36],['ブラック',0x16171a],['シルバー',0xb9bcc0],['ブリティッシュレッド',0x8e1c1f]]}];
export const bikeId='raleigh';export const gar=id=>GAR.find(g=>g.id===id)||GAR[0];
const lin=v=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4;};
export const paintOf=(id,i)=>{const h=(gar(id).c[i]||gar(id).c[0])[1];if(!h)return null;const k=.88;return[lin(h>>16)*k,lin(h>>8&255)*k,lin(h&255)*k];};
// engine output that gives the car its place next to the MINI: heavy cars pull away more slowly, everybody can win
export function perf(id){const g=gar(id),c=CARS[id];if(id==='mini')return{ps:c.ps,pw:1,cda:c.cda,ha:1};const m=id==='raleigh'?.066:(c.m/1240)**.85*(id==='prius'?1.06:id==='gtr'?1.05:1),ps=136*g.sp**3*m;return{ps,pw:ps/c.ps,cda:.68*m,ha:g.ha};}
const n5=(v,a,b)=>Math.max(.12,Math.min(1,(v-a)/(b-a)));
export function stats(id){const g=gar(id),c=CARS[id],p=perf(id);return[['スピード',n5(g.sp,.93,1.045)],['加速',n5(p.ps/c.m,.086,.128)],['曲がる',n5(g.ha,.93,1.07)],['重さ',n5(Math.log(c.m),Math.log(430),Math.log(2100))]];}
