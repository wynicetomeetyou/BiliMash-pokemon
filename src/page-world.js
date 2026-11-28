import {isEditable,safeImage} from './adapter.js';

// The localized homepage and UP-search selectors were observed in Chrome.
// Unknown containers never become user cards merely because they have images.
const USER_CARD_SELECTOR='.b-user-info-card,.user-card,.user-item,.bili-user-card';
const EXCLUDED_SELECTOR='header,nav,[role="navigation"],.bili-header,.international-header,.mini-header,.header-avatar-wrap,.header-avatar-unlogin-wrap,.user-actions,.follow,.follow-action,.follow-btn,.follow-button,button,[role="button"],#bilimash-prism-creatures';
const AUTHOR_SELECTOR='.bili-video-card__info--author,.up-name,.username,.user-name';
const BANNER_SELECTOR='.bili-header .bili-header__banner';

function userLink(link,base){
 if(!link)return null;
 try{
  const url=new URL(link.getAttribute('href'),base);
  if(!['https:','http:'].includes(url.protocol)||url.hostname!=='space.bilibili.com'||url.username||url.password||url.port)return null;
  const match=url.pathname.match(/^\/(?:zh-Hans\/)?(\d+)\/?$/);if(!match)return null;
  const uid=match[1].replace(/^0+/,'');if(!uid)return null;
  return {uid,url:url.href,link};
 }catch{return null;}
}

function linkName(link){
 const author=link.querySelector(AUTHOR_SELECTOR);
 return (author?.getAttribute('title')||author?.textContent||link.getAttribute('title')||link.getAttribute('aria-label')||link.textContent||'').trim();
}

/** Describe a real UP identity; the active-game caller owns click interception. */
export function describeVisitor(target){
 const element=target?.nodeType===1?target:target?.parentElement;
 if(!element?.closest||isEditable(element)||element.closest(EXCLUDED_SELECTOR))return null;
 const base=element.ownerDocument.location?.href||'https://www.bilibili.com/';
 const clickedLink=element.closest('a[href]');
 const direct=userLink(clickedLink,base);
 // An unrelated link inside a valid UP card still belongs to the original site.
 if(clickedLink&&!direct)return null;
 const card=element.closest(USER_CARD_SELECTOR);
 const links=card?[...card.querySelectorAll('a[href]')].map(link=>userLink(link,base)).filter(Boolean):direct?[direct]:[];
 if(!direct&&new Set(links.map(link=>link.uid)).size!==1)return null;
 const source=direct||links[0];if(!source)return null;
 const peers=links.filter(link=>link.uid===source.uid);
 const name=linkName(source.link)||peers.map(peer=>linkName(peer.link)).find(Boolean)||source.link.querySelector('img')?.alt?.trim()||`UP主 ${source.uid}`;
 const images=[source,...peers].map(peer=>peer.link.querySelector('img.bili-avatar-face,img')).filter(Boolean);
 const avatar=images.map(img=>safeImage(img.currentSrc||img.getAttribute('src')||img.getAttribute('data-src'),base)).find(Boolean)||'';
 // An ambiguous card can supply the directly clicked link, but cannot own it.
 const node=card&&new Set(links.map(link=>link.uid)).size===1?card:source.link;
 return {kind:'trainer',id:`up:${source.uid}`,uid:source.uid,name,url:source.url,avatar,node};
}

function changeStyle(node,properties){
 const original=node.getAttribute('style');
 const oldValues=Object.keys(properties).map(property=>({property,value:node.style.getPropertyValue(property),priority:node.style.getPropertyPriority(property)}));
 for(const [property,value] of Object.entries(properties))node.style.setProperty(property,value);
 const applied=node.getAttribute('style');
 return ()=>{
  if(node.getAttribute('style')===applied){
   if(original===null)node.removeAttribute('style');else node.setAttribute('style',original);
   return;
  }
  // A site update may have changed other declarations while this overlay lived.
  for(const {property,value,priority} of oldValues){
   if(node.style.getPropertyValue(property)!==properties[property])continue;
   if(value)node.style.setProperty(property,value,priority);else node.style.removeProperty(property);
  }
 };
}

function nativeBanner(document){
 for(const banner of document.querySelectorAll(BANNER_SELECTOR)){
  const art=banner.querySelector('#bili-header-banner-img.banner-img');
  const inner=banner.querySelector('.header-banner__inner');
  if(art&&inner)return {banner,art,inner};
 }
 return null;
}

/** Reversible decoration of the real homepage banner, below its native controls. */
export class PageWorld {
 constructor(document=globalThis.document){
  this.document=document;this.enabled=false;this.backgroundURL='';this.current=null;
 }
 get banner(){return this.current?.banner.isConnected?this.current.banner:null;}
 enable({backgroundURL}={}){
  this.backgroundURL=typeof backgroundURL==='string'?backgroundURL:'';
  this.enabled=Boolean(this.backgroundURL);this.reconcile();
 }
 reconcile(){
  const next=this.enabled?nativeBanner(this.document):null,current=this.current;
  if(current&&(!next||next.banner!==current.banner||next.art!==current.art||next.inner!==current.inner||current.overlay.parentElement!==current.banner))this.restore();
  if(!next)return;
  if(this.current){
   const value=`url(${JSON.stringify(this.backgroundURL)})`;
   if(this.current.overlay.style.backgroundImage!==value)this.current.overlay.style.backgroundImage=value;
   return;
  }
  const {banner,art,inner}=next,restore=[];
  const view=this.document.defaultView;
  if(!view?.getComputedStyle(banner).position||view.getComputedStyle(banner).position==='static')restore.push(changeStyle(banner,{position:'relative'}));
  // Keep the existing logo and any banner links visibly above the artwork.
  const innerPosition=view?.getComputedStyle(inner).position;
  restore.push(changeStyle(inner,innerPosition&&innerPosition!=='static'?{'z-index':'1'}:{position:'relative','z-index':'1'}));
  const overlay=this.document.createElement('div');
  overlay.setAttribute('data-bilimash-world-banner','');overlay.setAttribute('aria-hidden','true');
  Object.assign(overlay.style,{position:'absolute',inset:'0',zIndex:'0',pointerEvents:'none',backgroundColor:'#4c7f6f',backgroundImage:`url(${JSON.stringify(this.backgroundURL)})`,backgroundPosition:'center 34%',backgroundSize:'cover',backgroundRepeat:'no-repeat'});
  banner.insertBefore(overlay,inner);
  this.current={banner,art,inner,overlay,restore};
 }
 restore(){
  if(!this.current)return;
  const {overlay,restore}=this.current;this.current=null;
  overlay.remove();for(const undo of restore.reverse())undo();
 }
 disable(){this.enabled=false;this.backgroundURL='';this.restore();}
}
