import {createStore} from './store.js';

// The store belongs to this document, never to the extension service worker.
function memoryStore(){
 const data={};
 return createStore({get:async key=>structuredClone({[key]:data[key]}),set:async values=>{Object.assign(data,structuredClone(values));}});
}
export function createPageSession(){
 let store=memoryStore();
 return {
  reset(){store=memoryStore();},
  async request(action,extra={}){
   const current=store;
   let pending;
   switch(action){
    case 'get':pending=current.get();break;
    case 'starter':pending=current.starter(extra.speciesId);break;
    case 'capture':pending=current.capture(extra.record);break;
    case 'party':pending=current.party(extra.id,extra.operation);break;
    case 'health':pending=current.health(extra.id,extra.health);break;
    case 'heal':pending=current.heal();break;
    case 'badge':pending=current.badge(extra);break;
    case 'sound':pending=current.sound(extra.value);break;
    case 'music':pending=current.music(extra.value);break;
    default:throw Error('未知请求');
   }
   const result=await pending;
   if(current!==store)throw new DOMException('页面已重新开始','AbortError');
   return result;
  }
 };
}
const session=createPageSession();
export const rpc=(action,extra)=>session.request(action,extra);
export const resetSession=()=>session.reset();
