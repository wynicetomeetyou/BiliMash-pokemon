import {describeCard,sameCard,sourceOnly,isEditable,CARD_SELECTOR} from './adapter.js';
import {speciesFor,speciesById,encounterFor,decide,BALLS,hash,SPECIES} from './rules.js';
import {el,asset} from './ui.js';
import {JourneyUI as UI} from './journey-ui.js';
import {Journey} from './journey.js';
import {Habitats} from './habitats.js';
import {roster} from './store.js';
import {applyWildMove,combatant,trainerFor} from './battle.js';
import {PageWorld,describeVisitor} from './page-world.js';
import {PrismRenderer,Sound} from './renderer.js';
import {CardLedger} from './cards.js';
import {delay,animate,toss,moveEffect,collectVideo,statusEffect} from './effects.js';
import {rpc,resetSession} from './bridge.js';

const namespace='bilimash-prism-creatures';
const supported=()=>{const path=location.pathname.replace(/^\/zh-Hans(?=\/|$)/,'')||'/';return location.hostname==='www.bilibili.com'&&['/','/index.html'].includes(path)||location.hostname==='search.bilibili.com'&&['/all','/video','/upuser','/'].includes(path);};
const initialState=()=>({revision:-1,captures:[],party:[],leader:null,research:{},starter:null,health:{},badges:[],sound:true,music:true});
let ui,habitats,centerEntry,lastDecorated=0,active=false,current=null,visitor=null,tracking=0,berry=null,bannerGift=false,visits=new Set(),state=initialState(),bag={},selected='safari',previousFocus,collectionRevision=0;
const sound=new Sound(),ledger=new CardLedger(),world=new PageWorld();
const journey=new Journey({ui:()=>ui,state:()=>state,refresh,rpc,sound,active:()=>active&&supported(),next,stop});
function refresh(nextState){if(nextState.revision<state.revision)return;state=nextState;sound.enabled=state.sound;sound.musicEnabled=state.music;if(!state.music)sound.stopMusic();ui?.update(state);}
function cancelEncounter(){collectionRevision++;journey.cancel();const encounter=current;current=null;if(encounter){encounter.abort.abort();encounter.renderer.dispose();encounter.ally?.dispose();}visitor?.abort.abort();visitor?.renderer.dispose();visitor=null;sound.stop();ui?.clearEncounter();}
function stop(){active=false;cancelAnimationFrame(tracking);tracking=0;cancelEncounter();journey.clear();habitats?.clear();centerEntry?.remove();centerEntry=null;ledger.restoreAll();pageObserver.disconnect();berry?.remove();berry=null;world.disable();ui?.hiddenCount(0);ui?.closeCollection();ui?.setActive(false);previousFocus?.isConnected&&previousFocus.focus?.({preventScroll:true});}
function resetProgress(){stop();visits=new Set();bannerGift=false;resetSession();state=initialState();ui?.update(state);rpc('get').then(refresh).catch(()=>{});}
function next(){cancelEncounter();if(active)sound.music('field');}
function toggle(){if(active){stop();return;}if(document.fullscreenElement||!supported())return;if(state.version!==2){ui.hint('本页进度正在准备，请稍后重试。');return;}collectionRevision++;previousFocus=document.activeElement;active=true;bag=Object.fromEntries(Object.entries(BALLS).map(([k,v])=>[k,v.initial]));selected='safari';ui.closeCollection();ui.setActive(true);world.enable({backgroundURL:asset('ui/prism-valley.png')});sound.music('field');if(!state.starter)journey.chooseStarter();track();pageObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});}
function exportState(data){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='BiliMash-Prism-creatures-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function collection(){cancelEncounter();if(active)sound.music('field');ui?.hoverCard(null);const request=++collectionRevision,view=ui;try{const nextState=await rpc('get');if(request!==collectionRevision||view!==ui)return;refresh(nextState);ui?.collection(state);}catch(error){if(request===collectionRevision&&view===ui)ui?.hint('图鉴读取失败：'+error.message);}}
async function party(id,operation){const request=collectionRevision,view=ui;try{refresh(await rpc('party',{id,operation}));if(request===collectionRevision&&view===ui&&ui.sheet)ui.collection(state);}catch(error){if(error.name!=='AbortError'&&ui?.sheetStatus)ui.sheetStatus.textContent=error.message;}}
function restore(bvid){if(bvid)ledger.restore(bvid);else ledger.restoreAll();ui?.hiddenCount(ledger.count);check();if(ui?.sheetStatus)ui.sheetStatus.textContent='视频已放回。';else ui?.hint('收纳的视频已放回当前页面。');}
async function toggleAudio(){try{const value=!(state.sound&&state.music);refresh(await rpc('sound',{value}));refresh(await rpc('music',{value}));if(!value)sound.stop();else if(active)sound.music(current||journey.combat?'battle':'field');}catch(error){if(error.name!=='AbortError')ui?.hint(error.message);}}
function selectBall(key){if(!BALLS[key]||!current||current.busy||current.terminal)return;selected=key;ui.setBag(bag,selected);ui.odds(current.rules,selected);}
function mount(){if(!supported()||ui)return;ui=new UI({toggle,collection,audio:toggleAudio,next,party,restore,ball:selectBall,export:exportState,center:()=>journey.showCenter(),badges:()=>journey.showBadges()});habitats=new Habitats(ui.root,{asset});ui.update(state);rpc('get').then(refresh).catch(error=>{if(error.name!=='AbortError')ui?.hint('本页进度读取失败：'+error.message);});}
function valid(encounter){return current===encounter&&!encounter.abort.signal.aborted&&sameCard(encounter.source.node,encounter.source)&&supported();}
function check(){if(!active)return;world.reconcile();ledger.reconcile();ui?.hiddenCount(ledger.count);if(current&&!sameCard(current.source.node,current.source)){next();}if(visitor&&describeVisitor(visitor.source.node)?.id!==visitor.source.id)next();}
function track(){if(!active)return;if(current)ui.position(current.source.node);else if(visitor)ui.position(visitor.source.node);journey.track();positionBerry();positionCenter();const now=performance.now();if(now-lastDecorated>180){lastDecorated=now;if(current||visitor||journey.blocked||ui.sheet||!state.starter)habitats.clear();else habitats.update([...document.querySelectorAll(CARD_SELECTOR)].map(node=>describeCard(node)).filter(Boolean));journey.drawBadges();}tracking=requestAnimationFrame(track);}
function positionCenter(){const banner=world.banner;if(!banner||!state.starter){centerEntry?.remove();centerEntry=null;return;}if(!centerEntry){centerEntry=el('button',{class:'center-entry','aria-label':'进入休整站',title:'休整站',onclick:()=>journey.showCenter()},el('img',{src:asset('sprites/potion.png'),alt:''}));ui.root.append(centerEntry);}const r=banner.getBoundingClientRect();centerEntry.hidden=r.bottom<80||r.top>innerHeight||journey.picking;centerEntry.style.left=Math.max(r.left+8,r.right-320)+'px';centerEntry.style.top=r.bottom-58+'px';}
function positionBerry(){const banner=world.banner;if(!banner||bannerGift){berry?.remove();berry=null;return;}if(!berry){berry=el('button',{class:'banner-berry','aria-label':'拾取补给',title:'拾取补给',onclick:()=>{if(bannerGift)return;bannerGift=true;bag.great++;sound.play('item_fanfare');berry?.remove();berry=null;ui.hint('获得流明匣 ×1！');if(current&&!current.terminal)ui.setBag(bag,selected);}},el('img',{src:asset('sprites/lumen-capsule.png'),alt:''}));ui.root.append(berry);}const r=banner.getBoundingClientRect();berry.hidden=r.bottom<80||r.top>innerHeight;berry.style.left=Math.max(r.left+8,r.right-250)+'px';berry.style.top=r.bottom-64+'px';}
let positionPending=false;const reposition=()=>{if(positionPending||!active)return;positionPending=true;requestAnimationFrame(()=>{positionPending=false;check();});};
const pageObserver=new MutationObserver(reposition);
function begin(source){if(current||visitor||journey.blocked||!active||ui.sheet||!state.starter)return;collectionRevision++;habitats.clear();const species=speciesFor(source),rules=encounterFor(source),partnerRecord=roster(state).find(c=>c.id===state.leader),partner=partnerRecord&&state.health[partnerRecord.id]?.hp>0&&speciesById(partnerRecord.speciesId);
 const container=ui.encounter(source,species,bag,selected,rules,partner,act);
 const encounter={id:crypto.randomUUID(),species,source,rules,partner,partnerId:partnerRecord?.id,abort:new AbortController(),busy:true};
 encounter.renderer=new PrismRenderer(container,species);if(partner&&ui.allyModel)encounter.ally=new PrismRenderer(ui.allyModel,partner);current=encounter;ui.busy(true);ui.say('野生的'+species.name+'出现了！');sound.music('battle');
 Promise.all([encounter.renderer.ready,encounter.ally?.ready]).then(()=>{if(!valid(encounter))return;encounter.busy=false;ui.busy(false);ui.odds(encounter.rules);sound.cry(species.id);sound.music('battle');});
}
function beginVisitor(source){
 if(current||visitor||journey.blocked||!active||ui.sheet||!state.starter)return;habitats.clear();
 const species=speciesById(trainerFor(source).speciesId),guest={source,species,abort:new AbortController(),busy:true};
 const container=ui.visitor(source,species,async()=>{
  if(visitor!==guest||guest.busy)return;
  guest.busy=true;ui.greetButton.disabled=true;
  try{
   guest.renderer.action('happy');sound.cry(species.id);
   await delay(600,guest.abort.signal);
   if(visitor!==guest)return;
   if(visits.has(source.id))ui.say(species.name+'开心地回应了你！','这位探索员已经送过礼物了。');
   else{visits.add(source.id);bag.great++;sound.play('item_fanfare');ui.say('收到流明匣 ×1！',source.name+'的见面礼。');}
  }catch(error){if(error.name!=='AbortError')ui.hint(error.message);}
  finally{guest.busy=false;if(visitor===guest){guest.renderer.action('idle');ui.greetButton.disabled=false;}}
 });
 const challenge=el('button',{class:'command','aria-label':'挑战探索员',text:'挑战',onclick:()=>{if(visitor===guest&&!guest.busy)journey.startTrainer(source);}});ui.commands.insertBefore(challenge,ui.greetButton.nextSibling);
 guest.renderer=new PrismRenderer(container,species);visitor=guest;ui.busy(true);sound.music('field');
 guest.renderer.ready.then(()=>{if(visitor!==guest||guest.abort.signal.aborted)return;guest.busy=false;ui.busy(false);sound.cry(species.id);});
}

async function save(encounter){if(!valid(encounter))return;encounter.busy=true;ui.busy(true);
 try{
  const saved=await rpc('capture',{record:{id:encounter.id,speciesId:encounter.species.id,caughtAt:encounter.caughtAt,source:sourceOnly(encounter.source)}});refresh(saved);
  if(!valid(encounter))return;encounter.terminal=true;
  if(saved.award){bag.great+=saved.award.great;bag.ultra+=saved.award.ultra;sound.play('item_fanfare');}
  ui.say('收录了'+encounter.species.name+'！');
  await collectVideo(ui,encounter.source,encounter.abort.signal);if(!valid(encounter))return;
  ledger.hide(encounter.source);ui.hiddenCount(ledger.count);ui.saved();
  ui.say('收录了'+encounter.species.name+'！',(state.party.includes(encounter.id)?'加入了同行队伍。':'送入了 收纳册。')+(saved.award?' 获得'+(saved.award.ultra?'全谱匣':'流明匣')+'！':''));
 }catch(error){if(error.name==='AbortError'||current!==encounter)return;ui.say('捕获成功，但本页记录未更新',error.message);ui.retry(()=>save(encounter));}
 finally{if(current===encounter)encounter.busy=false;}
}
async function act(action){const encounter=current;if(!encounter||encounter.busy||encounter.terminal||!valid(encounter))return;
 if(action==='run'){next();return;}if(action==='team'){collection();return;}
 if(action==='ball'&&!bag[selected]){ui.say(BALLS[selected].name+'用完了。','换一种捕获匣，或退出后开始新一轮补给。');return;}
 const isMove=action.startsWith('move:');if(isMove&&!encounter.partner)return;
 encounter.busy=true;ui.busy(true);const signal=encounter.abort.signal;
 try{
  let result;
  if(isMove){
   result=applyWildMove(encounter.rules,combatant(encounter.partner.id,state.health[encounter.partnerId]),action.slice(5));ui.say(encounter.partner.name+'使出了'+result.move+'！','');
   sound.cry(encounter.partner.id);
   if(result.blocked){ui.say(result.blocked==='sleep'?'伙伴还在睡觉。':result.blocked==='paralysis'?'伙伴麻痹，无法行动！':'没有效果。');await delay(700,signal);}
   else if(result.statusApplied)await statusEffect(ui,result.statusApplied,encounter.renderer,sound,signal);
   else await moveEffect(ui,result,encounter.renderer,encounter.ally,sound,signal);
   if(!valid(encounter))return;refresh(await rpc('health',{id:encounter.partnerId,health:result.attacker}));if(!valid(encounter))return;encounter.rules=result.next;ui.odds(encounter.rules);ui.partnerHealth(result.attacker);
   if(!result.blocked)ui.say(result.statusApplied?encounter.species.name+(result.statusApplied==='sleep'?'睡着了！':'麻痹了！'):result.damage?encounter.species.name+'受到了 '+result.damage+' 点伤害！':encounter.partner.id===110?'但是，什么都没有发生！':'没有效果！',result.statusApplied?'更容易捕获。':result.multiplier>1?'效果绝佳！':result.multiplier<1?'效果不太好…':'');
   if(result.outcome==='fainted'){sound.play('faint');ui.say(encounter.species.name+'倒下了！','');await animate(ui.model,[{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(90px) scale(.4)'}],{duration:650},signal);ui.model.style.opacity='0';await delay(1400,signal);if(current===encounter)next();return;}
  }else{
   result=decide(encounter.rules,action,undefined,selected);encounter.rules=result.next;
   if(action==='ball'){
    bag[selected]--;ui.setBag(bag,selected);ui.say('去吧，'+BALLS[selected].name+'！');sound.play('capsule_throw');
    await animate(ui.ball,[{opacity:0,transform:'translate(-170px,180px) scale(1.5) rotate(-150deg)'},{opacity:1,transform:'translate(-65px,-100px) scale(.85) rotate(80deg)',offset:.55},{opacity:1,transform:'translate(0,-80px) scale(.85) rotate(240deg)'}],{duration:650,easing:'ease-out'},signal);
    ui.ball.style.opacity='1';sound.play('capsule_rel');await animate(ui.model,[{opacity:1,transform:'scale(1)'},{opacity:.2,filter:'brightness(3)',transform:'scale(.03)'}],{duration:350,easing:'ease-in'},signal);ui.model.style.opacity='0';
    await animate(ui.ball,[{transform:'translateY(-80px)'},{transform:'translateY(0)'}],{duration:350,easing:'ease-in'},signal);sound.play('capsule_bounce_1');ui.say('……','捕获匣在摇晃。');await delay(400,signal);
    for(let i=0;i<result.shakes;i++){sound.play('capsule_move');await animate(ui.ball,[{transform:'rotate(0deg)'},{transform:'rotate(-22deg) translateX(-6px)'},{transform:'rotate(22deg) translateX(6px)'},{transform:'rotate(0deg)'}],{duration:420,easing:'ease-in-out'},signal);await delay(300,signal);}
    if(!valid(encounter)){next();return;}
    if(result.outcome==='caught'){sound.play('capsule_catch');ui.ball.style.filter='drop-shadow(0 0 18px #f7d86a)';encounter.caughtAt=Date.now();await save(encounter);return;}
    sound.play('capsule_rel');ui.ball.style.opacity='0';ui.model.style.opacity='1';ui.say('哎呀！它挣脱了！');
    await animate(ui.model,[{opacity:0,transform:'scale(.2)'},{opacity:1,transform:'scale(1)'}],{duration:300,easing:'ease-out'},signal);
   }else{
    ui.say(action==='bait'?'投出了一份树果诱饵！':'扔出了一块石头！');
    await toss(ui,action,encounter.renderer,sound,signal);
    ui.say(action==='bait'?encounter.species.name+'正在吃诱饵。':encounter.species.name+'生气了！');
   }
   if(result.outcome==='fled'){ui.say(encounter.species.name+'逃走了！','');sound.play('flee');encounter.renderer.action('run');await animate(ui.model,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(140px)'}],{duration:600,easing:'ease-in'},signal);ui.model.style.opacity='0';await delay(1200,signal);if(current===encounter)next();return;}
  }
  if(valid(encounter)){if(!isMove)ui.odds(encounter.rules);ui.busy(false);encounter.busy=false;}
 }catch(error){if(error.name==='AbortError')return;if(current===encounter){ui.say('这次操作没有完成。',error.message);ui.busy(false);encounter.busy=false;}}
}
document.addEventListener('click',event=>{
 if(!active||current||visitor||journey.blocked||ui?.sheet||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.composedPath().includes(ui?.host))return;
 const up=describeVisitor(event.target),source=up||describeCard(event.target);if(!source)return;event.preventDefault();event.stopImmediatePropagation();if(up)beginVisitor(up);else begin(source);
},true);
document.addEventListener('pointerover',event=>{if(!active||current||visitor||journey.blocked||ui?.sheet)return;const source=describeCard(event.target);ui?.hoverCard(source,source?encounterFor(source):null);},true);
document.addEventListener('keydown',event=>{if(event.key!=='Escape'||event.isComposing)return;if(journey.picking){stop();event.preventDefault();return;}if(ui?.sheet){collectionRevision++;ui.closeCollection();event.preventDefault();return;}if(isEditable(event.target))return;if(ui?.closeTransient()){event.preventDefault();return;}collectionRevision++;if(active){stop();event.preventDefault();}},true);
window.addEventListener('scroll',()=>{ui?.hoverCard(null);reposition();},true);window.addEventListener('resize',reposition);
document.addEventListener('visibilitychange',()=>{if(document.hidden){sound.stop();if(current||visitor||journey.combat||journey.healing){next();ui?.closeCollection();}}else if(active)sound.music('field');});
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){stop();if(ui)ui.host.hidden=true;}else if(ui)ui.host.hidden=false;});
window.addEventListener('pagehide',resetProgress);
setInterval(()=>{if(!supported()&&ui){resetProgress();ui.destroy();ui=null;}else mount();},1000);
chrome.runtime.onMessage.addListener((message,_sender,reply)=>{if(message?.namespace!==namespace||message.action!=='toggle-ui')return;if(supported()){mount();toggle();reply({ok:true});}else reply({ok:false,error:'请打开B站首页或视频搜索页'});});
mount();
