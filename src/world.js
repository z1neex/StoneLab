import * as THREE from 'three';
const SIZE=64,HEIGHT=40,CHUNK=16;
const palette={1:0x5e9f45,2:0x93603a,3:0x858b91,4:0x98633b,5:0x438e49,6:0xd6c07c,7:0x438fbd,8:0x34383d,9:0xc2a28a,10:0xc58a4c,11:0x777d83};
const faces=[{n:[1,0,0],v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},{n:[-1,0,0],v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]},{n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},{n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},{n:[0,0,1],v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]},{n:[0,0,-1],v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]}];
export class World{
 constructor(scene){this.scene=scene;this.data=new Uint8Array(SIZE*HEIGHT*SIZE);this.meshes=[];this.chunkMeshes=new Map();this.changes=new Map();this.seed=93842;this.generate();this.rebuildAll()}
 key(x,y,z){return x+','+y+','+z}inside(x,y,z){return x>=0&&x<SIZE&&y>=0&&y<HEIGHT&&z>=0&&z<SIZE}index(x,y,z){return(y*SIZE+z)*SIZE+x}
 get(x,y,z){if(!this.inside(x,y,z))return y<0?3:0;return this.data[this.index(x,y,z)]}
 rawSet(x,y,z,id){if(this.inside(x,y,z))this.data[this.index(x,y,z)]=id}
 noise(x,z){const s=this.seed;const v=Math.sin(x*12.9898+z*78.233+s*.001)*43758.5453;return v-Math.floor(v)}
 heightAt(x,z){const wave=Math.sin(x*.105)*2.8+Math.cos(z*.13)*2.4+Math.sin((x+z)*.055)*2.6;const hills=(this.noise(Math.floor(x/7),Math.floor(z/7))-.5)*5;return Math.max(5,Math.min(29,Math.floor(13+wave+hills)))}
 generate(){for(let x=0;x<SIZE;x++)for(let z=0;z<SIZE;z++){const h=this.heightAt(x,z);for(let y=0;y<HEIGHT;y++){let id=0;if(y===h)id=1;else if(y<h&&y>=h-4)id=2;else if(y<h-4)id=3;if(y<h-5&&y>3&&this.noise(x*2+y*3,z*2-y*2)>.86)id=0;if(y<h-5&&y>3&&this.noise(x*5+y,z*5)>.96)id=this.noise(x+y,z-y)>.5?8:9;this.rawSet(x,y,z,id)}}
 // ponds at low areas
 for(let x=7;x<SIZE-7;x+=17)for(let z=8;z<SIZE-8;z+=19){const h=this.heightAt(x,z);if(h<16)for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(dx*dx+dz*dz<6){this.rawSet(x+dx,h,z+dz,7);this.rawSet(x+dx,h+1,z+dz,0)}}
 // trees
 for(let x=3;x<SIZE-3;x+=4)for(let z=3;z<SIZE-3;z+=4){if(this.noise(x,z)>.84){const h=this.heightAt(x,z);if(this.get(x,h,z)!==1)continue;const trunk=3+Math.floor(this.noise(z,x)*3);for(let y=1;y<=trunk;y++)this.rawSet(x,h+y,z,4);for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=trunk-1;dy<=trunk+2;dy++)if(Math.abs(dx)+Math.abs(dz)+Math.abs(dy-trunk)<5&&this.get(x+dx,h+dy,z+dz)===0)this.rawSet(x+dx,h+dy,z+dz,5)}}}
 loadChanges(changes){for(const c of changes){this.rawSet(c.x,c.y,c.z,c.id);this.changes.set(this.key(c.x,c.y,c.z),c.id)}this.rebuildAll()}
 exportChanges(){return[...this.changes.entries()].map(([key,id])=>{const [x,y,z]=key.split(',').map(Number);return{x,y,z,id}})}
 set(x,y,z,id){if(!this.inside(x,y,z))return;this.rawSet(x,y,z,id);this.changes.set(this.key(x,y,z),id);this.rebuildAround(x,z)}
 rebuildAll(){for(let cz=0;cz<SIZE/CHUNK;cz++)for(let cx=0;cx<SIZE/CHUNK;cx++)this.rebuildChunk(cx,cz)}
 rebuildAround(x,z){const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);this.rebuildChunk(cx,cz);if(x%CHUNK===0)this.rebuildChunk(cx-1,cz);if(x%CHUNK===CHUNK-1)this.rebuildChunk(cx+1,cz);if(z%CHUNK===0)this.rebuildChunk(cx,cz-1);if(z%CHUNK===CHUNK-1)this.rebuildChunk(cx,cz+1)}
 rebuildChunk(cx,cz){if(cx<0||cz<0||cx>=SIZE/CHUNK||cz>=SIZE/CHUNK)return;const key=cx+','+cz,old=this.chunkMeshes.get(key);if(old){this.scene.remove(old);old.geometry.dispose();this.chunkMeshes.delete(key)}const pos=[],col=[],norm=[],indices=[];const x0=cx*CHUNK,z0=cz*CHUNK;
 for(let x=x0;x<x0+CHUNK;x++)for(let z=z0;z<z0+CHUNK;z++)for(let y=0;y<HEIGHT;y++){const id=this.get(x,y,z);if(!id)continue;for(const f of faces){const nx=x+f.n[0],ny=y+f.n[1],nz=z+f.n[2],near=this.get(nx,ny,nz);if(near!==0&&!(near===7&&id!==7))continue;if(id===7&&near===7)continue;const shade=f.n[1]===1?1:f.n[1]===-1?.55:f.n[0]!==0?.78:.88;const base=new THREE.Color(palette[id]||0xffffff);base.multiplyScalar(shade);const baseIndex=pos.length/3;for(const v of f.v){pos.push(x+v[0],y+v[1],z+v[2]);col.push(base.r,base.g,base.b);norm.push(...f.n)}indices.push(baseIndex,baseIndex+1,baseIndex+2,baseIndex,baseIndex+2,baseIndex+3)}}
 if(!pos.length)return;const geo=new THREE.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));mesh.frustumCulled=true;mesh.userData.chunk=key;this.scene.add(mesh);this.chunkMeshes.set(key,mesh);this.meshes=[...this.chunkMeshes.values()]}
}