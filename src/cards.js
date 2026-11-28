import {sameCard} from './adapter.js';
const MARK='bilimash-prism-creatures-captured';
// Hide only a tracked original node; never rewrite the site's inline styles.
export class CardLedger {
 constructor(doc=document){this.doc=doc;this.records=new Map();}
 get count(){return this.records.size;}
 hide(source){if(!sameCard(source.node,source))return;
  if(!this.style){this.style=this.doc.createElement('style');this.style.textContent=`.${MARK}{display:none!important}`;this.doc.head.append(this.style);}
  const parent=source.node.parentElement,searchColumn=parent?.parentElement?.matches('.video-list')&&[...parent.classList].some(c=>/^col_/.test(c))&&parent.querySelectorAll('.bili-video-card').length===1?parent:null;
  const wrapper=source.node.closest('.bili-feed-card')||searchColumn,node=wrapper&&wrapper.querySelectorAll('.bili-video-card').length<=1?wrapper:source.node;
  if(this.records.has(node))return;
  this.records.set(node,{source,node,owned:!node.classList.contains(MARK),hadClass:node.hasAttribute('class')});node.classList.add(MARK);
 }
 restoreRecord(record){if(record.owned){record.node.classList.remove(MARK);if(!record.hadClass&&!record.node.className)record.node.removeAttribute('class');}this.records.delete(record.node);}
 restore(bvid){for(const record of [...this.records.values()])if(record.source.bvid===bvid)this.restoreRecord(record);}
 reconcile(){for(const record of [...this.records.values()])if(!sameCard(record.source.node,record.source))this.restoreRecord(record);}
 restoreAll(){for(const record of [...this.records.values()])this.restoreRecord(record);this.style?.remove();this.style=null;}
}
