import {SPECIES,speciesById,effectiveness,hash,random,STATUS_TURNS,statusState,tickStatus} from './rules.js';

// Status durations are counted in the affected creature's actions.
const damage=(id,name,type)=>({id,name,type,kind:'damage'});
const condition=(id,name,type,status)=>({id,name,type,kind:'status',status});
const tackle=damage('roll','滚压','normal');
const scratch=damage('edge-drive','硬边突进','normal');
const quickAttack=damage('skip','侧门快闪','normal');
const catalogue={
 101:[damage('fold-bolt','折枝弹','grass'),condition('spore-veil','薄孢幕','grass','sleep')],
 102:[damage('kiln-heat','窑焰','fire'),scratch],
 103:[damage('tidal-press','潮压','water'),tackle],
 104:[tackle,damage('fiber-knot','纤结','bug')],
 105:[damage('crosswind','横风','flying'),quickAttack],
 106:[damage('post-pulse','脉冲信号','electric'),condition('standby-pulse','静止脉冲','electric','paralysis')],
 107:[damage('tuning-impact','音叉振击','fairy'),condition('hush-tone','缓拍','fairy','sleep')],
 108:[damage('tidal-press','潮压','water'),scratch],
 109:[damage('dark-hinge','暗面回旋','ghost'),condition('dim-light','暗光','psychic','sleep')],
 110:[damage('calibrate','浮标校准','normal'),tackle],
 111:[tackle,quickAttack],
 112:[damage('stone-stack','叠岩撞','normal'),condition('drift','云雾入眠','normal','sleep')],
};

export function movesFor(id){
 if(!speciesById(id))throw Error('未知棱镜生物');
 return catalogue[id].map(move=>({...move}));
}

function normalize(value){
 if(!speciesById(value?.speciesId))throw Error('未知棱镜生物');
 const maxHp=Number.isFinite(value.maxHp)&&value.maxHp>0?Math.floor(value.maxHp):100;
 const hp=Number.isFinite(value.hp)?Math.max(0,Math.min(maxHp,Math.floor(value.hp))):maxHp;
 return {...value,hp,maxHp,...statusState(value)};
}

export function combatant(speciesId,health={}){
 const value=typeof health==='number'?{hp:health}:health||{};
 return normalize({speciesId,hp:value.hp,maxHp:100,status:value.status,statusTurns:value.statusTurns});
}

export function useMove(attacker,defender,moveId,rng=random){
 const acting=normalize(attacker),target=normalize(defender);
 const move=movesFor(acting.speciesId).find(item=>item.id===moveId);
 if(!move)throw Error('这只棱镜生物不会这个招式');
 const multiplier=move.kind==='damage'?effectiveness(move.type,speciesById(target.speciesId).types):1;
 const result={attacker:acting,defender:target,damage:0,multiplier,move,blocked:null,statusApplied:null};
 if(acting.hp===0){result.blocked='fainted';return result;}
 if(target.hp===0){result.blocked='target-fainted';return result;}

 result.attacker=tickStatus(acting);
 if(acting.status==='sleep'||(acting.status==='paralysis'&&rng()<.25)){
  result.blocked=acting.status;return result;
 }
 if(move.kind==='status'){
  const types=speciesById(target.speciesId).types;
  if((move.id==='spore-veil'&&types.includes('grass'))||(move.id==='standby-pulse'&&types.includes('electric'))){
   result.blocked='immune';result.multiplier=0;return result;
  }
  if(target.status){result.blocked='already-status';return result;}
  result.defender={...target,status:move.status,statusTurns:STATUS_TURNS[move.status]};
  result.statusApplied=move.status;return result;
 }
 if(multiplier===0)result.blocked='immune';
 result.damage=move.id==='calibrate'?0:Math.min(target.hp,Math.round(24*multiplier));
 result.defender={...target,hp:target.hp-result.damage};
 return result;
}

export function trainerFor(source){
 const uid=String(source?.uid??source?.mid??'');
 if(!/^[1-9]\d*$/.test(uid))throw Error('请选择有效的 UP 主 UID');
 const seed=hash(uid);
 return {...combatant(SPECIES[seed%SPECIES.length].id),level:12+seed%4};
}

export function applyWildMove(encounter,partner,moveId,rng=random){
 const result=useMove(typeof partner==='number'?combatant(partner):partner,encounter,moveId,rng);
 // A newly applied condition gets its whole duration. Every later wild action,
 // including a failed repeat status move, spends one of its remaining turns.
 const next={...(result.statusApplied?result.defender:tickStatus(result.defender)),turns:(encounter.turns||0)+1};
 return {next,attacker:result.attacker,damage:result.damage,multiplier:result.multiplier,move:result.move.name,type:result.move.type,
  outcome:next.hp<=0?'fainted':result.statusApplied?'status':'damaged',statusApplied:result.statusApplied,blocked:result.blocked};
}
