const coverImages='.bili-video-card__image img, img.bili-video-card__cover, .bili-video-card__cover img, a[href*="/video/"] img';
const coverPictures='picture.bili-video-card__cover, .bili-video-card__image picture, a[href*="/video/"] picture';
const coverWrappers='.bili-video-card__image, .bili-video-card__cover, .bili-video-card__image--link';

function rectangle(rect){
 if(!rect||![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 const {left,top,width,height}=rect;
 return {left,top,width,height,right:left+width,bottom:top+height};
}

// Read only: the host page keeps its original DOM and layout. A lazy image
// may have no box yet, while its picture or cover wrapper already has one.
export function coverRect(node){
 if(!node||node.isConnected===false)return null;
 const images=node.matches?.('img')?[node]:node.matches?.('picture')?[...node.querySelectorAll('img')]:[...node.querySelectorAll(coverImages)];
 const pictures=node.matches?.('picture')?[node]:[...node.querySelectorAll(coverPictures)];
 for(const candidate of [...images,...pictures,...node.querySelectorAll(coverWrappers),node]){
  const rect=rectangle(candidate.getBoundingClientRect());
  if(rect)return rect;
 }
 return null;
}

// Coordinates remain in viewport space, including negative/off-screen values.
// Only visibility depends on the viewport; a scroll never changes local scale.
export function stagePlacement(rect,viewport,{width:baseWidth=320,height:baseHeight=300}={}){
 const cover=rectangle(rect);
 if(!cover||!Number.isFinite(baseWidth)||!Number.isFinite(baseHeight)||baseWidth<=0||baseHeight<=0)return null;
 const scale=Math.min(1,cover.width/baseWidth,cover.height/baseHeight);
 const width=baseWidth*scale,height=baseHeight*scale;
 return {
  left:cover.left+(cover.width-width)/2,
  top:cover.bottom-height,
  width,height,scale,
  visible:cover.right>0&&cover.bottom>0&&cover.left<viewport.width&&cover.top<viewport.height
 };
}

// Let the model rise above a short thumbnail instead of shrinking it to the
// thumbnail's height. Its feet and centre still belong to that exact cover.
export function cardStagePlacement(rect,viewport){
 const cover=rectangle(rect);
 if(!cover)return null;
 const scale=Math.min(.9,Math.max(.7,cover.width/360),Math.max(1,viewport.width-16)/320);
 const width=320*scale,height=300*scale;
 const left=Math.min(Math.max(cover.left+(cover.width-width)/2,8),Math.max(8,viewport.width-width-8));
 return {left,top:cover.bottom-height,width,height,scale,
  visible:cover.right>0&&cover.bottom>0&&cover.left<viewport.width&&cover.top<viewport.height};
}
