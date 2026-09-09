import {validSelection} from './room-catalog.ts';
import type {Selection} from './room-catalog.ts';
export type EnquiryInput={name:string;contact:string;location:string;notes:string;selection:Selection};
export function enquiryInput(data:FormData):EnquiryInput {
 const field=(name:string,min:number,max:number)=>{const v=data.get(name);if(typeof v!=='string'||v.trim().length<min||v.length>max)throw Error('Preencha corretamente os dados do pedido.');return v.trim();};
 const name=field('name',2,100),contact=field('contact',5,160),location=field('location',2,160),notes=field('notes',0,1500);
 if(data.get('consent')!=='yes')throw Error('É necessário autorizar o tratamento do pedido.');
 let selection:unknown;try{selection=JSON.parse(field('selection',2,300));}catch{throw Error('Escolha um ambiente, uma cor e um acabamento válidos.');}
 if(!validSelection(selection))throw Error('Escolha um ambiente, uma cor e um acabamento válidos.');
 return {name,contact,location,notes,selection};
}
// JPEG dimensions are checked before storage; uploaded SVG/HTML is never served.
export function validJpeg(bytes:Uint8Array){
 if(bytes.length<20||bytes.length>4*1024*1024||bytes[0]!==255||bytes[1]!==216||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return false;
 let offset=2;
 while(offset+4<bytes.length){
  if(bytes[offset++]!==255)return false;
  while(bytes[offset]===255)offset++;
  const marker=bytes[offset++];if(marker===0xda||marker===0xd9)return false;
  const length=bytes[offset]*256+bytes[offset+1];if(length<2||offset+length>bytes.length)return false;
  if([0xc0,0xc1,0xc2].includes(marker)){
   if(length<8)return false;const h=bytes[offset+3]*256+bytes[offset+4],w=bytes[offset+5]*256+bytes[offset+6];return w>=100&&h>=100&&w<=1600&&h<=1600&&w*h<=2560000;
  }offset+=length;
 }return false;
}
