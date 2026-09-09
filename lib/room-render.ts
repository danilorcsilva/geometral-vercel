import {contains,recolor} from './paint.ts';
import {COLOURS,ROOMS} from './room-catalog.ts';
import type {Selection} from './room-catalog.ts';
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
  if(selection.finish==='cal')shade=1+.045*Math.sin(u*35+Math.sin(v*22)*2)+.035*Math.sin(v*41+u*14);
  if(selection.finish==='estuque')shade=1+.055*Math.sin((u+v)*60+Math.sin(v*25)*2)+noise*.025;
  if(selection.finish==='metalizado')shade=1+.16*Math.sin(u*8+v*2)+noise*.10;
  for(let c=0;c<3;c++)output[i*4+c]=Math.max(0,Math.min(255,output[i*4+c]*shade));
 }
 return output;
}
