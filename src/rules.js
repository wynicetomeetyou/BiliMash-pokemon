const specimens=[
 [101,'纸冠菌','生长 / 孢雾',['grass','poison'],'折枝弹',.56,.12],
 [102,'烧瓷炉','热流',['fire'],'窑焰',.49,.16],
 [103,'湾蓝走梭','潮汐',['water'],'潮压',.53,.14],
 [104,'线轴节节','纤维',['bug'],'滚压',.73,.11],
 [105,'折云帆','风场',['flying'],'横风',.63,.18],
 [106,'静电邮差','电荷',['electric'],'脉冲信号',.47,.19],
 [107,'回音风铃','回声',['fairy'],'音叉振击',.60,.13],
 [108,'澄沫壶','潮汐',['water'],'潮压',.57,.15],
 [109,'夜铰链','暗相 / 孢雾',['ghost','poison'],'暗面回旋',.34,.21],
 [110,'漂点锚','潮汐',['water'],'浮标校准',.79,.09],
 [111,'砂陶驿','砂陶',['normal'],'滚压',.44,.16],
 [112,'堆云砾','砂陶',['normal'],'叠岩撞',.35,.09],
];
export const SPECIES=specimens.map(([id,name,type,types,move,catchRate,fleeRate])=>({id,name,type,types,move,catchRate,fleeRate,model:String(id)}));
export const STARTER_IDS=Object.freeze([101,102,103]);
export const BALLS={safari:{name:'随行匣',image:'field-capsule',multiplier:1,initial:30},great:{name:'流明匣',image:'lumen-capsule',multiplier:1.5,initial:5},ultra:{name:'全谱匣',image:'spectrum-capsule',multiplier:2,initial:2}};
export const speciesById=id=>SPECIES.find(p=>p.id===id);
export function hash(text=''){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
const habitats=[
 [/电|雷|充电|数码|科技|电脑|AI/i,'电荷坡',[106]],
 [/火|烧|烤|辣|热/,'旧窑坡',[102]],
 [/草|植物|花|种植|森林|田园|园艺/,'孢纸苔台',[101]],
 [/虫|昆虫|毛毛/,'编织巷',[104]],
 [/鬼|恐怖|灵异|惊悚|万圣/,'背光狭谷',[109]],
 [/歌|唱|音乐|演奏|翻唱|舞/,'回音桥',[107]],
 [/鸭|呆|懵/,'澄沫池',[108]],
 [/龟|海|泳|水族/,'玻璃浅湾',[103]],
 [/鱼|钓|摸鱼/,'浮标渡口',[110]],
 [/睡|吃播|大胃|饭|美食|懒/,'碎砾丘',[112]],
 [/宠|猫|狗|可爱|萌/,'陶瓦驿道',[111]],
 [/鸟|飞|旅行|航|天空/,'掠风台',[105]],
];
export function habitatFor(source){const match=habitats.find(([re])=>re.test(source.title||''));return match?{name:match[1],ids:match[2]}:{name:'未测观测区',ids:SPECIES.map(s=>s.id)};}
export function speciesFor(source){const area=habitatFor(source);return speciesById(area.ids[hash(source.bvid)%area.ids.length]);}
export function encounterFor(source){const species=speciesFor(source),duration=Math.max(0,source.durationSeconds||0);const level=Math.min(30,5+Math.floor(Math.log2(1+duration/30)*3)+hash(source.bvid)%3),maxHp=35+level*3;return {speciesId:species.id,level,maxHp,hp:maxHp,mood:'watching',moodTurns:0,turns:0,status:null,statusTurns:0};}
export const STATUS_TURNS=Object.freeze({sleep:2,paralysis:3});
export function statusState(value={}){
 const duration=Object.hasOwn(STATUS_TURNS,value.status)?STATUS_TURNS[value.status]:0,remaining=value.statusTurns??duration;
 const statusTurns=duration&&Number.isFinite(remaining)?Math.max(0,Math.min(duration,Math.floor(remaining))):0;
 return {status:statusTurns?value.status:null,statusTurns};
}
export function tickStatus(value){const condition=statusState(value);return {...value,...statusState({...condition,statusTurns:condition.statusTurns-1})};}
export function chances(encounter,ball='safari'){
 const species=speciesById(encounter.speciesId);if(!species)throw Error('未知棱镜生物');
 const mood=encounter.mood==='eating'?.5:encounter.mood==='angry'?1.6:1;
 const health=encounter.maxHp?1+(1-encounter.hp/encounter.maxHp)*.85:1;
 const level=encounter.level?Math.max(.7,1-(encounter.level-5)*.012):1;
 const condition=statusState(encounter).status,status=condition==='sleep'?1.7:condition==='paralysis'?1.35:1;
 return {catch:Math.min(.92,species.catchRate*mood*health*level*status*(BALLS[ball]?.multiplier||1)),flee:Math.min(.65,species.fleeRate*mood)};
}
export function random(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}
export function decide(encounter,action,rng=random,ball='safari'){
 if(!['ball','bait','rock','run'].includes(action))throw Error('未知操作');
 const next={...tickStatus(encounter),turns:(encounter.turns||0)+1};if(action==='run')return {outcome:'ran',next,shakes:0};
 if(action==='bait'||action==='rock'){next.mood=action==='bait'?'eating':'angry';next.moodTurns=3;return {outcome:rng()<chances(next).flee?'fled':action,next,shakes:0};}
 const odds=chances(encounter,ball),roll=rng(),caught=roll<odds.catch;
 if(next.moodTurns>0&&--next.moodTurns===0)next.mood='watching';
 return {outcome:caught?'caught':rng()<odds.flee?'fled':'escaped',next,shakes:caught?3:Math.min(2,Math.floor((1-roll)/(1-odds.catch)*3))};
}
const chart={normal:{ghost:0},fire:{grass:2,bug:2,fire:.5,water:.5},water:{fire:2,water:.5,grass:.5},grass:{water:2,grass:.5,fire:.5,poison:.5,bug:.5,flying:.5},electric:{water:2,flying:2,electric:.5,grass:.5},flying:{grass:2,bug:2,electric:.5},ghost:{ghost:2,normal:0},bug:{grass:2,fire:.5,poison:.5,flying:.5,ghost:.5,fairy:.5}};
export function effectiveness(type,types){return types.reduce((n,t)=>n*(chart[type]?.[t]??1),1);}
export function attack(encounter,partnerId){
 const partner=speciesById(partnerId),target=speciesById(encounter.speciesId);if(!partner||!target)throw Error('请选择有效伙伴');
 const moveType=[104,110,111,112].includes(partnerId)?'normal':partner.types[0];
 const multiplier=effectiveness(moveType,target.types),damage=partnerId===110?0:Math.min(encounter.hp,Math.round(24*multiplier));
 const next={...tickStatus(encounter),hp:Math.max(0,encounter.hp-damage),turns:(encounter.turns||0)+1};
 return {next,damage,multiplier,move:partner.move,type:moveType,outcome:next.hp<=0?'fainted':'damaged'};
}
