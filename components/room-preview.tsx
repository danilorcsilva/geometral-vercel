'use client';
import {useEffect,useRef,useState} from 'react';
import {ROOMS,selectionLabel} from '@/lib/room-catalog';
import type {Selection} from '@/lib/room-catalog';
import {renderRoom} from '@/lib/room-render';
export default function RoomPreview({selection,original=false}:{selection:Selection;original?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),cache=useRef<Record<string,ImageData>>({});
 const [state,setState]=useState('A abrir o ambiente…');
 useEffect(()=>{
  let active=true;const room=ROOMS.find(r=>r.id===selection.room);if(!room)return;
  async function draw(){
   setState('A preparar a pré-visualização…');
   try{
    let source=cache.current[room!.id];
    if(!source){const img=new Image();img.src=room!.image;await img.decode();const buffer=document.createElement('canvas');buffer.width=1536;buffer.height=1024;const ctx=buffer.getContext('2d');if(!ctx)throw Error();ctx.drawImage(img,0,0,1536,1024);source=ctx.getImageData(0,0,1536,1024);cache.current[room!.id]=source;}
    if(!active)return;const ctx=ref.current?.getContext('2d');if(!ctx)throw Error();
    ctx.putImageData(original?source:new ImageData(renderRoom(source.data,1536,1024,selection),1536,1024),0,0);setState('');
   }catch{if(active)setState('Não foi possível abrir este ambiente. Atualize a página para tentar novamente.');}
  }
  void draw();return()=>{active=false;};
 },[selection,original]);
 return <figure className="room-preview"><canvas width={1536} height={1024} ref={ref} aria-label={original?'Ambiente original':selectionLabel(selection)}/>{state&&<p aria-live="polite" className="room-loading">{state}</p>}<figcaption>Ambiente ilustrativo · Parede preparada para experimentar cores</figcaption></figure>;
}
