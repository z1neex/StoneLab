import * as THREE from 'three';
import { World } from './world.js?v=voxel-fix-2';
import { GameUI } from './ui.js';

const $=s=>document.querySelector(s);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87b9d5);scene.fog=new THREE.Fog(0x87b9d5,26,78);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,120);camera.position.set(8,18,8);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(err){$('#loading').textContent='3D-графика недоступна: включи аппаратное ускорение/WebGL в браузере.';throw err}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.domElement.id='worldCanvas';$('#game').prepend(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xd8efff,0x59614a,2.1);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffe6bb,2.2);sun.position.set(-35,55,22);scene.add(sun);
const world=new World(scene);const ui=new GameUI(world);
const player={pos:new THREE.Vector3(8,18,8),vel:new THREE.Vector3(),yaw:0,pitch:0,onGround:false,health:20,hunger:20};
let running=false,paused=false,inventoryOpen=false,selected=0,last=performance.now(),time=0,saveTimer=0;
const raycaster=new THREE.Raycaster();raycaster.far=6;const keys={};const input={x:0,z:0,jump:false};
const blockIds=[1,2,3,4,5,6,7,8,9];let hotbar=[1,2,3,4,5,6,7,8,9];
const counts={1:24,2:12,3:8,4:6,5:0,6:0,7:0,8:0,9:0};
const labels={1:'Трава',2:'Земля',3:'Камень',4:'Дуб',5:'Листва',6:'Песок',7:'Вода',8:'Уголь',9:'Железо',10:'Доски',11:'Булыжник'};
const colors={1:'#69a84d',2:'#95613b',3:'#858b91',4:'#98633b',5:'#438e49',6:'#d6c07c',7:'#438fbd',8:'#34383d',9:'#c2a28a',10:'#c58a4c',11:'#777d83'};
const saved=localStorage.getItem('stonelab-classic-v1');
if(saved){try{const d=JSON.parse(saved);if(d.counts)Object.assign(counts,d.counts);if(d.player){player.pos.set(d.player.x,d.player.y,d.player.z);player.health=d.player.health??20;player.hunger=d.player.hunger??20;}world.loadChanges(d.changes||[])}catch(e){console.warn('Save could not be loaded',e)}}
ui.setInventory(counts,labels,colors);ui.setHotbar(hotbar,counts,labels,colors,selected);
function save(){const data={counts,player:{x:player.pos.x,y:player.pos.y,z:player.pos.z,health:player.health,hunger:player.hunger},changes:world.exportChanges()};try{localStorage.setItem('stonelab-classic-v1',JSON.stringify(data));ui.toast('Мир сохранён')}catch(e){ui.toast('Не удалось сохранить мир')}}
function start(){if(running){paused=false;$('#menu').classList.add('hidden');if(innerWidth>700)renderer.domElement.requestPointerLock?.();return}running=true;paused=false;$('#menu').classList.add('hidden');$('#loading').textContent='';player.pos.y=Math.max(player.pos.y,world.heightAt(Math.floor(player.pos.x),Math.floor(player.pos.z))+2.7);camera.position.copy(player.pos);if(innerWidth>700)renderer.domElement.requestPointerLock?.();ui.toast('Добро пожаловать в Stone Lab')}
$('#playBtn').addEventListener('click',start);$('#closeInventory').addEventListener('click',toggleInventory);
$('#resetBtn').addEventListener('click',()=>{if(confirm('Создать новый мир? Текущее локальное сохранение будет заменено.')){localStorage.removeItem('stonelab-classic-v1');location.reload()}});
$('#pauseBtn').addEventListener('click',()=>{paused=!paused;$('#menu').classList.toggle('hidden',!paused);if(paused){$('#playBtn').textContent='Продолжить';document.exitPointerLock?.()}else{running=true;$('#menu').classList.add('hidden')}});
function toggleInventory(){inventoryOpen=!inventoryOpen;$('#inventory').classList.toggle('hidden',!inventoryOpen);if(inventoryOpen){document.exitPointerLock?.();ui.setInventory(counts,labels,colors);ui.setRecipes(counts,craft)}else if(running&&innerWidth>700)renderer.domElement.requestPointerLock?.()}
function craft(id,cost,result,n){if((counts[cost]||0)<n){ui.toast('Не хватает материалов');return}counts[cost]-=n;counts[id]=(counts[id]||0)+result;ui.setInventory(counts,labels,colors);ui.setHotbar(hotbar,counts,labels,colors,selected);ui.toast('Предмет создан')}
function keydown(e){keys[e.code]=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyE'&&!e.repeat)toggleInventory();if(e.code==='Escape'&&inventoryOpen)toggleInventory();if(/^Digit[1-9]$/.test(e.code)){selected=Number(e.code.slice(5))-1;ui.setHotbar(hotbar,counts,labels,colors,selected)}}
addEventListener('keydown',keydown);addEventListener('keyup',e=>keys[e.code]=false);
let pointerLocked=false;document.addEventListener('pointerlockchange',()=>pointerLocked=document.pointerLockElement===renderer.domElement);
renderer.domElement.addEventListener('click',()=>{if(running&&!paused&&!inventoryOpen&&innerWidth>700&&!pointerLocked)renderer.domElement.requestPointerLock?.()});
document.addEventListener('mousemove',e=>{if(pointerLocked&&running&&!inventoryOpen){player.yaw-=e.movementX*.0022;player.pitch-=e.movementY*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch,-1.48,1.48)}});
function look(dx,dy){player.yaw-=dx*.004;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.004,-1.48,1.48)}
let touchLook=null;renderer.domElement.addEventListener('pointerdown',e=>{if(innerWidth<=700&&e.clientX>innerWidth*.35)touchLook={id:e.pointerId,x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointermove',e=>{if(touchLook&&touchLook.id===e.pointerId){look(e.clientX-touchLook.x,e.clientY-touchLook.y);touchLook.x=e.clientX;touchLook.y=e.clientY}});
renderer.domElement.addEventListener('pointerup',e=>{if(touchLook?.id===e.pointerId)touchLook=null});renderer.domElement.addEventListener('pointercancel',()=>touchLook=null);
const joy=$('#joystick'),stick=$('#stick');let joyPointer=null;
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)joyMove(e)});
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),m=Math.min(34,len),a=Math.atan2(dy,dx);stick.style.transform=`translate(${Math.cos(a)*m}px,${Math.sin(a)*m}px)`;input.x=Math.cos(a)*Math.min(1,len/34);input.z=Math.sin(a)*Math.min(1,len/34)}
function joyEnd(){joyPointer=null;input.x=0;input.z=0;stick.style.transform=''}joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
$('#jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();input.jump=true});['pointerup','pointercancel','pointerleave'].forEach(ev=>$('#jumpBtn').addEventListener(ev,()=>input.jump=false));
function targetBlock(){camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;raycaster.setFromCamera(new THREE.Vector2(0,0),camera);const hit=raycaster.intersectObjects(world.meshes,false)[0];if(!hit)return null;const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld);const p=hit.point.clone().addScaledVector(normal,-.012);const block={x:Math.floor(p.x),y:Math.floor(p.y),z:Math.floor(p.z)};return{block,normal,point:hit.point,distance:hit.distance}}
function mine(){const hit=targetBlock();if(!hit)return;const id=world.get(hit.block.x,hit.block.y,hit.block.z);if(!id)return;world.set(hit.block.x,hit.block.y,hit.block.z,0);const drop=id===1?2:id;counts[drop]=(counts[drop]||0)+1;ui.setHotbar(hotbar,counts,labels,colors,selected);ui.setInventory(counts,labels,colors)}
function place(){const hit=targetBlock();if(!hit)return;const p=hit.block,n=hit.normal;const x=p.x+Math.round(n.x),y=p.y+Math.round(n.y),z=p.z+Math.round(n.z),id=hotbar[selected];if(!counts[id]){ui.toast('В этом слоте пусто');return}if(world.get(x,y,z)!==0)return;if(x>=player.pos.x-.35&&x<=player.pos.x+.35&&z>=player.pos.z-.35&&z<=player.pos.z+.35&&y>=player.pos.y-1.7&&y<=player.pos.y+.1)return;world.set(x,y,z,id);counts[id]--;ui.setHotbar(hotbar,counts,labels,colors,selected);ui.setInventory(counts,labels,colors)}
$('#mineBtn').addEventListener('pointerdown',e=>{e.preventDefault();mine()});$('#placeBtn').addEventListener('pointerdown',e=>{e.preventDefault();place()});
renderer.domElement.addEventListener('pointerdown',e=>{if(e.button===0&&innerWidth>700&&pointerLocked)mine();if(e.button===2){e.preventDefault();place()}});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
ui.onSelect(i=>{selected=i;ui.setHotbar(hotbar,counts,labels,colors,selected)});
ui.onCraft=(recipe)=>{if(recipe==='planks')craft(10,4,4,1);if(recipe==='cobble')craft(11,3,1,1)};
function solidAt(x,y,z){return world.get(Math.floor(x),Math.floor(y),Math.floor(z))!==0&&world.get(Math.floor(x),Math.floor(y),Math.floor(z))!==7}
function collides(pos){const r=.28,h=1.8;for(let x of [pos.x-r,pos.x+r])for(let z of [pos.z-r,pos.z+r])for(let y of [pos.y-h+.08,pos.y-.08])if(solidAt(x,y,z))return true;return false}
function physics(dt){const forward=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-input.z;let s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+input.x;const dir=forward.multiplyScalar(f).add(right.multiplyScalar(s));if(dir.lengthSq()>1)dir.normalize();const speed=keys.ShiftLeft?6.2:4.5;player.vel.x=dir.x*speed;player.vel.z=dir.z*speed;
 if((keys.Space||input.jump)&&player.onGround){player.vel.y=7.1;player.onGround=false;input.jump=false}player.vel.y=Math.max(-22,player.vel.y-19*dt);
 let next=player.pos.clone();next.x+=player.vel.x*dt;if(!collides(next))player.pos.x=next.x;next.copy(player.pos);next.z+=player.vel.z*dt;if(!collides(next))player.pos.z=next.z;next.copy(player.pos);next.y+=player.vel.y*dt;if(!collides(next)){player.pos.y=next.y;player.onGround=false}else{if(player.vel.y<0)player.onGround=true;player.vel.y=0}
 if(player.pos.y<-8){player.pos.set(8,world.heightAt(8,8)+3,8);player.health=Math.max(1,player.health-4)}
}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(running&&!paused&&!inventoryOpen){physics(dt);time+=dt;saveTimer+=dt;if(saveTimer>45){saveTimer=0;save()}player.hunger=Math.max(0,player.hunger-dt*.003);if(player.hunger===0)player.health=Math.max(0,player.health-dt*.015)}
 const day=(Math.sin(time*.025)+1)/2;const sky=new THREE.Color().setHSL(.56,.42,.18+day*.43);scene.background=sky;scene.fog.color.copy(sky);sun.intensity=.25+day*2;hemi.intensity=.45+day*1.6;sun.position.set(Math.cos(time*.025)*40,18+day*45,20);
 camera.position.copy(player.pos);camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
 ui.updateStatus(player,world);renderer.render(scene,camera)}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});
addEventListener('beforeunload',()=>{try{localStorage.setItem('stonelab-classic-v1',JSON.stringify({counts,player:{x:player.pos.x,y:player.pos.y,z:player.pos.z,health:player.health,hunger:player.hunger},changes:world.exportChanges()}))}catch{}});
requestAnimationFrame(animate);
