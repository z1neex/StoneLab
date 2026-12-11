import * as THREE from "three";
import {BLOCKS} from "./blocks.js";
export const CHUNK=16,HEIGHT=64;
const idx=(x,y,z)=>x+CHUNK*(z+CHUNK*y);
const hash=(x,z,s)=>{let n=Math.imul(x,374761393)+Math.imul(z,668265263)+s*1442695041;n=(n^(n>>>13))*1274126177;return((n^(n>>>16))>>>0)/4294967295;};
const smooth=t=>t*t*(3-2*t);
function noise(x,z,s){const ix=Math.floor(x),iz=Math.floor(z),fx=smooth(x-ix),fz=smooth(z-iz),a=hash(ix,iz,s),b=hash(ix+1,iz,s),c=hash(ix,iz+1,s),d=hash(ix+1,iz+1,s);return(a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz;}
const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const QUADS=[[[1,0,0],[1,1,0],[1,1,1],[1,0,1]],[[-1,0,1],[-1,1,1],[-1,1,0],[-1,0,0]],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]];
const SHADE=[.82,.72,1,.55,.88,.68];
export class World{
 constructor(scene,seed=1){this.scene=scene;this.seed=seed;this.chunks=new Map();this.edits=new Map();}
 key(x,z){return x+","+z;}
 get(x,y,z){if(y<0)return 3;if(y>=HEIGHT)return 0;const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),c=this.chunks.get(this.key(cx,cz));if(!c)return 0;return c.data[idx((x%CHUNK+CHUNK)%CHUNK,y,(z%CHUNK+CHUNK)%CHUNK)];}
 heightAt(x,z){const n=noise(x*.035,z*.035,this.seed)*.65+noise(x*.009,z*.009,this.seed+7)*.35;return Math.max(5,Math.floor(17+n*20));}
 biomeAt(x,z){const n=noise(x*.012,z*.012,this.seed+91);return n<.28?"desert":n>.68?"forest":"plains";}
 generate(cx,cz){const key=this.key(cx,cz);if(this.chunks.has(key))return;const data=new Uint8Array(CHUNK*HEIGHT*CHUNK);
  for(let lx=0;lx<CHUNK;lx++)for(let lz=0;lz<CHUNK;lz++){const x=cx*CHUNK+lx,z=cz*CHUNK+lz,h=this.heightAt(x,z),biome=this.biomeAt(x,z);
   for(let y=0;y<=h;y++){let id=y===h?(biome==="desert"?6:1):y>h-4?2:3;if(y<h-5&&y>3&&noise(x*.12+y*.017,z*.12+y*.013,this.seed+y)>.79)id=0;if(y<h-5&&id===3){const r=hash(x+y*11,z-y*7,this.seed);if(r>.985)id=8;else if(r>.963)id=7;}data[idx(lx,y,lz)]=id;}
   if(biome!=="desert"&&hash(x,z,this.seed+5)>.982&&h<HEIGHT-8){for(let y=h+1;y<=h+4;y++)data[idx(lx,y,lz)]=4;for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=2;dy<=5;dy++){const ax=lx+dx,az=lz+dz;if(Math.abs(dx)+Math.abs(dz)+(dy===5?1:0)<5&&ax>=0&&ax<CHUNK&&az>=0&&az<CHUNK&&data[idx(ax,h+dy,az)]===0)data[idx(ax,h+dy,az)]=5;}}
   if(biome==="desert"&&h<HEIGHT-2&&hash(x,z,this.seed+22)>.97)data[idx(lx,h+1,lz)]=11;
  }
  for(const [k,v] of this.edits){const p=k.split(",").map(Number);if(Math.floor(p[0]/CHUNK)===cx&&Math.floor(p[2]/CHUNK)===cz&&p[1]>=0&&p[1]<HEIGHT)data[idx((p[0]%CHUNK+CHUNK)%CHUNK,p[1],(p[2]%CHUNK+CHUNK)%CHUNK)]=v;}
  this.chunks.set(key,{cx,cz,data,mesh:null});
 }
 buildMesh(c){if(c.mesh){this.scene.remove(c.mesh);c.mesh.geometry.dispose();}const pos=[],norm=[],col=[],indices=[];
  for(let y=0;y<HEIGHT;y++)for(let z=0;z<CHUNK;z++)for(let x=0;x<CHUNK;x++){const id=c.data[idx(x,y,z)];if(!id)continue;const block=BLOCKS[id],wx=c.cx*CHUNK+x,wz=c.cz*CHUNK+z;
   for(let f=0;f<6;f++){const d=DIRS[f],nid=this.get(wx+d[0],y+d[1],wz+d[2]);if(nid!==0&&!(block.transparent&&!BLOCKS[nid]?.transparent))continue;const base=pos.length/3,shade=SHADE[f],seedNoise=hash(wx*7+f,y*13+wz,this.seed+id),variation=.91+seedNoise*.16,color=new THREE.Color(block.color).multiplyScalar(shade*variation);for(let vi=0;vi<QUADS[f].length;vi++){const v=QUADS[f][vi],facet=vi===1||vi===3?1.025:.985;pos.push(wx+v[0],y+v[1],wz+v[2]);norm.push(...d);col.push(color.r*facet,color.g*facet,color.b*facet);}indices.push(base,base+1,base+2,base,base+2,base+3);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(norm,3));g.setAttribute("color",new THREE.Float32BufferAttribute(col,3));g.setIndex(indices);g.computeBoundingSphere();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0}));m.frustumCulled=true;m.castShadow=true;m.receiveShadow=true;c.mesh=m;this.scene.add(m);
 }
 rebuildAround(cx,cz){for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const c=this.chunks.get(this.key(cx+dx,cz+dz));if(c)this.buildMesh(c);}}
 updateAround(x,z,r=2){const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),created=[];for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(!this.chunks.has(this.key(cx+dx,cz+dz))){this.generate(cx+dx,cz+dz);created.push([cx+dx,cz+dz]);}}if(created.length){const set=new Set();for(const [x0,z0] of created){set.add(this.key(x0,z0));for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])set.add(this.key(x0+dx,z0+dz));}for(const k of set){const c=this.chunks.get(k);if(c)this.buildMesh(c);}}}
 set(x,y,z,id){if(y<0||y>=HEIGHT)return;const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),c=this.chunks.get(this.key(cx,cz));if(!c)return;c.data[idx((x%CHUNK+CHUNK)%CHUNK,y,(z%CHUNK+CHUNK)%CHUNK)]=id;this.edits.set(x+","+y+","+z,id);this.rebuildAround(cx,cz);}
 disposeFar(x,z,r=4){const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);for(const [k,c] of this.chunks){if(Math.abs(c.cx-cx)>r||Math.abs(c.cz-cz)>r){if(c.mesh){this.scene.remove(c.mesh);c.mesh.geometry.dispose();}this.chunks.delete(k);}}}
 exportEdits(){return[...this.edits.entries()];}
 importEdits(entries){this.edits=new Map(entries||[]);}
}