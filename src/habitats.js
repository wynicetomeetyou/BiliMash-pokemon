import {coverRect} from './anchor.js';
import {describeCard} from './adapter.js';
import {habitatFor} from './rules.js';

const art={electric:'journey/electricity.png',water:'fx-ready/water_impact.png',grass:'journey/leaf.png',ghost:'fx-ready/shadow_ball.png'};
function accentType(source){
 const habitat=habitatFor(source);
 if(habitat.ids.length===1){
  const id=habitat.ids[0];
  if(id===106)return 'electric';
  if([103,108,110].includes(id))return 'water';
  if([101,104,105,112].includes(id))return 'grass';
  if(id===109)return 'ghost';
 }
 return habitat.ids.length>1?'grass':null;
}

/** Small cover decorations only; the caller owns throttling and suppression. */
export class Habitats{
 constructor(root,{asset}){
  this.root=root;this.document=root.ownerDocument;this.asset=asset;this.entries=new Map();
 }
 update(sources=[]){
  const view=this.document.defaultView,candidates=[],seenNodes=new Set(),seenVideos=new Set();
  for(const source of sources){
   const node=source?.node;
   if(!node?.isConnected||seenNodes.has(node)||seenVideos.has(source.bvid)||node.closest('[hidden],[aria-hidden="true"]'))continue;
   // Revalidate both identity and current title: feeds reuse connected nodes.
   const current=describeCard(node);
   if(!current||current.bvid!==source.bvid)continue;
   const rect=coverRect(node),type=accentType(current);
   if(!type||!rect||rect.right<=0||rect.bottom<=0||rect.left>=view.innerWidth||rect.top>=view.innerHeight)continue;
   candidates.push({node,bvid:current.bvid,type,rect});seenNodes.add(node);seenVideos.add(current.bvid);
  }
  // Give the types visible on this page a place before filling remaining slots.
  const selected=[],types=new Set();
  for(const candidate of candidates)if(!types.has(candidate.type)){selected.push(candidate);types.add(candidate.type);}
  for(const candidate of candidates)if(selected.length<8&&!selected.includes(candidate))selected.push(candidate);
  const keep=new Set(selected.map(candidate=>candidate.node));
  for(const [node,entry] of this.entries)if(!keep.has(node)){this.remove(entry);this.entries.delete(node);}
  for(const candidate of selected){
   const {node,bvid,type,rect}=candidate;let entry=this.entries.get(node);
   if(entry&&(entry.bvid!==bvid||entry.type!==type)){this.remove(entry);entry=null;}
   if(!entry){
    const element=this.document.createElement('div'),sprite=this.document.createElement('img');
    element.dataset.habitatAccent=type;element.dataset.sourceBvid=bvid;element.setAttribute('aria-hidden','true');
    Object.assign(element.style,{position:'fixed',overflow:'hidden',pointerEvents:'none',zIndex:'0',borderRadius:'5px'});
    sprite.src=this.asset(art[type]);sprite.alt='';sprite.draggable=false;
    Object.assign(sprite.style,{position:'absolute',left:'6px',bottom:'5px',objectFit:'contain',pointerEvents:'none',opacity:'.72',userSelect:'none'});
    element.append(sprite);this.root.append(element);
    const animation=!view.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&sprite.animate?.([
     {transform:'translateY(0)',opacity:.58},{transform:'translateY(-3px)',opacity:.82},{transform:'translateY(0)',opacity:.58}
    ],{duration:type==='electric'?1800:3200,iterations:Infinity,easing:'ease-in-out'});
    entry={bvid,type,element,sprite,animation};this.entries.set(node,entry);
   }
   Object.assign(entry.element.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
   const size=Math.min(type==='grass'?30:32,rect.width*.2,rect.height*.32);
   Object.assign(entry.sprite.style,{width:`${size}px`,height:`${size}px`});
  }
 }
 remove(entry){entry.animation?.cancel();entry.element.remove();}
 clear(){for(const entry of this.entries.values())this.remove(entry);this.entries.clear();}
}
