// who is in the pictures: the thirteen at the table, the school, the winds and the girl with the cloak
import {person,Clay} from './museo_fig.js';
const RED=[.42,.045,.03],BLU=[.045,.10,.34],GRN=[.07,.17,.075],OCH=[.60,.34,.08],ROS=[.56,.22,.19],VIO=[.24,.09,.20],GRY=[.36,.34,.31],WHI=[.66,.61,.50],BRO=[.22,.11,.05],SKY=[.20,.36,.50],LIM=[.34,.38,.12],ORA=[.62,.22,.05],GOL=[.66,.42,.12];
const DK=[.055,.028,.014],CH=[.17,.07,.025],AU=[.34,.16,.05],GR=[.40,.38,.34],WT=[.62,.59,.53],SK=[.66,.43,.28],SP=[.74,.52,.37],SD=[.50,.29,.17];
// a hand: [elbow, wrist, direction, back of the hand, pose]. z+ is the right side, +x is over the table
const H=(e,w,d,b,p)=>[e,w,d,b,p];
const rest=s=>H([.42,2.35,s*.72],[1.02,2.28,s*.42],[1,-.12,-s*.35],[0,1,0],'flat');
// from the left of the picture to the right, in threes, as Leonardo grouped them; the viewer's left is the figure's right (z+)
export const TABLE=[
 // Bartholomew rises and leans on both hands, James the Less reaches along, Andrew throws up his palms
 {n:'Bartholomew',tunic:BLU,mantle:GRN,side:1,skin:SK,hair:DK,beard:.35,long:.5,yaw:-.95,lean:[.25,-.10],up:.55,R:H([.38,2.45,.78],[.92,1.95,.62],[1,-.3,0],[.2,1,0],'flat'),L:H([.42,2.45,-.70],[.96,1.95,-.48],[1,-.3,0],[.2,1,0],'flat')},
 {n:'James Minor',tunic:RED,mantle:ROS,side:-1,skin:SP,hair:AU,beard:.5,long:1.1,yaw:-.90,lean:[0,-.16],R:rest(1),L:H([.30,2.75,-.98],[.32,2.95,-1.62],[.15,.1,-1],[0,1,0],'flat')},
 {n:'Andrew',tunic:OCH,mantle:GRN,side:-1,skin:SD,hair:GR,beard:1,long:.55,old:1,yaw:-.45,lean:[-.10,.05],mouth:.5,R:H([.48,2.45,.72],[.82,3.02,.62],[.15,1,.1],[-1,.1,0],'open'),L:H([.48,2.45,-.66],[.82,3.02,-.52],[.15,1,-.1],[-1,.1,0],'open')},
 // Judas draws back into the shade with his purse, Peter pushes forward, John bows his head
 {n:'Judas',tunic:BLU,mantle:[.09,.20,.13],side:1,skin:[.40,.22,.13],hair:DK,beard:.45,long:.45,yaw:-1.05,pitch:.05,lean:[.34,.20],purse:1,R:H([.72,2.20,.74],[1.20,2.30,.40],[1,.05,-.3],[0,1,.1],'hold'),L:H([.70,2.25,-.62],[1.25,2.42,-.66],[1,.1,-.3],[0,1,0],'open')},
 {n:'Peter',tunic:BLU,mantle:OCH,side:-1,skin:SK,hair:GR,beard:.7,long:.35,old:1,yaw:-1.05,lean:[.22,-.34],R:H([.05,2.35,.98],[-.10,2.15,.45],[0,-.3,-1],[-1,0,0],'hold'),L:H([.40,2.85,-.95],[.62,3.20,-1.25],[.2,.5,-.8],[-.4,1,0],'point'),hx:.06},
 {n:'John',tunic:GRN,mantle:ROS,side:-1,skin:SP,hair:AU,long:1.5,fem:.9,girl:1,yaw:.55,pitch:-.30,roll:.28,lean:[.02,.34],R:H([.46,2.30,.62],[.98,2.28,.10],[.7,0,-.8],[0,1,0],'hold'),L:H([.46,2.28,-.46],[.98,2.30,-.02],[.7,0,.7],[0,1,0],'hold')},
 // the one in the middle, both hands out to bread and wine
 {n:'Christ',tunic:[.50,.085,.05],mantle:[.05,.12,.38],side:-1,skin:SP,hair:AU,beard:.28,long:1.25,curl:.35,yaw:.14,pitch:-.20,roll:-.10,lean:[.02,0],R:H([.42,2.42,.92],[1.02,2.20,1.12],[1,-.15,.35],[0,1,.1],'open'),L:H([.42,2.42,-.92],[1.02,2.20,-1.12],[1,-.10,-.35],[0,-1,.1],'open')},
 // Thomas with a finger up, James the Greater throws his arms wide, Philip asks with his hands on his breast
 {n:'Thomas',tunic:RED,mantle:BRO,side:1,skin:SK,hair:DK,beard:.35,long:.35,yaw:1.0,lean:[.06,.30],R:H([.42,2.75,.66],[.52,3.42,.74],[.05,1,.1],[-.6,0,.6],'point')},
 {n:'James Major',tunic:GRN,mantle:LIM,side:1,skin:SP,hair:CH,beard:.35,long:.8,yaw:.55,pitch:-.12,mouth:.9,lean:[.10,.06],bare:1,R:H([.40,2.72,.98],[.62,2.78,1.58],[.3,.1,1],[-.3,1,0],'open'),L:H([.40,2.72,-.98],[.62,2.70,-1.58],[.3,0,-1],[-.3,1,0],'open')},
 {n:'Philip',tunic:BLU,mantle:ORA,side:-1,skin:SP,hair:AU,long:1.0,fem:.5,yaw:.75,pitch:-.05,lean:[.22,.26],up:.20,R:H([.52,2.38,.78],[.56,2.86,.22],[-.1,.45,-1],[1,.1,0],'flat'),L:H([.52,2.38,-.72],[.56,2.82,-.14],[-.1,.45,1],[1,.1,0],'flat')},
 // Matthew turns away with both arms pointing back, Thaddeus and Simon argue at the end
 {n:'Matthew',tunic:SKY,mantle:BLU,side:1,skin:SP,hair:CH,long:.4,yaw:-.95,lean:[.04,-.08],R:H([.42,2.72,.90],[.58,2.90,1.52],[.1,.15,1],[0,1,0],'open'),L:H([.55,2.62,-.40],[.86,2.86,.32],[.15,.1,1],[0,1,0],'open')},
 {n:'Thaddeus',tunic:OCH,mantle:BRO,side:-1,skin:SD,hair:GR,beard:1.1,long:.9,old:1,yaw:-1.0,lean:[.06,-.10],R:H([.48,2.35,.72],[1.00,2.50,.72],[1,.2,.2],[0,-1,0],'open'),L:H([.46,2.35,-.72],[.86,2.72,-.56],[.3,.9,.1],[-1,.3,0],'open')},
 {n:'Simon',tunic:WHI,mantle:ROS,side:1,skin:SK,hair:WT,beard:.6,long:.1,bald:1.6,old:1,yaw:1.05,lean:[.05,.16],R:H([.50,2.38,.72],[1.04,2.58,.66],[1,.25,.1],[0,-1,0],'open'),L:H([.50,2.38,-.72],[1.04,2.50,-.52],[1,.2,0],[0,-1,0],'open')}];
