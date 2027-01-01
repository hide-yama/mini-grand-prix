// Two players on one screen: where the two pictures go, the second set of displays, who holds which keys.
const el=()=>document.createElement('div');
const J=k=>{try{return JSON.parse(localStorage[k]||'{}');}catch(e){return{};}};
export const HUD2={
 // the normal displays move into a frame of their own, so that a second copy can live next to it
 wrap(){const d=el();d.className='pv';const h=document.getElementById('hud'),p=document.getElementById('pad');h.before(d);d.append(h,p);return d;},
 clone(a){const d=a.cloneNode(true);d.querySelector('.dfin')?.remove();a.after(d);return d;},
 place(d,q,k){const s=d.style;s.left=q.x+'px';s.top=q.y+'px';s.width=q.w+'px';s.height=q.h+'px';s.transform=q.flip?'rotate(180deg)':'translateZ(0)';d.flip=q.flip;d.tb=q.tb;d.dataset.p=k+1;d.classList.toggle('sq',q.w<620);d.classList.toggle('nl',!!k||!!q.tb);},
 off(a){a[0].removeAttribute('style');a[0].className='pv';delete a[0].dataset.p;a[0].querySelector('.dfin')?.remove();if(a[1])for(const q of['hud','pad'])a[1].querySelector('#'+q).classList.add('hide');},
 // button positions learned per controller
 faces(id,F){const a=J('mgp_faces');if(F){a[id]=F;localStorage.mgp_faces=JSON.stringify(a);}return a[id];}
};
// side by side, or one above the other. A phone held upright lies between two people: the far half is turned round
export function rects(w,h,touch,tbSel){const tb=touch?h>w:!!tbSel;if(!tb){const a=Math.round(w/2);return[{x:0,y:0,w:a-1,h},{x:a+1,y:0,w:w-a-1,h}];}const a=Math.round(h/2),up={x:0,y:0,w,h:a-1,tb},lo={x:0,y:a+1,w,h:h-a-1,tb};return touch?[lo,{...up,flip:1}]:[up,lo];}
// one keyboard for two: left hand side and right hand side, translated into the usual keys
const L={KeyW:'KeyW',KeyA:'KeyA',KeyS:'KeyS',KeyD:'KeyD',ShiftLeft:'Space',Space:'Space',KeyE:'KeyX',KeyQ:'KeyC',KeyZ:'KeyB',KeyX:'KeyB',KeyR:'KeyR',Digit1:'KeyV'},
 R={ArrowUp:'ArrowUp',ArrowLeft:'ArrowLeft',ArrowDown:'ArrowDown',ArrowRight:'ArrowRight',ShiftRight:'Space',Slash:'KeyB',Enter:'KeyX',Period:'KeyC',Comma:'KeyC',Backspace:'KeyR',Digit0:'KeyV'};
export const keyOf=(c,sw)=>L[c]?[sw?1:0,L[c]]:R[c]?[sw?0:1,R[c]]:null;
