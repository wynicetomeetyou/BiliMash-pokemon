import {PrismRenderer} from './renderer.js';
import {speciesById,random} from './rules.js';
import {combatant,trainerFor,useMove,movesFor} from './battle.js';
import {roster} from './store.js';
import {describeVisitor} from './page-world.js';
import {el,asset} from './ui.js';
import {delay,moveEffect,statusEffect} from './effects.js';

export class Journey{
 constructor(env){this.env=env;this.generation=0;this.preview=[];this.medals=new Map();}
 get ui(){return this.env.ui();}
 get blocked(){return Boolean(this.combat||this.picking);}
 cancel(){this.generation++;this.picking=false;this.preview.forEach(r=>r.dispose());this.preview=[];this.healing?.abort();this.healing=null;const b=this.combat;this.combat=null;if(b){b.abort.abort();b.renderer.dispose();b.ally.dispose();}}
 clear(){this.cancel();for(const node of this.medals.values())node.remove();this.medals.clear();}
 chooseStarter(){
  this.cancel();this.picking=true;const token=this.generation,ui=this.ui;ui.dock.hidden=true;
  const choices=ui.starterSelection(async id=>{
   if(!this.picking||token!==this.generation||this.choosing)return;this.choosing=true;ui.sheet?.querySelectorAll('[data-starter]').forEach(n=>n.disabled=true);
   try{const state=await this.env.rpc('starter',{speciesId:id});if(token!==this.generation||!this.env.active())return;this.env.refresh(state);this.picking=false;this.preview.forEach(r=>r.dispose());this.preview=[];ui.closeCollection();ui.dock.hidden=false;this.env.sound.cry(id);ui.hint(speciesById(id).name+'成为了你的伙伴。点击视频封面开始观察。');}
   catch(error){if(token===this.generation&&error.name!=='AbortError'){ui.hint(error.message);ui.sheet?.querySelectorAll('[data-starter]').forEach(n=>n.disabled=false);}}
   finally{this.choosing=false;}
  },()=>this.env.stop());
  this.preview=choices.map(({container,species})=>new PrismRenderer(container,species));
 }
 showBadges(){this.env.next();this.ui.badgeCollection(this.env.state());}
 showCenter(){
  if(!this.env.active()||!this.env.state().starter)return;this.env.next();const token=this.generation,ui=this.ui,abort=new AbortController();this.healing=abort;
  ui.center(this.env.state(),async({balls,text,heal})=>{
   if(heal.disabled||token!==this.generation)return;heal.disabled=true;const sheet=ui.sheet;const valid=()=>token===this.generation&&this.env.active()&&ui.sheet===sheet;
   try{for(const slot of balls.children){if(!valid())return;slot.classList.add('restoring');this.env.sound.play('restore');await delay(260,abort.signal);}await delay(650,abort.signal);if(!valid())return;
    const state=await this.env.rpc('heal');if(!valid())return;this.env.refresh(state);for(const slot of balls.children){slot.classList.remove('restoring');slot.querySelector('small').textContent='HP 100/100';}text.textContent='伙伴们恢复精神了！';this.env.sound.play('item_fanfare');
   }catch(error){if(valid()&&error.name!=='AbortError')text.textContent=error.message;}finally{if(valid())heal.disabled=false;}
  });
 }
 valid(b){return this.combat===b&&!b.abort.signal.aborted&&this.env.active()&&b.source.node.isConnected&&describeVisitor(b.source.node)?.id===b.source.id;}
 startTrainer(source){
  this.env.next();const state=this.env.state(),record=roster(state).find(r=>r.id===state.leader);
  if(!record||!(state.health[record.id]?.hp>0)){this.showCenter();this.ui.hint('先恢复伙伴体力，或换一只同行。');return;}
  const enemy=trainerFor(source),species=speciesById(enemy.speciesId),partner=speciesById(record.speciesId),player=combatant(partner.id,state.health[record.id]);
  const model=this.ui.trainer(source,species,{...enemy,mood:'watching'},partner,player,action=>this.act(action));
  const b={source,species,partner,partnerId:record.id,enemy,player,abort:new AbortController(),busy:true,terminal:false};
  b.renderer=new PrismRenderer(model,species);b.ally=new PrismRenderer(this.ui.allyModel,partner);this.combat=b;this.ui.busy(true);this.env.sound.music('battle');
  Promise.all([b.renderer.ready,b.ally.ready]).then(()=>{if(!this.valid(b))return;b.busy=false;this.ui.busy(false);this.env.sound.cry(species.id);});
 }
 async perform(b,side,moveId){
  const player=side==='player',from=player?b.player:b.enemy,to=player?b.enemy:b.player,result=useMove(from,to,moveId),attacker=player?b.partner:b.species,target=player?b.species:b.partner;
  const ui=player?this.ui:{root:this.ui.root,model:this.ui.allyModel,allyModel:this.ui.model,panel:this.ui.panel};
  if(result.blocked==='sleep'||result.blocked==='paralysis'){this.ui.say(attacker.name+(result.blocked==='sleep'?'还在睡觉。':'身体麻痹，无法行动！'));await delay(550,b.abort.signal);}
  else{this.ui.say(attacker.name+'使出了'+result.move.name+'！');this.env.sound.cry(attacker.id);
   if(result.statusApplied)await statusEffect(ui,result.statusApplied,player?b.renderer:b.ally,this.env.sound,b.abort.signal);
   else if(result.blocked){this.ui.say(result.blocked==='already-status'?target.name+'已经处于异常状态。':'对'+target.name+'没有效果。');await delay(500,b.abort.signal);}
   else await moveEffect(ui,{...result,type:result.move.type},player?b.renderer:b.ally,player?b.ally:b.renderer,this.env.sound,b.abort.signal);
  }
  if(!this.valid(b))return false;
  if(player){b.player=result.attacker;b.enemy=result.defender;}else{b.enemy=result.attacker;b.player=result.defender;}
  const state=await this.env.rpc('health',{id:b.partnerId,health:b.player});if(!this.valid(b))return false;this.env.refresh(state);this.ui.battleHealth(b);
  if(result.damage)this.ui.say(target.name+'受到了 '+result.damage+' 点伤害！',result.multiplier>1?'效果绝佳！':result.multiplier<1?'效果不太好…':'');
  await delay(400,b.abort.signal);return this.valid(b);
 }
 async act(action){const b=this.combat;if(!b||b.busy||b.terminal||!this.valid(b))return;if(action==='run'){this.env.next();return;}if(!action.startsWith('move:'))return;
  b.busy=true;this.ui.busy(true);
  try{
   if(!await this.perform(b,'player',action.slice(5)))return;
   if(b.enemy.hp===0){await this.finish(b,true);return;}
   const moves=movesFor(b.enemy.speciesId),useStatus=!b.player.status&&moves[1].kind==='status'&&random()<.35;
   const move=useStatus?moves[1]:moves[0].id==='calibrate'?moves[1]:moves[0];
   if(!await this.perform(b,'enemy',move.id))return;
   if(b.player.hp===0){await this.finish(b,false);return;}
   this.ui.say('你打算怎么做？');
  }catch(error){if(error.name!=='AbortError'&&this.valid(b))this.ui.say('这次操作没有完成。',error.message);}
  finally{if(this.valid(b)&&!b.terminal){b.busy=false;this.ui.busy(false);}}
 }
 async finish(b,won){
  if(!this.valid(b))return;
  let duplicate=false;
  if(won){duplicate=this.env.state().badges.some(x=>x.uid===b.source.uid);const state=await this.env.rpc('badge',{uid:b.source.uid,name:b.source.name,url:'https://space.bilibili.com/'+b.source.uid,avatar:b.source.avatar});if(!this.valid(b))return;this.env.refresh(state);}
  b.terminal=true;b.busy=false;this.env.sound.play(won?'item_fanfare':'faint');this.ui.battleResult(won,b.source.name);if(won&&duplicate)this.ui.say('再次战胜了 '+b.source.name+'！','这枚徽章已经获得。');
 }
 track(){if(this.combat){if(!this.valid(this.combat)){this.env.next();return;}this.ui.position(this.combat.source.node);}}
 drawBadges(){
  const wanted=new Map();if(this.env.active()&&!this.ui.sheet)for(const link of document.querySelectorAll('a[href*="space.bilibili.com"]')){const source=describeVisitor(link);if(!source||wanted.has(source.uid)||!this.env.state().badges.some(b=>b.uid===source.uid))continue;const r=link.getBoundingClientRect();if(r.width&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth)wanted.set(source.uid,r);if(wanted.size>=20)break;}
  for(const [uid,node] of this.medals)if(!wanted.has(uid)){node.remove();this.medals.delete(uid);}
  for(const [uid,r] of wanted){let node=this.medals.get(uid);if(!node){node=el('img',{class:'up-medal',src:asset('journey/badge.png'),alt:'已战胜的探索员'});this.ui.root.append(node);this.medals.set(uid,node);}Object.assign(node.style,{left:r.right-18+'px',top:r.top-12+'px'});}
 }
}
