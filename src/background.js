chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id||message?.namespace!=='bilimash-prism-creatures')return;
  respond({ok:false,error:'请在 B 站首页或搜索页开始探索。'});
});
