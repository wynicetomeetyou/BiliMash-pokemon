import {canonicalVideo,safeImage} from './adapter.js';
import {STARTER_IDS,speciesById} from './rules.js';
const KEY='bilimashPrismPage';
const fresh=()=>({version:2,revision:0,starter:null,captures:[],party:[],leader:null,health:{},badges:[],research:{},sound:true,music:true});
const statusNames=['sleep','paralysis'],badgeLimit=500;
const healthy=()=>({hp:100,maxHp:100,status:null,statusTurns:0});
const clamp=(value,max)=>Math.max(0,Math.min(max,value));
export function roster(state){return [...(state.starter?[state.starter]:[]),...state.captures];}
function cleanStarter(record){
 if(!STARTER_IDS.includes(record?.speciesId))return null;
 return {id:'starter',speciesId:record.speciesId,origin:'starter',...(Number.isFinite(record.caughtAt)?{caughtAt:record.caughtAt}:{})};
}
function cleanHealth(value){
 const status=statusNames.includes(value?.status)?value.status:null;
 const statusTurns=status?clamp(Math.floor(Number.isFinite(value?.statusTurns)?value.statusTurns:1),10):0;
 return {hp:Number.isFinite(value?.hp)?clamp(value.hp,100):100,maxHp:100,status:statusTurns?status:null,statusTurns};
}
function changedHealth(previous,value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('健康状态无效');
 for(const key of ['hp','statusTurns'])if(Object.hasOwn(value,key)&&!Number.isFinite(value[key]))throw Error('健康数值无效');
 if(Object.hasOwn(value,'status')&&value.status!==null&&!statusNames.includes(value.status))throw Error('异常状态无效');
 const next={...previous,...value};
 if(Object.hasOwn(value,'status')&&value.status!==previous.status&&!Object.hasOwn(value,'statusTurns'))next.statusTurns=value.status===null?0:1;
 return cleanHealth(next);
}
function cleanBadge(record){
 const {uid,name,url,avatar}=record||{};
 if(typeof uid!=='string'||!/^\d{1,20}$/.test(uid)||typeof name!=='string'||!name.trim()||typeof url!=='string')throw Error('探索员徽章来源无效');
 let parsed;try{parsed=new URL(url);}catch{throw Error('探索员徽章来源无效');}
 const path=parsed.pathname.match(/^\/(?:zh-Hans\/)?(\d+)\/?$/);
 if(parsed.protocol!=='https:'||parsed.hostname!=='space.bilibili.com'||parsed.username||parsed.password||parsed.port||path?.[1]!==uid)throw Error('探索员徽章来源无效');
 return {uid,name:name.trim().slice(0,200),url:`https://space.bilibili.com/${uid}`,avatar:safeImage(avatar)};
}
function cleanBadges(records){
 const badges=[],seen=new Set();
 for(const record of Array.isArray(records)?records:[]){
  let badge;try{badge=cleanBadge(record);}catch{continue;}
  if(seen.has(badge.uid))continue;seen.add(badge.uid);badges.push(badge);if(badges.length===badgeLimit)break;
 }
 return badges;
}
function cleanRecord(record){
 const src=record?.source,video=canonicalVideo(src?.url);
 if(!video||video.bvid!==src?.bvid||!speciesById(record.speciesId)||typeof record.id!=='string'||record.id.length>100||!record.id||record.id==='starter'||!Number.isFinite(record.caughtAt))throw Error('捕捉记录无效');
 const str=(v,max=1000)=>typeof v==='string'?v.slice(0,max):'';
 return {id:record.id,speciesId:record.speciesId,caughtAt:record.caughtAt,source:{...video,title:str(src.title),uploader:str(src.uploader,200),mid:/^\d+$/.test(src.mid)?src.mid:'',cover:safeImage(src.cover),avatar:safeImage(src.avatar),durationSeconds:Math.max(0,Math.min(864000,Number(src.durationSeconds)||0)),originPage:src.originPage?.startsWith('https://search.bilibili.com/')?'https://search.bilibili.com/':'https://www.bilibili.com/'}};
}
function research(captures){const result={};for(const {source} of captures){if(!source.mid)continue;const item=result[source.mid]||={videos:[],uploader:source.uploader};if(!item.videos.includes(source.bvid))item.videos.push(source.bvid);}return result;}
export function createStore(io){
 let queue=Promise.resolve();
 async function read(){const raw=(await io.get(KEY))[KEY];if(!raw)return fresh();
  if(![1,2].includes(raw.version)||!Array.isArray(raw.captures))throw Error('本地存档格式无法读取，请先备份存档');
  const captures=raw.captures.map(cleanRecord),starter=cleanStarter(raw.starter),members=roster({starter,captures}),ids=new Set(members.map(c=>c.id));
  const party=raw.version===1?captures.slice(0,6).map(c=>c.id):[...new Set(Array.isArray(raw.party)?raw.party:[])].filter(id=>ids.has(id)).slice(0,6);
  const health=Object.fromEntries(members.map(({id})=>[id,cleanHealth(raw.health?.[id])]));
  return {...fresh(),revision:Number(raw.revision)||0,starter,captures,party,health,badges:cleanBadges(raw.badges),leader:party.includes(raw.leader)?raw.leader:party[0]||null,research:research(captures),sound:raw.sound!==false,music:raw.music===true};
 }
 function update(fn){const task=queue.then(async()=>{const {award,...next}=fn(await read());
  await io.set({[KEY]:next});return award?{...next,award}:next;
 });queue=task.catch(()=>{});return task;}
 return {get:()=>queue.then(read),starter:speciesId=>update(state=>{
  if(!STARTER_IDS.includes(speciesId))throw Error('请选择一个初始伙伴');
  if(state.starter){if(state.starter.speciesId!==speciesId)throw Error('本页已经选择过初始伙伴');return state;}
  const starter={id:'starter',speciesId,origin:'starter'},party=['starter',...state.party].slice(0,6);
  return {...state,starter,party,leader:'starter',health:{...state.health,starter:healthy()},revision:state.revision+1};
 }),capture:record=>update(state=>{
  const clean=cleanRecord(record);if(state.captures.some(c=>c.id===clean.id))return state;
  if(state.captures.length>=500)throw Error('本地图鉴已达到 500 条上限，请先导出备份');
  const captures=[...state.captures,clean],progress=research(captures),mid=clean.source.mid;
  const before=state.research[mid]?.videos.length||0,after=progress[mid]?.videos.length||0;
  const award=after>before&&(after===3||after===6)?{great:after===3?1:0,ultra:after===6?1:0}:undefined;
  const party=state.party.length<6?[...state.party,clean.id]:state.party;
  return {...state,revision:state.revision+1,captures,party,health:{...state.health,[clean.id]:healthy()},leader:state.leader||party[0]||null,research:progress,...(award?{award}:{})};
 }),party:(id,action)=>update(state=>{
  if(!roster(state).some(c=>c.id===id))throw Error('这只棱镜生物不在存档中');
  let party=[...state.party],leader=state.leader;
  if(action==='add'){if(!party.includes(id)){if(party.length===6)throw Error('队伍最多六只，请先存入盒子');party.push(id);}}
  else if(action==='remove'){party=party.filter(x=>x!==id);}
  else if(action==='leader'){if(!party.includes(id))throw Error('请先加入队伍');leader=id;}
  else throw Error('未知队伍操作');
  if(!party.includes(leader))leader=party[0]||null;
  return {...state,party,leader,revision:state.revision+1};
 }),health:(id,value)=>update(state=>{
  if(!roster(state).some(c=>c.id===id))throw Error('这只棱镜生物不在存档中');
  return {...state,health:{...state.health,[id]:changedHealth(state.health[id],value)},revision:state.revision+1};
 }),heal:()=>update(state=>({...state,health:Object.fromEntries(roster(state).map(({id})=>[id,healthy()])),revision:state.revision+1})),badge:record=>update(state=>{
  const badge=cleanBadge(record);if(state.badges.some(item=>item.uid===badge.uid))return state;
  if(state.badges.length>=badgeLimit)throw Error('本页徽章已达到 500 枚上限');
  return {...state,badges:[...state.badges,badge],revision:state.revision+1};
 }),sound:value=>update(state=>({...state,sound:Boolean(value),revision:state.revision+1})),music:value=>update(state=>({...state,music:Boolean(value),revision:state.revision+1}))};
}
