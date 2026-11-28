import {el,asset} from './ui.js';
export function delay(ms,signal){return new Promise((resolve,reject)=>{if(signal.aborted)return reject(new DOMException('取消','AbortError'));const finish=()=>{signal.removeEventListener('abort',abort);resolve();};const timer=setTimeout(finish,ms);const abort=()=>{clearTimeout(timer);reject(new DOMException('取消','AbortError'));};signal.addEventListener('abort',abort,{once:true});});}
export async function animate(node,keyframes,options,signal){if(signal.aborted)throw new DOMException('取消','AbortError');const animation=node.animate(keyframes,options);const abort=()=>animation.cancel();signal.addEventListener('abort',abort,{once:true});try{await animation.finished;}finally{signal.removeEventListener('abort',abort);animation.cancel();}}
const center=node=>{const r=node.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};};
const tossTarget=ui=>{const r=ui.model.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.55};};
const moveTarget=ui=>{const point=center(ui.model);point.y+=20;return point;};
function sprite(ui,name,size=80){const image=el('img',{class:'effect',src:asset(name),alt:''});image.style.width=image.style.height=size+'px';ui.root.append(image);return image;}
function at(node,point,size=80){node.style.left=point.x-size/2+'px';node.style.top=point.y-size/2+'px';}
async function caption(ui,text,point,signal){const node=el('div',{class:'effect caption',text});at(node,{x:point.x-25,y:point.y},0);ui.root.append(node);try{await animate(node,[{opacity:0,transform:'translateY(10px) scale(.6)'},{opacity:1,transform:'translateY(-10px) scale(1.1)',offset:.22},{opacity:1,transform:'translateY(-45px) scale(1)',offset:.7},{opacity:0,transform:'translateY(-70px)'}],{duration:1200},signal);}finally{node.remove();}}
async function burst(ui,name,point,signal){const node=sprite(ui,'fx/'+name+'.png',140);at(node,point,140);try{await animate(node,[{opacity:0,transform:'scale(.2) rotate(-20deg)'},{opacity:1,transform:'scale(1.2)',offset:.3},{opacity:0,transform:'scale(.7) rotate(20deg)'}],{duration:650},signal);}finally{node.remove();}}
export async function toss(ui,kind,renderer,sound,signal){
 const start=ui.actionOrigin||center(ui.panel);let end=tossTarget(ui);
 const node=kind==='rock'?el('span',{class:'effect rock'}):sprite(ui,'sprites/nutrient.png',72);
 if(kind==='rock'){node.style.backgroundImage='url("'+asset('fx/rocks.png')+'")';node.style.width=node.style.height='64px';ui.root.append(node);}
 at(node,start,kind==='rock'?64:72);const dx=end.x-start.x,dy=end.y-start.y;
 try{
  sound.play('capsule_throw');await animate(node,[{transform:'translate(0,0) scale(.7) rotate(-50deg)'},{transform:'translate('+dx*.5+'px,'+(Math.min(0,dy)-120)+'px) scale(1.2) rotate(150deg)',offset:.5},{transform:'translate('+dx+'px,'+dy+'px) scale(1) rotate(360deg)'}],{duration:850,easing:'ease-in-out'},signal);
  // The card can move while an animation is awaited. Read its current impact
  // point at each phase; UI.position keeps existing effects moving in between.
  end=tossTarget(ui);at(node,end,kind==='rock'?64:72);
  if(kind==='bait'){
   renderer.action('happy');sound.play('restore');await animate(node,[{transform:'translateY(0)'},{transform:'translateY(-35px)',offset:.4},{transform:'translateY(45px)'}],{duration:380},signal);node.style.transform='translateY(45px)';
   end=tossTarget(ui);at(node,end,72);
   await Promise.all([caption(ui,'嚼嚼…',end,signal),burst(ui,'magenta_heart',{x:end.x+65,y:end.y-60},signal),animate(node,[{opacity:1,transform:'translateY(45px) scale(1)'},{opacity:0,transform:'translateY(35px) scale(.1)'}],{duration:1300,easing:'ease-in'},signal)]);
  }else{
   renderer.action('attack');ui.moodIcon.src=asset('fx/anger.png');ui.moodIcon.hidden=false;sound.play('hit_strong');await Promise.all([caption(ui,'生气了！',{x:end.x-25,y:end.y-75},signal),burst(ui,'impact',end,signal),animate(ui.model,[{transform:'translateX(0)'},{transform:'translateX(-15px)',filter:'brightness(1.7)'},{transform:'translateX(15px)'},{transform:'translateX(0)'}],{duration:130,iterations:5},signal),animate(node,[{opacity:1,transform:'rotate(0deg)'},{opacity:0,transform:'translate(85px,150px) rotate(240deg)'}],{duration:650},signal)]);
  }
 }finally{node.remove();renderer.action('idle');}
}
export async function moveEffect(ui,result,renderer,ally,sound,signal){
 let target=moveTarget(ui);const start=ui.allyModel?center(ui.allyModel):center(ui.panel);
 ally?.action('attack');
 if(result.damage===0){sound.play('capsule_bounce_2');await caption(ui,result.multiplier===0?'没有效果':'……',target,signal);ally?.action('idle');return;}
 const image=result.type==='water'?'water_impact':result.type==='ghost'?'shadow_ball':'impact';const node=sprite(ui,'fx/'+image+'.png',75);at(node,start,75);
 try{sound.play('capsule_throw');await animate(node,[{transform:'translate(0,0) scale(.4)',opacity:0},{opacity:1,offset:.15},{transform:'translate('+(target.x-start.x)+'px,'+(target.y-start.y)+'px) scale(1.3)',opacity:1}],{duration:600,easing:'ease-in'},signal);
 target=moveTarget(ui);node.remove();sound.play(result.multiplier>1?'hit_strong':result.multiplier<1?'hit_weak':'hit');renderer.action('attack');
 await Promise.all([burst(ui,'impact',target,signal),caption(ui,'−'+result.damage,target,signal),animate(ui.model,[{opacity:1,transform:'translateX(0)'},{opacity:.3,transform:'translateX(12px)'},{opacity:1,transform:'translateX(0)'}],{duration:180,iterations:3},signal)]);
 }finally{node.remove();renderer.action('idle');ally?.action('idle');}
}
export async function collectVideo(ui,source,signal){
 const target=center(ui.ball),rect=source.node.getBoundingClientRect();
 const img=source.node.querySelector('a[href*="/video/"] img'),cover=img?.getBoundingClientRect();const r=cover?.width?cover:rect;
 const clone=el('img',{class:'effect cover-flight',src:source.cover||asset('portraits/106.png'),alt:'收纳原视频',referrerpolicy:'no-referrer'});Object.assign(clone.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});ui.root.append(clone);
 try{await animate(clone,[{opacity:1,transform:'translate(0,0) scale(1)'},{opacity:1,transform:'translate('+(target.x-r.left-r.width/2)+'px,'+(target.y-r.top-r.height/2)+'px) scale(.05) rotate(15deg)'}],{duration:800,easing:'cubic-bezier(.55,0,.8,1)'},signal);clone.remove();await burst(ui,'impact',center(ui.ball),signal);}finally{clone.remove();}
}
export async function statusEffect(ui,status,renderer,sound,signal){
 const point=center(ui.model),node=sprite(ui,status==='sleep'?'journey/sleep.png':'journey/electricity.png',70);at(node,{x:point.x+25,y:point.y-35},70);
 try{sound.play(status==='sleep'?'restore':'hit_weak');renderer.action('idle');await animate(node,[{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'translateY(-12px) scale(1)',offset:.4},{opacity:0,transform:'translateY(-40px) scale(1.1)'}],{duration:900},signal);}finally{node.remove();}
}
