import {UI,el,asset} from './ui.js';
import {STARTER_IDS,speciesById} from './rules.js';
import {movesFor} from './battle.js';
import {roster} from './store.js';
import css from './journey.css';
const button=(text,label,onclick,props={})=>el('button',{class:'small',text,'aria-label':label||text,onclick,...props});
export const statusName=value=>value==='sleep'?'睡眠':value==='paralysis'?'麻痹':'';
export class JourneyUI extends UI{
 constructor(actions){super(actions);this.root.append(el('style',{text:css}));this.centerButton=button('休整站','休整站',()=>{this.closeMenu();actions.center();});this.badgeButton=button('徽章 0','查看徽章',()=>{this.closeMenu();actions.badges();});this.menu.insertBefore(this.centerButton,this.restore);this.menu.insertBefore(this.badgeButton,this.restore);}
 update(state){super.update(state);if(this.badgeButton)this.badgeButton.textContent='徽章 '+(state.badges?.length||0);}
 closeTransient(){if(this.movesPanel&&!this.movesPanel.hidden){this.movesPanel.hidden=true;return true;}return super.closeTransient();}
 clearEncounter(){super.clearEncounter();this.movesPanel=this.statusBadge=this.allyHealth=null;}
 dialog(title,body,onClose,label=title){this.closeCollection();const close=button('返回','关闭'+label,onClose);this.sheet=el('div',{class:'sheet-wrap'},el('section',{class:'sheet journey-sheet',role:'dialog','aria-modal':'true','aria-label':label},el('header',{class:'sheet-head'},el('h2',{text:title}),close),body));this.root.append(this.sheet);return this.sheet;}
 starterSelection(onPick,onCancel){
  const choices=el('div',{class:'starter-choices'}),containers=[];
  for(const id of STARTER_IDS){const species=speciesById(id),model=el('div',{class:'model'});containers.push({species,container:model});choices.append(el('div',{class:'starter-choice'},el('div',{class:'starter-model'},model),button(species.name,'选择'+species.name,()=>onPick(id),{'data-starter':id}),el('small',{text:species.type})));}
  this.dialog('选择你的伙伴',choices,onCancel,'初始伙伴');return containers;
 }
 encounter(source,species,bag,selected,rules,partner,onAction){
  const model=super.encounter(source,species,bag,selected,rules,partner,action=>action==='attack'?this.showMoves(partner,onAction):onAction(action));
  this.attackAction.textContent='招式';if(partner)this.partnerHealth(this.state?.health?.[this.state.leader]);return model;
 }
 showMoves(partner,onAction){if(!partner)return;this.showBag(false);this.movesPanel?.remove();this.movesPanel=el('section',{class:'bag-panel move-panel frame','aria-label':'招式'},el('header',{},el('b',{text:partner.name}),button('返回','收起招式',()=>this.movesPanel.hidden=true)));
  for(const move of movesFor(partner.id))this.movesPanel.append(button(move.name,'使用'+move.name,()=>{this.movesPanel.hidden=true;onAction('move:'+move.id);},{class:'move-option','data-move':move.id,title:move.kind==='status'?statusName(move.status):'威力招式'}));this.controls.append(this.movesPanel);
 }
 partnerHealth(health){if(!this.allyStage)return;const name=this.allyStage.querySelector('.ally-name');if(!this.allyHealth){this.allyHealth=el('div',{class:'ally-health'});this.allyStage.append(this.allyHealth);}this.allyHealth.textContent='HP '+(health?.hp??100)+'/100'+(health?.status?' · '+statusName(health.status):'');if(name)name.title=this.allyHealth.textContent;}
 odds(rules,selected){super.odds(rules,selected);this.statusDisplay(rules);}
 statusDisplay(rules){if(!this.stage)return;if(!this.statusBadge){this.statusBadge=el('span',{class:'status-badge'});this.stage.querySelector('.nameplate')?.append(this.statusBadge);}this.statusBadge.hidden=!rules.status;this.statusBadge.textContent=statusName(rules.status);this.stage.dataset.condition=rules.status||'';if(rules.status&&this.sub)this.sub.textContent=statusName(rules.status)+' · 更容易捕获';}
 trainer(source,species,rules,partner,health,onAction){
  const model=this.encounter(source,species,{safari:0,great:0,ultra:0},'safari',rules,partner,onAction);this.stage.classList.add('visitor-stage');this.position(source.node);this.panel.classList.add('trainer-battle');this.panel.setAttribute('aria-label','探索员对战');this.panel.dataset.battle='trainer';this.bagPanel.remove();this.bagPanel=null;this.counter.remove();
  this.commands.replaceChildren(this.attackAction,button('认输','结束挑战',()=>onAction('run'),{class:'command','data-action':'run'}));
  this.panel.querySelector('.source-copy small').textContent='探索员挑战';this.partnerHealth(health);this.say('探索员 '+source.name+' 想要挑战！');return model;
 }
 battleHealth(battle){this.hp.style.width=(battle.enemy.hp/battle.enemy.maxHp*100)+'%';this.hpText.textContent=battle.enemy.hp+'/'+battle.enemy.maxHp;this.statusDisplay(battle.enemy);this.partnerHealth(battle.player);}
 battleResult(won,name){this.panel.dataset.status='trainer-finished';this.movesPanel?.remove();this.commands.replaceChildren(button('继续','继续冒险',()=>this.actions.next(),{class:'command'}),button(won?'徽章':'治疗',won?'查看徽章':'休整站',()=>won?this.actions.badges():this.actions.center(),{class:'command'}));this.say(won?'战胜了 '+name+'！':'伙伴倒下了。',won?'获得探索员徽章！':'到休整站恢复体力。');}
 badgeCollection(state){const body=el('div',{class:'badge-list'});for(const badge of state.badges||[])body.append(el('a',{class:'earned-badge',href:badge.url,target:'_blank',rel:'noopener noreferrer'},el('img',{src:asset('journey/badge.png'),alt:'胜利徽章'}),badge.avatar&&el('img',{class:'trainer-avatar',src:badge.avatar,alt:'',referrerpolicy:'no-referrer'}),el('span',{text:badge.name})));if(!body.childElementCount)body.append(el('p',{class:'empty',text:'挑战探索员，赢得第一枚徽章。'}));this.dialog('探索员徽章',body,()=>this.closeCollection(),'徽章');}
 center(state,onHeal){const balls=el('div',{class:'healing-team'});for(const record of roster(state).filter(r=>state.party.includes(r.id))){const health=state.health?.[record.id];balls.append(el('div',{class:'healing-slot'},el('img',{src:asset('sprites/field-capsule.png'),alt:speciesById(record.speciesId).name}),el('span',{text:speciesById(record.speciesId).name}),el('small',{text:'HP '+(health?.hp??100)+'/100'})));}
  const text=el('p',{class:'center-message',role:'status',text:'让伙伴休息一下吧。'}),heal=button('恢复体力','恢复全队体力',()=>onHeal({balls,text,heal}),{class:'heal-action'});
  this.dialog('休整站',el('div',{class:'center-content'},el('img',{class:'center-icon',src:asset('sprites/potion.png'),alt:''}),balls,text,heal),()=>this.closeCollection(),'休整站');return {balls,text,heal};
 }
}
