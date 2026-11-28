export const CARD_SELECTOR='.bili-video-card, .bili-feed-card, .feed-card, .video-card, .video-card-reco, .video-item';
export function durationSeconds(text=''){const time=text.trim().match(/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/);if(!time)return 0;return time[3]===undefined?Number(time[1])*60+Number(time[2]):Number(time[1])*3600+Number(time[2])*60+Number(time[3]);}
export function canonicalVideo(href,base='https://www.bilibili.com/') {
  try {const u=new URL(href,base);if(!['https:','http:'].includes(u.protocol)||!/(^|\.)bilibili\.com$/.test(u.hostname))return null;
    const match=u.pathname.match(/^\/(?:zh-Hans\/)?video\/(BV[A-Za-z0-9]{10}|av\d+)(?:\/|$)/);if(!match)return null;
    return {bvid:match[1],url:`https://www.bilibili.com/video/${match[1]}/`};
  }catch{return null;}
}
export function safeImage(value,base='https://www.bilibili.com/') {
  if(!value)return '';try{const u=new URL(value,base);return u.protocol==='https:'?u.href:'';}catch{return '';}
}
export function isEditable(element) {
  if(!element?.closest)return false;
  const editor=element.closest('[contenteditable]');
  return Boolean(element.closest('input,textarea,select')||element.isContentEditable||(editor&&editor.getAttribute('contenteditable').toLowerCase()!=='false'));
}
export function describeCard(target) {
  const element=target?.nodeType===1?target:target?.parentElement;
  if(!element || isEditable(element)||element.closest('button,[role="button"],#bilimash-prism-creatures,.bili-watch-later,.bili-video-card__info--dislike'))return null;
  const node=element.closest(CARD_SELECTOR);if(!node)return null;
  const base=node.ownerDocument.location?.href||'https://www.bilibili.com/';
  const clickedLink=element.closest('a[href]');
  if(clickedLink&&!canonicalVideo(clickedLink.getAttribute('href'),base))return null;
  const links=[...node.querySelectorAll('a[href]')];
  const link=links.find(a=>canonicalVideo(a.getAttribute('href'),base));if(!link)return null;
  const video=canonicalVideo(link.getAttribute('href'),base);
  const titleNode=node.querySelector('h3 a[title],h3[title],.bili-video-card__info--tit[title],a[title][href*="/video/"]')||node.querySelector('h3,.title');
  const title=(titleNode?.getAttribute('title')||titleNode?.textContent||link.getAttribute('title')||'').trim();if(!title)return null;
  const owner=links.find(a=>{try{return new URL(a.href).hostname==='space.bilibili.com';}catch{return false;}});
  const img=node.querySelector('.bili-video-card__image img, img.bili-video-card__cover, .bili-video-card__cover img, a[href*="/video/"] img')||node.querySelector('img');
  const avatar=node.querySelector('.bili-video-card__info--avatar img, .up-avatar img');
  return {...video,title,cover:safeImage(img?.currentSrc||img?.getAttribute('src')||img?.getAttribute('data-src'),base),
    uploader:(node.querySelector('.bili-video-card__info--author,.up-name,.up')?.textContent||owner?.textContent||'').trim(),
    mid:owner?.pathname.match(/^\/(?:zh-Hans\/)?(\d+)(?:\/|$)/)?.[1]||'',avatar:safeImage(avatar?.currentSrc||avatar?.getAttribute('src'),base),durationSeconds:durationSeconds(node.querySelector('.bili-video-card__stats__duration,.bili-video-card__stats--duration,.duration,.so-imgTag_rb')?.textContent||''),originPage:base,node};
}
export function sameCard(node,source) {return Boolean(node?.isConnected&&describeCard(node)?.bvid===source.bvid);}
export function sourceOnly(data) {const {node,...source}=data;return source;}
