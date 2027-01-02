// Where am I: the name of the course and of the part of it the car is in, small at the edge of the screen.
// AREAS[course]=[[from,name,wh]]  from: 'key' or 'key+n' = a mark of the course module's I, a number = sample of the old road (RD.J), [x,z] = the sample nearest to that place
// wh=1 only where the real place is inscribed as World Heritage (whc.unesco.org, checked 2027-01-02). No person's name for 'sueno'.
import {RD} from './road.js';
export const AREAS={
coast:[[0,'海岸通り'],[720,'峠ののぼり坂'],[1100,'峠道'],[2387,'赤い橋'],[2504,'橋から峠のトンネルへ'],[2651,'峠のトンネル'],[2771,'海へくだる道'],[3480,'みさきの海岸']],
forest:[[0,'湖のほとり'],[[102,349],'屋根つき橋'],[[175,350],'森の道'],[[342,-480],'大きな木のトンネル'],[[110,-520],'ツリーハウスの村'],[[-172,-226],'気球の草原'],[1790,'滝のジャンプ'],[[-650,48],'ホタルの谷'],[[-560,490],'湖のキャンプ場']],
town:[[0,'MINI銀座商店街'],[268,'駅前'],[560,'丘の住宅街'],[1186,'国道'],[1652,'運河のはね橋'],[1870,'運河ぞいの道'],[2176,'MINI銀座商店街']],
momiji:[[0,'湖ぞいの道の駅'],[[410,296],'ヘアピンののぼり坂'],[[214,-326],'山頂の茶屋'],[[130,-326],'もみじのトンネル'],[[-180,-336],'くだりのS字'],[2190,'沢ごえジャンプ'],[2344,'赤い橋'],[2416,'里の道'],[[-806,278],'千本鳥居'],[[-826,470],'湖ぞいの道の駅']],
park:[[0,'メインストリート'],[[0,112],'お城'],[[60,-116],'ティーカップの広場'],[460,'おかしの森'],[714,'チョコレートの川'],[780,'おかしの森'],[[575,-400],'空の星の道'],[[262,300],'大観覧車'],[[226,518],'パレード通り']],
air:[[0,'滑走路'],[[425,-290],'駐機場'],[[8,-110],'格納庫'],[[-252,2],'貨物地区'],[[48,162],'管制塔'],[[168,236],'出発ロビー'],[1665,'海ぞいのジャンプ'],[[-600,20],'飛行機の見える広場'],[[-876,-392],'着陸する飛行機の下']],
factory:[[0,'溶接工場'],[215,'工場の通り'],[[196,-8],'塗装工場'],[[360,178],'部品倉庫'],[900,'らせんののぼり道'],[1215,'屋上テストコース'],[1500,'コンビナートへ'],[1700,'海ぞいのコンビナート'],[2238,'圧延工場'],[2370,'工場の正門']],
onsen:[[0,'旅館街'],[333,'ループ橋と大間欠泉'],[651,'山のトンネル'],[727,'地獄谷'],[1096,'間欠泉のジャンプ'],[1130,'大ゆずの坂'],[1574,'かじか吊り橋'],[1714,'さるの湯'],[2118,'旅館街']],
dam:[[0,'アーチダムの上'],[222,'らせん高架'],[637,'放水のアーチ'],[765,'川ぞいの発電所'],[1086,'山のトンネル'],[1151,'風車の丘'],[1590,'天文台'],[1790,'湖の橋'],[2192,'水門ジャンプ'],[2260,'ダム湖の岸']],
yuki:[[0,'スキー場の村'],[280,'こおった湖'],[665,'雪の峠道'],[[545,-316],'雪の回廊'],[[172,-350],'峠の頂上'],[1726,'氷の洞くつ'],[1796,'なだれの谷'],[2340,'谷ごえジャンプ'],[[-800,-40],'大雪玉の坂'],[[-845,470],'スキー場の村']],
night:[[0,'都心環状線'],[[700,-75],'橋へののぼり'],[[812,150],'ベイブリッジ'],[[792,672],'夜の港'],[1874,'ベイトンネル'],[2034,'料金所'],[2130,'光のジャンプ'],[2230,'ビルの谷間']],
somen:[[0,'竹の樋'],['g1','竹から竹へのジャンプ'],['g1+40','竹の樋'],['g2','つゆの器へジャンプ'],['land2','つゆの器の中']],
sushi:[[0,'寿司屋のカウンター'],['w0','まきす'],['b0','回るレーン'],['g1','のりの道'],['g2','寿司桶へジャンプ'],['land','寿司桶の中']],
washer:[[0,'洗濯機の上'],['g1','洗濯槽へジャンプ'],['l1','洗濯槽の中'],['tw','うずしお'],['out','排水ホース'],['g2','庭へジャンプ'],['l2','庭のシーツの上']],
microwave:[[0,'キッチンの台'],['r0','まな板'],['p0','電子レンジの回転皿'],['g1','ピザへジャンプ'],['l1','ピザの上'],['c0','チーズの橋'],['g2','フライパンへジャンプ'],['l2','ポップコーンのフライパン'],['g3','食卓へジャンプ'],['l3','夜ごはんの食卓']],
domino:[[0,'本棚の上'],['p0','本棚の坂'],['g1','机へジャンプ'],['l1','勉強机の上'],['r0','定規の橋'],['r1','ドミノの道'],['g2','床へジャンプ'],['l2','子ども部屋の床']],
pinball:[[0,'プランジャーレーン'],['a1','バンパー地帯'],['b1','ボールの通り道'],['t1','ターゲット'],['g1','青いワイヤーへジャンプ'],['l1','青いワイヤーレーン'],['g2','ワイヤーからジャンプ'],['l2','盤の上'],['g3','虹へジャンプ'],['l3','虹の道'],['fin','ジャックポット']],
museo:[[0,'美術館の廊下'],['r0','丸天井の広間'],['g1','「ヴィーナスの誕生」の中'],['l2','彫刻の廊下'],['g3','「最後の晩餐」の中'],['l4','絵の廊下'],['g5','「アテナイの学堂」の中'],['l6','大広間']],
wales:[[0,'ブレナヴォンの炭鉱の谷',1],['v0','石づくりの鉄道橋'],['v1','羊の丘'],['cg','カーナーヴォン城',1],['wo','雲の上を飛ぶ'],['wa','雲の港'],['g2','帆の島'],['r0','つり橋'],['r1','灯台の島']],
roma:[[0,'コロッセオ',1],['g1','ローマ水道橋'],['m0','チルコ・マッシモ',1],['m1','フォロ・ロマーノ',1],['ss0','スペイン階段',1],['ss1','トレヴィの泉への道',1],['p0','パンテオン',1],['g2','ローマの屋根の上',1],['b0','サンタンジェロ橋と城',1],['k1','パッセットの城壁',1],['q0','バチカン　サン・ピエトロ広場',1]],
italy:[[0,'トスカーナの丘'],['u0','ピサの大聖堂広場',1],['t0','ピサの斜塔',1],['wo','イタリアの空'],['wa','ベネツィアの大運河',1]],
venezia:[[0,'スキアヴォーニ河岸',1],['pz','サン・マルコ広場',1],['ck','メルチェリエ通り',1],['ri0','リアルト橋',1],['ri1','リアルト市場',1],['g1','大運河へジャンプ',1],['wa','大運河',1],['fo','カ・フォスカリのあたり',1],['ac','アカデミア橋のあたり',1],['sa','サルーテ聖堂',1],['sg','サン・ジョルジョ・マッジョーレ島',1]],
firenze:[[0,'ミケランジェロ広場',1],['lg','アルノ川ぞい',1],['pv0','ヴェッキオ橋',1],['uf0','ウフィツィ美術館',1],['uf1','シニョリーア広場',1],['ca','カルツァイウォーリ通り',1],['du','花の聖母大聖堂',1],['wo','フィレンツェの空',1],['wa','サンタ・クローチェ聖堂',1],['sc','アルノ川へ',1]],
napoli:[[0,'サンテルモ城'],['vy','サン・マルティーノのぶどう畑'],['cv','スペイン地区',1],['tl','トレド通り',1],['ge','スパッカナポリ',1],['dm','ナポリ大聖堂',1],['mr','ナポリの港'],['cn','ヌオーヴォ城',1],['ga','ウンベルト1世のガッレリア',1],['gb','プレビシート広場と王宮',1],['sl','サンタ・ルチアの海岸通り'],['cw','卵城（カステル・デローヴォ）',1]],
sicilia:[[0,'パレルモの街',1],['mo','モンレアーレ大聖堂',1],['mo2','セジェスタの神殿'],['sa','トラーパニの塩田'],['sb','セリヌンテの神殿'],['tu','スカラ・デイ・トゥルキ'],['vt','アグリジェント　神殿の谷',1],['vc','カサーレ荘のモザイク',1],['vc2','ラグーザ',1],['no','ノート',1],['sy','シラクーザ',1],['ca','カターニア',1],['et','エトナ山',1],['cr','エトナからくだる道'],['ta','タオルミーナの劇場']],
machu:[[0,'ふもとのマチュピチュ村'],['zz','つづら折りの山道'],['en','段々畑と市街地',1],['sun','太陽の神殿',1],['sac','聖なる広場',1],['inti','インティワタナの丘',1],['pl','大広場',1],['hu','ワイナピチュ',1],['wo','コンドルの空'],['wa','がけの道'],['g1+-45','インカ橋',1],['l1','見張り小屋と都の門',1]],
rhaetia:[[0,'ラントヴァッサー橋',1],['t1','フィリズール',1],['gr','グライフェンシュタイン城跡'],['bs','プレダとベルギュンの間',1],['pr','ラーゴ・ビアンコ（ベルニナ峠）',1],['b0','氷河のボブスレー'],['b1','ブルージオのループ橋',1],['fin','ティラーノ',1]],
cappa:[[0,'ギョレメの谷',1],['mu','ギョレメ野外博物館',1],['me','ローズバレー'],['g1','パシャバー　きのこ岩'],['cv','ラブバレー'],['w0','白い谷'],['w1','鳩の谷'],['u0','デリンクユ地下都市',1],['u1','ウフララ渓谷'],['uc','ウチヒサル城'],['wo','気球の空'],['wa','ギョレメの村',1]],
wall:[[0,'老龍頭　海から始まる長城',1],['sg','山海関',1],['sg+60','角山の長城'],['br','九門口　水の上の長城'],['bd','八達嶺',1],['g1','慕田峪へジャンプ'],['w0','慕田峪'],['w1','箭扣'],['st','箭扣　天のはしご'],['g2','雲の龍'],['l3','ゴビの砂漠'],['f0','嘉峪関',1]],
sueno:[[0,'赤い劇場の広場'],['c0','中庭と舞台'],['r0','ガラスのドーム'],['r1','絵の廊下'],['g1','夢の砂漠'],['l2','だまし絵の間'],['h1','卵のならぶ屋上'],['l3','足の長い動物の庭']],
barcelona:[[0,'グエル公園',1],['pb+24','グエル公園　さかさ吊りの実験',1],['pb+105','グエル公園　石のアーチ',1],['v1','グエル公園',1],['dn','グラシアの坂道'],['bt','サグラダ・ファミリアへの通り'],['na+-70','サグラダ・ファミリア',1],['ra','カサ・ミラへののぼり坂'],['pe+-25','カサ・ミラの屋上',1],['l1','グラシア通りとカサ・バトリョ',1],['ca','カタルーニャ広場'],['rb','ランブラス通り'],['co','港の波の橋'],['mj','モンジュイックの丘'],['ol','モンジュイックの競技場'],['pn','カタルーニャ美術館'],['l2','マジカ噴水とスペイン広場']],
sagrada:[[0,'ガウディ通り'],['fr','生誕のファサード',1],['sq+40','サグラダ・ファミリア広場'],['up','栄光の大階段'],['gl','石の森　身廊'],['cr','交差部と祭壇'],['ap','後陣'],['g0','ステンドグラスの回廊'],['h0','イエスの塔のらせん'],['l1','塔をめぐる空の道'],['wo','鳩と飛ぶバルセロナの空'],['wa','聖家族広場へ']],
valencia:[[0,'市庁舎前　火祭りの広場'],['la','ラ・ロンハ（絹の商品取引所）',1],['lb','旧市街'],['sa','ミカレテの塔'],['l1','旧市街の屋根の上'],['se','セラーノスの門'],['bd','トゥリア庭園'],['ga','ガリバー公園'],['l2','芸術科学都市'],['oa','海の水族館'],['ob','港への道'],['hb','バレンシアの港'],['l3','マルバロサの海岸'],['al','アルブフェラの水田'],['pa','大きなパエリア']],
mallorca:[[0,'ベルベル城'],['l1','パルマの港と大聖堂'],['se','風車の道'],['ci','竜の洞窟（ドラック）'],['co','アーモンドの花の道'],['te','トラムンタナ山脈の段々畑',1],['va+-40','石の村バルデモッサ',1],['va+70','トラムンタナ山脈の段々畑',1],['so','ソイェルの町と路面電車',1],['sp','トラムンタナ山脈ののぼり',1],['k0','結び目のカーブ',1],['k1','サ・カロブラへの坂',1],['go','パレイス渓谷'],['se2','フォルメントール岬'],['l2','岬の灯台']],
manabi:[[0,'月夜の湖'],['tw','学び舎の町'],['cl','回廊'],['st0','大階段'],['v0','月の高架橋'],['lb','図書館'],['l1','本棚ごえ'],['ck','時計塔'],['wo','月夜の空'],['wa','ガラスの温室']]
};
let key='',L=[];const wide=matchMedia('(pointer:fine)');
const near=(p,a)=>{let b=a,m=1e18;for(let i=a;i<RD.M;i++){const d=(RD.x[i]-p[0])**2+(RD.z[i]-p[1])**2;if(d<m){m=d;b=i;}}return b;};
// [[sample,name,wh]], in the order of the road
export function areas(id,I){const r=[];let a=0;for(const[k,n,w]of AREAS[id]||[]){let i;if(Array.isArray(k))i=near(k,a);else if(typeof k==='string'){const[q,o]=k.split('+');i=I&&I[q];if(!Number.isFinite(i))continue;i+=+o||0;}else i=RD.J?RD.J(k):k;r.push([a=Math.round(i),n,w]);}return r;}
const css=`#area{position:absolute;left:max(24px,env(safe-area-inset-left));bottom:max(24px,env(safe-area-inset-bottom));display:grid;justify-items:start;gap:1px;font-family:var(--gj);color:rgba(255,255,255,.88);background:linear-gradient(90deg,rgba(11,12,15,.36),rgba(11,12,15,.22) 70%,rgba(11,12,15,0));box-shadow:inset 3px 0 0 rgba(216,35,42,.7);padding:4px 24px 5px 12px;transform:skewX(-9deg);text-shadow:0 1px 3px rgba(0,0,0,.75);white-space:nowrap;pointer-events:none}
#area small{font-size:10.5px;line-height:1.3;opacity:.82}#area b{font-size:14px;line-height:1.3;font-weight:900}#area i{font-style:normal;font-size:9.5px;line-height:1.3;margin-left:8px;padding:0 5px;color:#ffe2a0;box-shadow:inset 0 0 0 1px rgba(255,214,130,.6);vertical-align:1.5px}#area i:empty{display:none}
#area.new p{animation:areaIn .5s cubic-bezier(.2,.8,.3,1) both}#area p{margin:0}@keyframes areaIn{from{opacity:0;translate:-14px 0}}
#hud.done #area{visibility:hidden}`;
// touch screens have the steering buttons at the bottom: there it goes under the place and the time (upright phone: also under the arrows of the next bend and the short notes in the middle)
const css2=`@media (pointer:coarse){#area{bottom:auto;top:var(--at,96px);left:max(16px,env(safe-area-inset-left));padding:3px 20px 4px 10px}#area b{font-size:12.5px}#area small{font-size:9.5px}#area i{font-size:8.5px}}body.duo #area{bottom:auto;top:var(--at,96px);left:max(14px,var(--il,0px));padding:3px 18px 4px 10px}body.duo #area b{font-size:12px}body.duo #area small{font-size:9.5px}body.duo #area i{font-size:8.5px}`;
{const s=document.createElement('style');s.textContent=css+css2;document.head.append(s);const d=document.createElement('div');d.id='area';d.className='hide';d.innerHTML='<small></small><p><b></b><i></i></p>';document.getElementById('hud').append(d);}
// e: the label of this view, c: entry of the course, I: marks of its module, q: sample of the car, show: driving now
export function area(e,c,I,q,show){if(!e)return;if(key!==c.id){key=c.id;L=areas(c.id,I);}
 if(!show){e.classList.add('hide');e._k=-1;return;}
 const end=RD.fin?(RD.runoff||RD.M):RD.M;let k=0;if(q<=end)for(let i=1;i<L.length;i++)if(q>=L[i][0])k=i;if(!RD.fin||q<=end)e._q=k;else k=e._q??0;
 if(!wide.matches||document.body.classList.contains('duo')){const t=e.parentNode.querySelector('#tl'),y=t?t.offsetTop+t.offsetHeight:0,tall=innerHeight>innerWidth&&!document.body.classList.contains('duo'),v=(tall?Math.max(y+8,214):y>30?y+8:96)+'px';if(e._at!==v)e.style.setProperty('--at',e._at=v);}
 if(e._k===k)return;const a=L[k]||[0,''];e._k=k;e.classList.remove('hide','new');e.children[0].textContent=c.name;const p=e.children[1];p.children[0].textContent=a[1];p.children[1].textContent=a[2]?'世界遺産':'';void e.offsetWidth;e.classList.add('new');}
