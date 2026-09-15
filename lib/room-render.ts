import {contains,recolor} from './paint.ts';
import {COLOURS,ROOMS} from './room-catalog.ts';
import type {Selection} from './room-catalog.ts';
// Smooth, seeded fields avoid periodic bands and remain stable across preview sizes.
function hash(x:number,y:number){let n=Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function field(x:number,y:number){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
export function materialShade(finish:string,u:number,v:number){
 const warp=field(u*7+13,v*7+29),cloud=field(u*16+warp*3,v*12+warp*2);
 if(finish==='cal')return 1+(cloud-.5)*.42+(field(u*39+v*9,v*31-u*12)-.5)*.15+(field(u*230,v*210)-.5)*.025;
 if(finish==='esponja'){const pores=field(u*145+warp*5,v*145+warp*5),dabs=field(u*46+warp*4,v*46);return 1+(cloud-.5)*.16+(dabs-.5)*.30+(Math.pow(pores,2)-.30)*.24;}
 return 1;
}
export function renderMaterial(width:number,height:number,hex:string,finish:string){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),out=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4,shade=materialShade(finish,x/width,y/height);for(let c=0;c<3;c++)out[i+c]=rgb[c]*shade;out[i+3]=255;}return out;}
export function renderRoom(source:Uint8ClampedArray,width:number,height:number,selection:Selection){
 const room=ROOMS.find(r=>r.id===selection.room),colour=COLOURS.find(c=>c.id===selection.colour);
 if(!room||!colour)throw new Error('Ambiente inválido.');
 const polygon=room.wall.map(([x,y])=>({x,y})),mask=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(contains({x:(x+.5)/width,y:(y+.5)/height},polygon))mask[y*width+x]=1;
 const output=recolor(source,width,height,[{id:1,mask,color:colour.hex}]);
 // Repeatable material previews. These are visual references, not branded finishes.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
  const i=y*width+x;if(!mask[i])continue;
  const u=x/width,v=y/height,noise=((Math.imul(x+17,374761393)^Math.imul(y+31,668265263))>>>0)/4294967295-.5;
  let shade=1;
  if(selection.finish==='acetinado')shade=1+.12*Math.exp(-((u-.3)**2+(v-.2)**2)*8);
  if(selection.finish==='areado')shade=1+noise*.15;
  if(selection.finish==='cal'||selection.finish==='esponja')shade=materialShade(selection.finish,u,v);
  if(selection.finish==='estuque')shade=1+.055*Math.sin((u+v)*60+Math.sin(v*25)*2)+noise*.025;
  if(selection.finish==='metalizado')shade=1+.16*Math.sin(u*8+v*2)+noise*.10;
  for(let c=0;c<3;c++)output[i*4+c]=Math.max(0,Math.min(255,output[i*4+c]*shade));
 }
 return output;
}