// where each stands along the table, as a share of its length from Christ: groups of three with gaps between
export const SEAT=[-1,-.845,-.69,-.50,-.385,-.245,0,.215,.335,.47,.695,.84,.985];
export const guest=(o,k,D)=>{const K=new Clay();if(o.up)K.X=p=>[p[0],p[1]+o.up,p[2]];person({...o,seed:k+1,seat:.9,trim:k===6?GOL:k%4===1?GOL:0},D,K);if(o.purse)K.ball([1.38,2.22,.34],[.15,.20,.13],14,10,[.30,.18,.07],0,.8,.8);return K.done();};
// ---- the school: two in the middle, and the rest as Raphael put them
export const PLATO={tunic:VIO,mantle:[.50,.10,.05],side:-1,skin:SK,hair:WT,beard:1.2,long:.9,old:1,bald:.6,yaw:-.35,R:H([.30,2.75,.66],[.42,3.55,.62],[.05,1,0],[-1,0,.2],'point'),L:H([.35,2.30,-.66],[.62,2.05,-.40],[.4,-.2,.8],[.9,.2,-.1],'hold'),book:[.62,1.98,-.34]};
export const ARIST={tunic:[.30,.15,.07],mantle:[.05,.11,.36],side:-1,skin:SD,hair:DK,beard:.6,long:.4,yaw:.35,trim:GOL,R:H([.55,2.65,.72],[1.10,2.62,.62],[1,-.02,.05],[0,1,0],'open'),L:H([.34,2.25,-.68],[.62,2.00,-.44],[.5,-.2,.8],[.9,.2,-.1],'hold'),book:[.64,1.92,-.40]};
export const SCHOOL=[
 {tunic:WHI,mantle:GRN,side:1,skin:SD,hair:GR,beard:.8,long:.3,bald:1.2,old:1,yaw:.5,R:H([.45,2.55,.70],[.92,2.72,.60],[1,.1,.1],[0,-1,0],'open'),L:H([.45,2.50,-.70],[.90,2.60,-.35],[.6,.1,.8],[0,-1,0],'open')},
 {tunic:BLU,mantle:OCH,side:-1,skin:SK,hair:DK,beard:.4,long:.5,yaw:-.5,R:H([.25,2.40,.70],[.50,2.05,.45],[.3,-.5,-.6],[1,.2,0],'hold'),L:H([.50,2.75,-.80],[1.05,3.00,-.95],[1,.3,-.2],[0,1,0],'point')},
 {tunic:RED,mantle:WHI,side:1,skin:SP,hair:AU,long:.9,fem:.6,yaw:.25,R:H([.30,2.35,.66],[.62,2.45,.14],[.2,.1,-1],[1,.1,0],'flat'),L:H([.25,2.30,-.66],[.48,1.90,-.50],[.3,-1,.1],[1,.2,0],'hold')},
 {tunic:OCH,mantle:BLU,side:-1,skin:SK,hair:CH,beard:.5,long:.6,yaw:-.2,pitch:-.25,R:H([.48,2.40,.55],[.90,2.50,.20],[.8,.2,-.3],[0,1,0],'hold'),L:H([.48,2.35,-.55],[.90,2.35,-.20],[.8,.1,.4],[0,-1,0],'flat'),book:[1.02,2.48,0]},
 {tunic:GRN,mantle:ROS,side:1,skin:SP,hair:DK,long:.35,yaw:.6,R:H([.10,2.40,.86],[.16,2.02,.46],[.3,-.2,-1],[-1,.1,0],'hold'),L:H([.42,2.70,-.74],[.85,3.15,-.70],[.5,1,0],[-1,.4,0],'open')},
 {tunic:[.30,.30,.34],mantle:ORA,side:-1,skin:SD,hair:WT,beard:1,long:.5,old:1,bald:1.5,yaw:-.6,pitch:-.1,R:H([.45,2.35,.66],[.96,2.15,.52],[1,-.2,0],[0,1,0],'hold'),L:H([.25,2.40,-.64],[.45,2.72,-.12],[-.1,.5,1],[1,.1,0],'flat'),staff:[1.10,.50]}];
