import * as THREE from 'three';

const worldEl=document.querySelector('#world'),intro=document.querySelector('#intro'),startButton=document.querySelector('#start-button'),hud=document.querySelector('#hud'),crosshair=document.querySelector('#crosshair'),pausePanel=document.querySelector('#pause'),resumeButton=document.querySelector('#resume-button'),exitButton=document.querySelector('#exit-button'),loading=document.querySelector('#loading'),coordsEl=document.querySelector('#coords'),selectedNameEl=document.querySelector('#selected-name'),toastEl=document.querySelector('#toast'),mobileControls=document.querySelector('#mobile-controls');
const isTouchDevice=window.matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fc9e8);scene.fog=new THREE.Fog(0x9fc9e8,70,180);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,260);camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;worldEl.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xe8f5ff,0x64734c,2.25));const sun=new THREE.DirectionalLight(0xffedcf,2.7);sun.position.set(-32,52,26);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-45;sun.shadow.camera.right=45;sun.shadow.camera.top=45;sun.shadow.camera.bottom=-45;scene.add(sun);
const blockMaterials={
 grass:new THREE.MeshStandardMaterial({color:0x79b94f,roughness:1}),
 dirt:new THREE.MeshStandardMaterial({color:0x93613f,roughness:1}),
 stone:new THREE.MeshStandardMaterial({color:0x92999d,roughness:1}),
 wood:new THREE.MeshStandardMaterial({color:0x9b6334,roughness:1}),
 leaves:new THREE.MeshStandardMaterial({color:0x3e8d43,roughness:1}),
 sand:new THREE.MeshStandardMaterial({color:0xd8c583,roughness:1})
};
const blockNames={grass:'Трава',dirt:'Земля',stone:'Камень',wood:'Древесина',leaves:'Листва',sand:'Песок'};
const blockGeometry=new THREE.BoxGeometry(1,1,1),blocks=new Map(),meshes=new Map(),raycaster=new THREE.Raycaster();
const WORLD_KEY='stonelab-world-save-v1';
let worldEdits={};
try{worldEdits=JSON.parse(localStorage.getItem(WORLD_KEY)||'{}')||{};}catch{worldEdits={};}
raycaster.far=7;
const center=new THREE.Vector2(0,0),tempMatrix=new THREE.Matrix4(),tempPosition=new THREE.Vector3(),tempQuaternion=new THREE.Quaternion(),tempScale=new THREE.Vector3(1,1,1);
const keyOf=(x,y,z)=>`${x},${y},${z}`;
const heightAt=(x,z)=>{const d=Math.sqrt(x*x+z*z),island=Math.max(0,1-Math.pow(d/42,2));return Math.floor(3+Math.sin(x*.19)*1.1+Math.cos(z*.17)*.9+island*1.2);};
function rebuildMeshes(){for(const mesh of meshes.values()){scene.remove(mesh);mesh.dispose?.();}meshes.clear();const grouped=new Map(Object.keys(blockMaterials).map(t=>[t,[]]));for(const b of blocks.values())grouped.get(b.type).push(b);for(const [type,list] of grouped){if(!list.length)continue;const mesh=new THREE.InstancedMesh(blockGeometry,blockMaterials[type],list.length);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.blocks=list;list.forEach((b,i)=>{tempPosition.set(b.x,b.y,b.z);tempMatrix.compose(tempPosition,tempQuaternion,tempScale);mesh.setMatrixAt(i,tempMatrix);});mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);meshes.set(type,mesh);}}
function addBlock(x,y,z,type,rebuild=true){const k=keyOf(x,y,z);if(blocks.has(k))return false;blocks.set(k,{x,y,z,type});if(rebuild)rebuildMeshes();return true;}
function removeBlock(x,y,z){if(y<=0||!blocks.delete(keyOf(x,y,z)))return false;rebuildMeshes();return true;}
function createWorld(){for(let x=-43;x<=43;x++)for(let z=-43;z<=43;z++){const h=heightAt(x,z);if(Math.hypot(x,z)>43)continue;for(let y=0;y<=h;y++){const t=y===h?(h<=3?'sand':'grass'):y>=h-2?'dirt':'stone';addBlock(x,y,z,t,false);}}
const treePositions=[[-8,-9],[10,-13],[17,8],[-18,12],[3,20],[-26,-20],[28,-24],[30,18],[-31,25],[0,-31]];
for(const [x,z] of treePositions){const base=heightAt(x,z);for(let y=1;y<=5;y++)addBlock(x,base+y,z,'wood',false);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=3;dy<=6;dy++){if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy-4)<=4&&!(dx===0&&dz===0&&dy<6))addBlock(x+dx,base+dy,z+dz,'leaves',false);}}
rebuildMeshes();const water=new THREE.Mesh(new THREE.PlaneGeometry(260,260),new THREE.MeshStandardMaterial({color:0x438daf,roughness:.28,metalness:.08}));water.rotation.x=-Math.PI/2;water.position.y=-.05;scene.add(water);}
createWorld();
function saveWorldEdits(){try{localStorage.setItem(WORLD_KEY,JSON.stringify(worldEdits));}catch(e){showToast('Не удалось сохранить мир: память телефона заполнена');}}
function persistBlock(x,y,z,type){const k=keyOf(x,y,z);worldEdits[k]={x,y,z,type};saveWorldEdits();}
for(const row of Object.values(worldEdits)){if(!row||!Number.isInteger(row.x)||!Number.isInteger(row.y)||!Number.isInteger(row.z))continue;const k=keyOf(row.x,row.y,row.z);if(row.type===null){blocks.delete(k);}else if(blockMaterials[row.type]){blocks.set(k,{x:row.x,y:row.y,z:row.z,type:row.type});}}
rebuildMeshes();
const player={x:0,y:heightAt(0,9)+2.12,z:9,vy:0,yaw:0,pitch:-.08,grounded:false};const keys=new Set();let selectedBlock='grass',active=false,toastTimer=0,woodCount=0;const damage=new Map();let joystickVector={x:0,y:0};
function showToast(s){toastEl.textContent=s;toastEl.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.add('hidden'),1400);}
function updateCamera(){camera.position.set(player.x,player.y,player.z);camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;}
function setSelected(t){selectedBlock=t;selectedNameEl.textContent=blockNames[t];document.querySelectorAll('.slot').forEach(s=>s.classList.toggle('selected',s.dataset.block===t));}
function targetBlock(){raycaster.setFromCamera(center,camera);const hits=raycaster.intersectObjects([...meshes.values()],false);return hits[0]||null;}
function editBlock(place){const hit=targetBlock();if(!hit||hit.instanceId===undefined)return;const list=hit.object.userData.blocks,b=list[hit.instanceId];if(!b)return;if(place){const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld),x=b.x+Math.round(n.x),y=b.y+Math.round(n.y),z=b.z+Math.round(n.z);const playerNear=Math.abs(x-player.x)<.75&&Math.abs(z-player.z)<.75&&Math.abs(y-player.y)<1.8;if(playerNear)return showToast('Сюда нельзя поставить блок');if(addBlock(x,y,z,selectedBlock)){persistBlock(x,y,z,selectedBlock);showToast('Блок установлен');}return;}
const k=keyOf(b.x,b.y,b.z),hits=(damage.get(k)||0)+1;damage.set(k,hits);const needed=b.type==='wood'?5:b.type==='leaves'?2:1;if(hits<needed)return showToast(b.type==='wood'?`Рубим дерево: ${hits}/5`:'Блок повреждён');damage.delete(k);if(removeBlock(b.x,b.y,b.z)){persistBlock(b.x,b.y,b.z,null);if(b.type==='wood'){woodCount++;showToast('Добыта древесина: '+woodCount);}else showToast('Блок сломан');}}
function collides(x,z,eyeY){const r=.29,feet=eyeY-1.62,head=eyeY;for(let bx=Math.floor(x-r-.5);bx<=Math.floor(x+r+.5);bx++)for(let bz=Math.floor(z-r-.5);bz<=Math.floor(z+r+.5);bz++)for(let by=Math.floor(feet-.5);by<=Math.floor(head+.5);by++){const b=blocks.get(keyOf(bx,by,bz));if(!b||b.type==='leaves')continue;if(Math.abs(x-bx)<r+.5&&Math.abs(z-bz)<r+.5&&feet<by+.5&&head>by-.5)return true;}return false;}
function enterWorld(){if(isTouchDevice){const root=document.documentElement;if(root.requestFullscreen){root.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{});}else{screen.orientation?.lock?.('landscape')?.catch?.(()=>{});}}intro.classList.add('hidden');pausePanel.classList.add('hidden');hud.classList.remove('hidden');crosshair.classList.remove('hidden');if(isTouchDevice)mobileControls.classList.remove('hidden');active=true;renderer.domElement.requestPointerLock?.();updateCamera();}
function leaveWorld(){active=false;document.exitPointerLock?.();hud.classList.add('hidden');crosshair.classList.add('hidden');mobileControls.classList.add('hidden');pausePanel.classList.add('hidden');intro.classList.remove('hidden');}
startButton.addEventListener('click',enterWorld);resumeButton.addEventListener('click',enterWorld);exitButton.addEventListener('click',leaveWorld);
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===renderer.domElement){active=true;pausePanel.classList.add('hidden');hud.classList.remove('hidden');crosshair.classList.remove('hidden');}else if(active&&!isTouchDevice){active=false;pausePanel.classList.remove('hidden');hud.classList.add('hidden');crosshair.classList.add('hidden');}});
document.addEventListener('mousemove',e=>{if(!active||document.pointerLockElement!==renderer.domElement)return;player.yaw-=e.movementX*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.0022,-1.48,1.48);});
document.addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code.startsWith('Digit')){const i=Number(e.code.slice(5))-1,types=['grass','dirt','stone','wood','sand'];if(types[i])setSelected(types[i]);}if(e.code==='Space'&&player.grounded&&active){player.vy=7.2;player.grounded=false;}});
document.addEventListener('keyup',e=>keys.delete(e.code));
let lastTouch=null;renderer.domElement.addEventListener('touchstart',e=>{if(!active||!isTouchDevice||e.target.closest('button')||e.target.closest('#joystick'))return;const t=e.changedTouches[0];if(t.clientX<innerWidth*.42)return;lastTouch={x:t.clientX,y:t.clientY};},{passive:true});
renderer.domElement.addEventListener('touchmove',e=>{if(!active||!isTouchDevice||!lastTouch)return;const t=e.changedTouches[0];player.yaw-=(t.clientX-lastTouch.x)*.003;player.pitch=THREE.MathUtils.clamp(player.pitch-(t.clientY-lastTouch.y)*.003,-1.48,1.48);lastTouch={x:t.clientX,y:t.clientY};e.preventDefault();},{passive:false});renderer.domElement.addEventListener('touchend',()=>lastTouch=null);
const joystick=document.querySelector('#joystick'),joystickKnob=document.querySelector('#joystick-knob');let joystickPointer=null;
function setJoystick(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,max=r.width*.32;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joystickVector={x:dx/max,y:dy/max};joystickKnob.style.transform=`translate(${dx}px,${dy}px)`;}
function resetJoystick(){joystickPointer=null;joystickVector={x:0,y:0};joystickKnob.style.transform='translate(0,0)';}
joystick.addEventListener('pointerdown',e=>{if(!active)return;e.preventDefault();joystickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);setJoystick(e);});
joystick.addEventListener('pointermove',e=>{if(e.pointerId===joystickPointer)setJoystick(e);});
joystick.addEventListener('pointerup',e=>{if(e.pointerId===joystickPointer)resetJoystick();});
joystick.addEventListener('pointercancel',resetJoystick);
document.querySelector('#touch-jump').addEventListener('pointerdown',e=>{e.preventDefault();if(active&&player.grounded){player.vy=7.2;player.grounded=false;}});
document.querySelector('#touch-break').addEventListener('pointerdown',e=>{e.preventDefault();if(active)editBlock(false);});document.querySelector('#touch-place').addEventListener('pointerdown',e=>{e.preventDefault();if(active)editBlock(true);});
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('mousedown',e=>{if(!active||document.pointerLockElement!==renderer.domElement)return;if(e.button===0)editBlock(false);if(e.button===2)editBlock(true);});
document.querySelectorAll('.slot').forEach(s=>s.addEventListener('click',()=>setSelected(s.dataset.block)));
const clock=new THREE.Clock();function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(active){const forward=Math.max(-1,Math.min(1,(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-joystickVector.y)),side=Math.max(-1,Math.min(1,(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystickVector.x)),speed=keys.has('ShiftLeft')?7:4.5,len=Math.hypot(forward,side)||1,f=forward/len,s=side/len;const dx=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*speed*dt,dz=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*s)*speed*dt;let nx=player.x+dx;if(!collides(nx,player.z,player.y))player.x=nx;let nz=player.z+dz;if(!collides(player.x,nz,player.y))player.z=nz;player.x=THREE.MathUtils.clamp(player.x,-44,44);player.z=THREE.MathUtils.clamp(player.z,-44,44);const floor=heightAt(Math.round(player.x),Math.round(player.z))+2.12;player.vy-=19*dt;let nextY=player.y+player.vy*dt;if(player.vy<=0&&nextY<=floor){nextY=floor;player.vy=0;player.grounded=true;}else player.grounded=false;player.y=nextY;updateCamera();coordsEl.textContent=`X: ${Math.round(player.x)}  Y: ${Math.round(player.y)}  Z: ${Math.round(player.z)} · ДЕРЕВО: ${woodCount}`;}renderer.render(scene,camera);}
animate();window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
window.addEventListener('load',()=>{loading.style.opacity='0';setTimeout(()=>loading.remove(),400);});
