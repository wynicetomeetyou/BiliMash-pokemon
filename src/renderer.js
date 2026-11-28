import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const asset=path=>chrome.runtime.getURL('assets/'+path);
export class PrismRenderer{
 constructor(container,species){this.container=container;this.species=species;this.stopped=false;this.ready=this.start();}
 async start(){
  try{
   this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
   this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setSize(320,280);this.renderer.setClearColor(0,0);
   this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;
   this.container.append(this.renderer.domElement);this.scene=new THREE.Scene();
   this.scene.add(new THREE.HemisphereLight(0xffffff,0xb4bac1,2.5));
   const light=new THREE.DirectionalLight(0xffffff,2.5);light.position.set(-3,6,5);this.scene.add(light);
   const gltf=await new GLTFLoader().loadAsync(asset('models/'+this.species.model+'.glb'));
   if(this.stopped){this.release(gltf.scene);return;}
   this.model=gltf.scene;
   this.mixer=new THREE.AnimationMixer(this.model);
   this.clips=new Map(gltf.animations.map(c=>[c.name,c]));this.action('idle');this.mixer.update(.01);this.model.updateMatrixWorld(true);
   // Fit every specimen's idle pose within the same overlay viewport.
   const box=new THREE.Box3().setFromObject(this.model,true),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
   const scale=Math.min(2.15/size.y,2.8/size.x,2.8/size.z);
   this.wrapper=new THREE.Group();this.wrapper.add(this.model);this.wrapper.scale.setScalar(scale);
   this.wrapper.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
   this.group=new THREE.Group();this.group.add(this.wrapper);this.group.rotation.y=-.18;this.scene.add(this.group);
   this.camera=new THREE.PerspectiveCamera(34,320/280,.01,100);this.camera.position.set(0,1.3,5.2);this.camera.lookAt(0,1.05,0);
   let previousFrame;this.container.dataset.renderer='3d';
   this.renderer.setAnimationLoop(time=>{if(this.stopped)return;const elapsed=previousFrame===undefined?0:Math.min((time-previousFrame)/1000,.06);previousFrame=time;this.mixer.update(elapsed);this.renderer.render(this.scene,this.camera);});
  }catch(error){if(this.stopped)return;this.disposeGraphics();this.portrait();console.warn('[BiliMash 宝可梦风精灵捕捉] 3D不可用，切换同款立绘',error);}
 }
 action(name){if(this.stopped||!this.mixer||!this.clips?.has(name))return;const next=this.mixer.clipAction(this.clips.get(name));if(this.currentAction===next)return;
  next.reset().setEffectiveWeight(1).play();if(this.currentAction){this.currentAction.fadeOut(.18);next.fadeIn(.18);}this.currentAction=next;this.container.dataset.clip=name;
 }
 portrait(){this.container.replaceChildren();const image=document.createElement('img');image.src=asset('portraits/'+this.species.id+'.png');image.alt=this.species.name;image.className='fallback-sprite';this.container.append(image);this.container.dataset.renderer='portrait';const label=document.createElement('span');label.className='render-note';label.textContent='3D不可用 · 同款立绘';this.container.append(label);}
 release(object){object?.traverse(o=>{o.geometry?.dispose();for(const m of [].concat(o.material||[])){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}
 disposeGraphics(){this.renderer?.setAnimationLoop(null);this.mixer?.stopAllAction();this.mixer?.uncacheRoot(this.model);this.release(this.model);this.renderer?.dispose();this.renderer?.forceContextLoss();}
 dispose(){this.stopped=true;this.disposeGraphics();this.container.replaceChildren();}
}
export class Sound{
 constructor(){this.enabled=true;this.musicEnabled=true;this.playing=new Set();}
 play(name){if(!this.enabled)return;this.file(name+'.wav',.28);}
 cry(id){if(this.enabled)this.file('voice-'+id+'.wav',.25);}
 file(file,volume){const audio=new Audio(asset('audio/'+file));audio.volume=volume;this.playing.add(audio);const end=()=>this.playing.delete(audio);audio.onended=end;audio.onerror=end;audio.play().catch(end);}
 music(track='field'){if(!this.musicEnabled||document.hidden)return;const url=asset(track==='battle'?'audio/encounter.wav':'audio/field.wav');if(this.bgm?.src===url)return;this.stopMusic();const audio=new Audio(url);this.bgm=audio;audio.loop=true;audio.volume=.14;audio.play().catch(()=>{if(this.bgm===audio)this.bgm=null;});}
 stopMusic(){this.bgm?.pause();this.bgm=null;}
 stop(){this.stopMusic();for(const audio of this.playing){audio.pause();audio.currentTime=0;}this.playing.clear();}
}
