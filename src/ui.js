import css from './ui.css';
import {SPECIES,speciesById,chances,BALLS,habitatFor} from './rules.js';
import {coverRect,cardStagePlacement} from './anchor.js';
import {roster} from './store.js';
export const asset=path=>chrome.runtime.getURL('assets/'+path.replace(/^fx\//,'fx-ready/'));
export function el(tag,props={},...children){const node=document.createElement(tag);for(const [key,value] of Object.entries(props)){if(key==='class')node.className=value;else if(key==='text')node.textContent=value;else if(key.startsWith('on'))node.addEventListener(key.slice(2),value);else node.setAttribute(key,value);}node.append(...children.filter(Boolean));return node;}
const portrait=id=>el('img',{src:asset('portraits/'+id+'.png'),alt:speciesById(id).name});
const button=(text,label,onclick,props={})=>el('button',{class:'small',text,'aria-label':label||text,onclick,...props});
export class UI{
 constructor(actions){
  this.actions=actions;this.host=el('div',{id:'bilimash-prism-creatures'});this.host.style.cssText='position:fixed;inset:0;z-index:2147483000;pointer-events:none;';
  this.root=this.host.attachShadow({mode:'open'});
  this.root.append(el('style',{text:css.replaceAll('__TITLE_BG__',asset('ui/prism-valley.png')).replaceAll('__ROCK_URL__',asset('fx/rocks.png'))}));
  this.start=button('开始探索','开始探索',()=>actions.toggle(),{class:'press-start'});
  this.title=el('section',{class:'title-card','aria-label':'宝可梦风精灵捕捉'},
   el('img',{class:'title-logo',src:asset('ui/prism-mark.png'),alt:''}),
   el('div',{class:'title-copy'},el('h2',{text:'宝可梦风精灵捕捉'}),el('p',{text:'在 B 站视频里寻找棱镜生物'})),this.start);
  this.menuButton=button('菜单','打开菜单',()=>this.toggleMenu(),{class:'menu-toggle','aria-expanded':'false'});
  this.menuButton.prepend(el('img',{src:asset('sprites/field-capsule.png'),alt:''}));
  this.dex=button('图鉴','图鉴 / 队伍',()=>{this.closeMenu();actions.collection();});
  this.restore=button('放回视频','放回视频',()=>{this.closeMenu();actions.restore();});this.restore.hidden=true;
  this.sound=button('声音 开','声音 开',()=>actions.audio());
  this.exit=button('退出游戏','退出游戏',()=>actions.toggle());
  this.menu=el('nav',{class:'game-menu frame','aria-label':'游戏菜单'},this.dex,button('队伍','查看队伍',()=>{this.collectionTab='party';this.closeMenu();actions.collection();}),this.restore,this.sound,this.exit);this.menu.hidden=true;
  this.dock=el('div',{class:'dock'},this.menuButton,this.menu);this.dock.hidden=true;
  this.guide=el('div',{class:'guide frame',role:'status'});this.guide.hidden=true;this.hover=el('div',{class:'habitat-hint'});this.hover.hidden=true;
  this.root.append(this.title,this.dock,this.guide,this.hover);document.documentElement.append(this.host);
 }
 toggleMenu(){this.menu.hidden=!this.menu.hidden;this.menuButton.setAttribute('aria-expanded',String(!this.menu.hidden));}
 closeMenu(){this.menu.hidden=true;this.menuButton.setAttribute('aria-expanded','false');}
 closeTransient(){if(this.bagPanel&&!this.bagPanel.hidden){this.showBag(false);return true;}if(!this.menu.hidden){this.closeMenu();return true;}return false;}
 setActive(active){this.title.hidden=active;this.dock.hidden=!active;this.guide.hidden=true;this.hover.hidden=true;this.closeMenu();this.active=active;}
 hint(text){clearTimeout(this.hintTimer);this.guide.textContent=text;this.guide.hidden=false;this.hintTimer=setTimeout(()=>{this.guide.hidden=true;},2800);}
 update(state){this.state=state;this.dex.textContent='图鉴 '+state.captures.length;this.dex.setAttribute('aria-label','图鉴 '+state.captures.length+' / 队伍');const enabled=state.sound&&state.music;this.sound.textContent='声音 '+(enabled?'开':'关');this.sound.setAttribute('aria-label',this.sound.textContent);this.sound.setAttribute('aria-pressed',String(enabled));}
 hiddenCount(count){this.restore.textContent='放回视频 '+count;this.restore.hidden=!count;}
 hoverCard(source,rules){if(!source){this.hover.hidden=true;return;}const r=source.node.getBoundingClientRect();this.hover.textContent=habitatFor(source).name+'  Lv.'+rules.level;Object.assign(this.hover.style,{left:r.left+'px',top:r.top-29+'px'});this.hover.hidden=false;}
 createStage(node,species,rules){
  this.sourceNode=node;this.model=el('div',{class:'model'});this.ball=el('img',{class:'ball',src:asset('sprites/field-capsule.png'),alt:'捕获匣'});
  this.moodIcon=el('img',{class:'mood-icon',alt:''});this.moodIcon.hidden=true;
  this.scene=el('div',{class:'stage-scene'},el('div',{class:'shadow'}),this.model,this.ball,this.moodIcon);
  const name=el('div',{class:'nameplate'},el('b',{text:species.name}),rules&&el('span',{class:'level',text:'Lv.'+rules.level}));
  if(rules){this.hp=el('i');this.hpText=el('span',{class:'hp-value'});name.append(el('div',{class:'hp-track'},el('em',{text:'HP'}),el('div',{},this.hp)),this.hpText);}
  this.stage=el('div',{class:'stage','aria-label':species.name},this.scene,name);this.marker=el('div',{class:'marker'});this.root.append(this.marker,this.stage);
  this.position(node);
 }
 createBattle(source,label,partner){
  const isVideo=Boolean(source.bvid),title=isVideo?source.title:source.name;
  const image=isVideo?source.cover:source.avatar;
  this.sourceLink=el('a',{class:'encounter-source',href:source.url||'#',target:'_blank',rel:'noopener noreferrer','aria-label':isVideo?'打开遭遇来源视频':'打开探索员主页'},
   image&&el('img',{src:image,alt:'',referrerpolicy:'no-referrer'}),
   el('span',{class:'source-copy'},el('small',{text:isVideo?'遭遇来源'+(source.uploader?' · '+source.uploader:''):'探索员'}),el('span',{text:title||'原视频',title:title||''})),
   el('span',{class:'source-open',text:isVideo?'打开视频':'打开主页'}));
  if(partner){
   this.allyModel=el('div',{class:'model'});
   this.allyStage=el('div',{class:'ally-stage','aria-label':'我方'+partner.name},el('div',{class:'ally-scene'},this.allyModel),el('small',{class:'ally-name',text:partner.name}));
  }
  this.locateSource=button('定位','定位遭遇来源',()=>this.locate(),{class:'locate-source'});
  this.controls=el('div',{class:'battle-controls'},el('div',{class:'dialogue frame'},this.message,this.sub,this.counter),el('div',{class:'command-frame frame'},this.commands),this.bagPanel);
  this.panel=el('section',{class:'battle','aria-label':label},this.allyStage,el('div',{class:'source-row'},this.sourceLink,this.locateSource),this.controls);
  this.root.append(this.panel);this.position(source.node);
 }
 encounter(source,species,bag,selected,rules,partner,onAction){
  this.clearEncounter();this.closeMenu();this.guide.hidden=this.hover.hidden=true;this.createStage(source.node,species,rules);
  this.message=el('div',{class:'message',role:'status','aria-live':'polite',text:'野生的'+species.name+'出现了！'});this.sub=el('div',{class:'submessage'});this.commands=el('div',{class:'commands'});
  const fire=(action,event)=>{const r=event.currentTarget.getBoundingClientRect();this.actionOrigin={x:r.left+r.width/2,y:r.top+r.height/2};this.showBag(false);onAction(action);};
  this.ballAction=button('投匣','投出捕获匣',e=>fire('ball',e),{class:'command','data-action':'ball'});
  this.ballAction.prepend(el('img',{src:asset('sprites/'+BALLS[selected].image+'.png'),alt:''}));
  this.attackAction=button(partner?partner.move:'招式','伙伴招式',e=>fire('attack',e),{class:'command','data-action':'attack'});if(!partner){this.attackAction.disabled=true;this.attackAction.dataset.unavailable='true';this.attackAction.title='先收录一只伙伴';}
  this.commands.append(this.ballAction,this.attackAction,button('背包','打开背包',()=>this.showBag(true),{class:'command','data-action':'bag'}),button('逃跑','离开遭遇',e=>fire('run',e),{class:'command','data-action':'run'}));
  this.bagBar=el('div',{class:'bag-bar'});for(const [key,b] of Object.entries(BALLS))this.bagBar.append(el('button',{class:'ball-option','data-ball':key,onclick:()=>this.actions.ball(key)},el('img',{src:asset('sprites/'+b.image+'.png'),alt:''}),el('span')));
  const bait=button('投诱饵','投出诱饵',e=>fire('bait',e),{class:'item-action','data-action':'bait',title:'不易逃走，但更难捕获；持续三次投匣'});bait.prepend(el('img',{src:asset('sprites/nutrient.png'),alt:''}));
  const rock=button('扔石头','扔出石头',e=>fire('rock',e),{class:'item-action','data-action':'rock',title:'更容易捕获，也更容易逃走'});rock.prepend(el('span',{class:'rock-icon'}));
  this.bagPanel=el('section',{class:'bag-panel frame','aria-label':'背包'},el('header',{},el('b',{text:'背包'}),button('返回','收起背包',()=>this.showBag(false))),this.bagBar,el('div',{class:'bag-items'},bait,rock),el('small',{class:'item-help',text:'诱饵：不易逃走，但更难捕获。'}));this.bagPanel.hidden=true;
  this.counter=el('span',{class:'ball-count'});
  this.createBattle(source,'棱镜生物捕捉',partner);
  this.setBag(bag,selected);this.odds(rules,selected);this.ballAction.focus({preventScroll:true});return this.model;
 }
 visitor(source,species,onGreet){
  this.clearEncounter();this.closeMenu();this.guide.hidden=this.hover.hidden=true;this.createStage(source.node,species);
  this.stage.classList.add('visitor-stage');this.message=el('div',{class:'message',role:'status',text:source.name+'的'+species.name});this.sub=el('div',{class:'submessage'});
  this.commands=el('div',{class:'visitor-commands'});
  this.greetButton=button('打个招呼','打个招呼',onGreet,{class:'command'});
  this.commands.append(this.greetButton,el('a',{class:'command',href:source.url,target:'_blank',rel:'noopener noreferrer',text:'打开主页'}),button('离开','离开拜访',()=>this.actions.next(),{class:'command'}));
  this.createBattle(source,'棱镜生物拜访');this.panel.classList.add('visitor-battle');return this.model;
 }
 position(node){
  if(!this.marker||this.panel?.dataset.status==='saved')return;
  const cover=coverRect(node),placement=cardStagePlacement(cover,{width:innerWidth,height:innerHeight});
  const visible=Boolean(placement?.visible);
  this.marker.hidden=this.stage.hidden=!visible;
  if(this.locateSource)this.locateSource.classList.toggle('offscreen',!visible);
  if(placement){
   if(this.panel){
    const side=cover.left+cover.width/2<innerWidth/2?'right':'left';
    this.panel.dataset.allySide=side;
    const space=side==='right'?innerWidth-Math.max(cover.right,placement.left+placement.width)-32:Math.min(cover.left,placement.left)-32;
    this.panel.style.maxWidth=innerWidth>600?Math.max(480,space)+'px':'';
   }
   Object.assign(this.marker.style,{left:cover.left+'px',top:cover.top+'px',width:cover.width+'px',height:cover.height+'px'});
   Object.assign(this.stage.style,{left:placement.left+'px',top:placement.top+'px',width:placement.width+'px',height:placement.height+'px'});
   this.scene.style.transform='scale('+placement.scale+')';
   const name=this.stage.querySelector('.nameplate');
   const nameBox={left:placement.left+(placement.width-name.offsetWidth)/2,right:placement.left+(placement.width+name.offsetWidth)/2,top:cover.bottom+5,bottom:cover.bottom+5+name.offsetHeight};
   const overlaps=r=>r&&nameBox.left<r.right&&nameBox.right>r.left&&nameBox.top<r.bottom&&nameBox.bottom>r.top;
   const obstructed=nameBox.bottom>innerHeight-8||overlaps(this.panel?.getBoundingClientRect())||overlaps(this.allyStage?.querySelector('.ally-name')?.getBoundingClientRect());
   name.style.top=obstructed&&placement.top-name.offsetHeight-8>=8?(-name.offsetHeight-8)+'px':'';
   const dx=this.lastPlacement?placement.left-this.lastPlacement.left:0,dy=this.lastPlacement?placement.top-this.lastPlacement.top:0;
   for(const effect of this.root.querySelectorAll('.effect')){
    effect.hidden=!visible;
    if(dx)effect.style.left=(parseFloat(effect.style.left||0)+dx)+'px';
    if(dy)effect.style.top=(parseFloat(effect.style.top||0)+dy)+'px';
   }
   this.lastPlacement=placement;
  }else for(const effect of this.root.querySelectorAll('.effect'))effect.hidden=true;
 }
 locate(){
  const cover=coverRect(this.sourceNode);if(!cover)return;
  const nameHeight=this.stage?.querySelector('.nameplate')?.offsetHeight||90;
  const targetBottom=Math.min(innerHeight*.55,Math.max(140,(this.panel?.getBoundingClientRect().top||innerHeight)-nameHeight-16));
  window.scrollBy({top:cover.bottom-targetBottom,behavior:'smooth'});
 }
 showBag(open){if(this.bagPanel)this.bagPanel.hidden=!open;}
 setBag(bag,selected){this.selected=selected;if(!this.bagBar)return;for(const btn of this.bagBar.children){const key=btn.dataset.ball;btn.setAttribute('aria-pressed',String(key===selected));btn.querySelector('span').textContent=BALLS[key].name+' ×'+bag[key];}this.counter.textContent=BALLS[selected].name+' ×'+bag[selected];this.ball.src=asset('sprites/'+BALLS[selected].image+'.png');this.ballAction.querySelector('img').src=this.ball.src;}
 busy(value){this.panel?.querySelectorAll('button').forEach(b=>b.disabled=value||b.dataset.unavailable==='true');}
 say(text,detail=''){if(!this.message)return;this.message.textContent=text;this.sub.textContent=detail;}
 odds(encounter,selected=this.selected){const p=chances(encounter,selected);this.hp.style.width=(100*encounter.hp/encounter.maxHp)+'%';this.hp.style.background=encounter.hp/encounter.maxHp<.25?'#e86652':encounter.hp/encounter.maxHp<.5?'#e7b536':'#61b95c';this.hpText.textContent=encounter.hp+'/'+encounter.maxHp;this.sub.textContent=encounter.mood==='eating'?'正在吃诱饵 · 不易逃走':encounter.mood==='angry'?'生气了 · 更容易捕获':'你打算怎么做？';this.sub.title='捕获 '+Math.round(p.catch*100)+'% · 失败后逃跑 '+Math.round(p.flee*100)+'%';this.moodIcon.hidden=!['eating','angry'].includes(encounter.mood);this.moodIcon.src=asset('fx/'+(encounter.mood==='angry'?'anger':'magenta_heart')+'.png');}
 saved(){this.panel.dataset.status='saved';this.marker?.remove();this.stage.hidden=true;if(this.allyStage)this.allyStage.hidden=true;this.locateSource.hidden=true;this.bagPanel.hidden=true;this.commands.replaceChildren(button('继续','继续寻找',()=>this.actions.next(),{class:'command'}),button('图鉴','打开图鉴',()=>this.actions.collection(),{class:'command'}));}
 retry(onRetry){this.commands.replaceChildren(button('重试','重试保存',onRetry,{class:'command'}),button('离开','离开遭遇',()=>this.actions.next(),{class:'command'}));}
 clearEncounter(){for(const n of [this.marker,this.stage,this.panel,this.allyStage])n?.remove();this.stage=this.panel=this.marker=this.allyStage=this.allyModel=this.bagPanel=this.controls=this.sourceLink=this.counter=this.locateSource=this.lastPlacement=null;this.root.querySelectorAll('.effect').forEach(n=>n.remove());}
 collection(state,tab=this.collectionTab||'all'){
  this.closeMenu();this.closeCollection();this.collectionTab=tab;this.previousFocus=this.root.activeElement||document.activeElement;const list=el('div',{class:'entries'}),records=roster(state);
  const tabs=el('nav',{class:'collection-tabs'});for(const [key,label] of [['all','全部收录'],['party','同行队伍'],['box','PC 存储盒'],['dex','关都图鉴']])tabs.append(el('button',{class:'small','aria-pressed':String(key===tab),text:label,onclick:()=>this.collection(state,key)}));
  const team=el('div',{class:'party-slots'});for(let i=0;i<6;i++){const record=records.find(c=>c.id===state.party[i]);team.append(el('div',{class:'party-slot '+(record?.id===state.leader?'leader':'')},record?portrait(record.speciesId):el('span',{text:'＋'}),el('small',{text:record?(record.id===state.leader?'★ 同行伙伴':speciesById(record.speciesId).name):'空位 '+(i+1)})));}
  if(tab==='dex'){for(const s of SPECIES){const count=records.filter(c=>c.speciesId===s.id).length;list.append(el('article',{class:'dex-entry '+(!count?'undiscovered':'')},portrait(s.id),el('b',{text:'#'+s.model+' '+(count?s.name:'未发现')}),el('small',{text:count?s.type+' · '+count+'只':'探索不同标题的视频'})));}}
  else for(const record of [...records].reverse()){const inParty=state.party.includes(record.id);if(tab==='party'&&!inParty||tab==='box'&&inParty)continue;const s=speciesById(record.speciesId),src=record.source;
   const buttons=el('div',{class:'entry-actions'},el('button',{class:'small',text:inParty?'存入盒子':'加入队伍',onclick:()=>this.actions.party(record.id,inParty?'remove':'add')}));
   if(inParty)buttons.append(el('button',{class:'small',text:state.leader===record.id?'★ 同行中':'设为伙伴',onclick:()=>this.actions.party(record.id,'leader')}));
   if(src)buttons.append(el('button',{class:'small',text:'放回页面',onclick:()=>this.actions.restore(src.bvid)}));
   list.append(el('article',{class:'entry','data-capture':record.id,'data-origin':src?'video':'starter'},portrait(s.id),el('div',{class:'entry-info'},el('b',{text:s.name}),el('small',{text:' '+(inParty?'队伍':'收纳册')+' · HP '+(state.health?.[record.id]?.hp??100)+'/100'}),src?el('div',{class:'entry-source'},src.cover&&el('img',{src:src.cover,alt:'原视频封面',referrerpolicy:'no-referrer'}),el('div',{},el('div',{class:'video',text:src.title,title:src.title}),el('small',{text:(src.uploader||'原视频')+' · '+new Date(record.caughtAt).toLocaleDateString()}))):el('p',{text:'最初的伙伴'}),buttons,src&&el('a',{href:src.url,target:'_blank',rel:'noopener noreferrer',text:'打开原视频'}))));
  }
  if(!list.childElementCount)list.append(el('div',{class:'empty',text:tab==='box'?'盒子是空的。':'还没有遇见伙伴。'}));
  const close=el('button',{class:'small','aria-label':'关闭图鉴',text:'关闭',onclick:()=>this.closeCollection()});this.sheetStatus=el('p',{class:'sheet-status',role:'status'});
  this.sheet=el('div',{class:'sheet-wrap'},el('section',{class:'sheet',role:'dialog','aria-modal':'true','aria-label':'冒险图鉴'},el('header',{class:'sheet-head'},el('div',{},el('h2',{text:'棱镜图鉴'}),el('p',{text:state.captures.length+' 次收录 · '+new Set(records.map(c=>c.speciesId)).size+' / 12 种 · '+state.party.length+' / 6 同行'})),close),team,tabs,this.sheetStatus,list,el('footer',{class:'sheet-footer'},el('button',{class:'small',text:'导出本页记录',onclick:()=>this.actions.export(state)}))));
  this.sheet.addEventListener('click',e=>{if(e.target===this.sheet)this.closeCollection();});this.sheet.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const nodes=[...this.sheet.querySelectorAll('button:not(:disabled),a[href]')],i=nodes.indexOf(this.root.activeElement);if(e.shiftKey&&i===0){e.preventDefault();nodes.at(-1).focus();}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus();}});
  this.root.append(this.sheet);close.focus();
 }
 closeCollection(){this.sheet?.remove();this.sheet=null;this.previousFocus?.isConnected&&this.previousFocus.focus?.({preventScroll:true});}
 destroy(){clearTimeout(this.hintTimer);this.closeCollection();this.clearEncounter();this.host.remove();}
}
