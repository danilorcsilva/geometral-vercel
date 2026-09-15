 'use client';
import {useEffect,useRef} from 'react';
import {renderMaterial} from '@/lib/room-render';
export default function MaterialSwatch({hex,finish}:{hex:string;finish:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const ctx=ref.current?.getContext('2d');if(ctx)ctx.putImageData(new ImageData(renderMaterial(360,180,hex,finish),360,180),0,0);},[hex,finish]);
 return <canvas ref={ref} width={360} height={180} aria-hidden="true" style={{background:hex}}/>;
}
