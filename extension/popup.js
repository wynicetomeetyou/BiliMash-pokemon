document.querySelector('#toggle').addEventListener('click',async()=>{
 try{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const result=await chrome.tabs.sendMessage(tab.id,{namespace:'bilimash-prism-creatures',action:'toggle-ui'});if(!result?.ok)throw Error(result?.error);window.close();}
 catch{document.querySelector('#status').textContent='请先打开或刷新B站首页、视频搜索页，再点击开始。';}
});