export const pupil=(o,k,D)=>{const K=person({...o,seed:k+21},D);if(o.book){const[x,y,z]=o.book,c=[.34,.12,.05];const q=(dx,w,h,d,cc)=>{const b=K.p.length/3;for(const[a,e,f]of[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]])K.v([x+dx+a*w,y+e*h,z+f*d],cc,[0,.7,0,1]);for(const[a,e,f,g]of[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]])K.ix.push(b+a,b+f,b+e,b+a,b+g,b+f);};q(0,.085,.30,.21,c);q(.012,.066,.285,.222,[.72,.64,.48]);}
 if(o.staff)K.tube([[o.staff[0],0,o.staff[1]],[o.staff[0]-.02,2,o.staff[1]],[o.staff[0]-.05,3.6,o.staff[1]]],8,8,()=>.045,()=>[[.20,.10,.04],0,1,.6]);return K.done();};
// ---- by the sea: the goddess wrapped in the rose cloak, the girl who brings it, and the two winds
const flo=(c1,c2)=>(a,h,t)=>{const u=a*3.2,v=h*2.6,i=Math.floor(u),j=Math.floor(v+.5*(i&1)),f=u-i-.5,g=v+.5*(i&1)-j-.5,d=Math.hypot(f,g);return d<.16?c1:d<.30?c2:t;};
export const VENUS={tunic:[.70,.34,.30],mantle:[.60,.16,.17],side:-1,girl:1,fem:1,skin:[.80,.60,.47],hair:[.52,.26,.07],long:3.4,curl:1.1,yaw:.18,pitch:-.08,roll:.16,trim:GOL,lean:[0,.10],R:H([.30,2.50,.56],[.40,2.95,.02],[.05,.15,-1],[1,.1,0],'flat'),L:H([.20,2.25,-.56],[.46,1.92,-.16],[.1,-.3,1],[1,.1,0],'flat'),cuff:.34};
export const HORA={tunic:[.72,.68,.60],pat:flo([.16,.30,.55],[.24,.40,.16]),girl:1,fem:1,skin:[.78,.57,.43],hair:[.44,.20,.05],long:2.2,curl:.9,yaw:.05,trim:[.30,.42,.14],lean:[.34,0],wide:.9,R:H([.52,3.05,.50],[1.10,3.45,.36],[1,.3,0],[0,1,0],'hold'),L:H([.55,2.75,-.50],[1.15,2.70,-.40],[1,0,0],[0,1,0],'hold')};
export const WIND=[{tunic:[.10,.24,.30],mantle:[.16,.36,.42],side:1,skin:[.60,.38,.25],hair:CH,long:.7,curl:1.2,mouth:1,lean:[.55,0],R:H([.60,2.9,.66],[1.15,3.0,.50],[1,.1,0],[0,1,0],'open'),L:H([.55,2.7,-.60],[1.10,2.55,-.70],[1,-.1,0],[0,1,0],'open')},{tunic:[.34,.30,.14],mantle:[.50,.36,.20],side:-1,girl:1,fem:1,skin:[.76,.55,.41],hair:AU,long:1.9,curl:1,mouth:.6,lean:[.50,0],R:H([.55,2.8,.56],[1.0,2.9,.30],[1,.1,-.4],[0,1,0],'open'),L:H([.50,2.6,-.56],[.92,2.45,-.40],[1,0,.2],[0,1,0],'open')}];
export const wing=(K,s,c)=>{for(let j=0;j<3;j++)for(let k=0;k<13;k++){const u=k/12,L=(1.9-.45*j)*(.55+.75*Math.sin(.5+u*2.1)),a=lerp2(1.25,-.55,u),b=[-.22-.1*j*.3,2.95+u*.35-j*.05,s*(.18+u*1.15*(1-j*.18))],e=[b[0]-.50-.35*Math.cos(a),b[1]+Math.sin(a)*L,b[2]+s*Math.cos(a)*L];K.tube([b,[(b[0]+e[0])/2-.06,(b[1]+e[1])/2+.10,(b[2]+e[2])/2],e],6,6,t=>.115*Math.sin(Math.min(1,t*1.1+.12)*3.0)+.01,(t,q)=>[mix3(c[j],[.16,.12,.10],t*.55),0,.55+.45*Math.abs(Math.cos(q)),.7],.22);}};
const lerp2=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
