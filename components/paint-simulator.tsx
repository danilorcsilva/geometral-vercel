'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, PointerEvent } from 'react';
import { Camera, Upload, Check, Trash2, Download, Share2, MessageCircle, Eye, X, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_BYTES, PALETTE, colorLabel, photoType, quoteMessage, recolor, selectSurface, validPolygon } from '@/lib/paint';
import { clipSurface, surfaceQuad } from '@/lib/surface-geometry';
import type { Point, Wall } from '@/lib/paint';
// Vite's ?worker plugin supplies a default constructor, not the source module.
// oxlint-disable-next-line import/default
import SurfaceWorker from '../workers/surface.worker?worker';

type Photo = { pixels: ImageData; modelPixels: Uint8ClampedArray; width: number; height: number; key: number };
type Export = { file: File; url: string; signature: string };
type DetectionReply = {id:number;status:'progress'|'complete'|'error';message?:string;labels?:Uint8Array};

export default function PaintSimulator() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [walls, setWalls] = useState<Wall[]>([]);
  const [draft, setDraft] = useState<Wall | null>(null);
  const [labels, setLabels] = useState<Uint8Array | null>(null);
  const [color, setColor] = useState('#9ba58e');
  const [original, setOriginal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [location, setLocation] = useState('');
  const [exported, setExported] = useState<Export | null>(null);
  const [cursor, setCursor] = useState<Point>({ x: .5, y: .5 });
  const [keyboard, setKeyboard] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const loadId = useRef(0);
  const nextWall = useRef(1);
  const worker = useRef<Worker | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerStart = useRef<{x:number;y:number} | null>(null);
  const draggingCorner = useRef<number | null>(null);
  const busy=loading||detecting;
  const previewWalls=useMemo(()=>draft?[...walls.filter(w=>w.id!==draft.id),draft]:walls,[walls,draft]);
  const exportSignature = JSON.stringify([photo?.key, walls.map(w=>[w.id,w.color,w.points])]);
  const ready = !!exported && exported.signature === exportSignature && !busy && !draft && walls.length > 0;
  const text = quoteMessage(walls, location);

  useEffect(() => () => { loadId.current++; worker.current?.terminate(); if(timeout.current)clearTimeout(timeout.current); }, []);

  function detectionFailed(message:string) {
    setDetecting(false);setLabels(null);setError(message);setNotice('');
    worker.current?.terminate();worker.current=null;
    if(timeout.current)clearTimeout(timeout.current);
  }
  function analyse(image:Photo) {
    setDetecting(true);setLabels(null);setError('');setNotice('A preparar a deteção automática…');
    if(timeout.current)clearTimeout(timeout.current);
    try {
      if(!worker.current)worker.current=new SurfaceWorker();
      worker.current.onmessage=({data}:MessageEvent<DetectionReply>)=>{
        if(data.id!==loadId.current)return;
        if(data.status==='progress'){setNotice(data.message??'A analisar…');return;}
        if(timeout.current)clearTimeout(timeout.current);
        if(data.status==='error'||!data.labels){detectionFailed(data.message??'A deteção falhou. Tente novamente.');return;}
        setLabels(data.labels);setDetecting(false);
        setNotice(data.labels.some(v=>v>0)?'Deteção concluída. Clique numa parede ou no teto para experimentar uma cor.':'Não foram identificadas superfícies com confiança suficiente. Experimente uma fotografia mais frontal e bem iluminada.');
      };
      worker.current.onerror=()=>detectionFailed('A deteção não conseguiu iniciar neste navegador. Tente novamente ou use outro navegador.');
      timeout.current=setTimeout(()=>detectionFailed('A deteção demorou demasiado. Verifique a ligação e tente novamente.'),240_000);
      const pixels=new Uint8ClampedArray(image.modelPixels);
      worker.current.postMessage({id:image.key,pixels,width:image.width,height:image.height},[pixels.buffer]);
    }catch{detectionFailed('Não foi possível carregar o motor de deteção. Atualize a página e tente novamente.');}
  }

  async function loadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];event.target.value = '';if (!file) return;
    const id = ++loadId.current;
    setLoading(true); setError(''); setNotice('A preparar a fotografia…');
    let bitmap: ImageBitmap | undefined;
    try {
      if (file.size === 0 || file.size > MAX_BYTES) throw new Error('Escolha uma fotografia com até 12 MB.');
      const type = photoType(new Uint8Array(await file.slice(0,12).arrayBuffer()));
      if (!type || (file.type && file.type !== type)) throw new Error('Use uma fotografia JPG, PNG ou WebP. Para HEIC/HEIF, exporte primeiro como JPG.');
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      if (id !== loadId.current) return;
      if (bitmap.width * bitmap.height > 40_000_000 || bitmap.width < 100 || bitmap.height < 100) throw new Error('Use uma imagem entre 100 × 100 píxeis e 40 megapíxeis.');
      const ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const width = Math.round(bitmap.width * ratio), height = Math.round(bitmap.height * ratio);
      const buffer = document.createElement('canvas'); buffer.width = width; buffer.height = height;
      const ctx = buffer.getContext('2d');
      if (!ctx) throw new Error('O navegador não conseguiu abrir o editor. Tente outro navegador.');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,width,height); ctx.drawImage(bitmap,0,0,width,height);
      const modelCanvas=document.createElement('canvas');modelCanvas.width=384;modelCanvas.height=384;
      const modelContext=modelCanvas.getContext('2d');if(!modelContext)throw new Error('Não foi possível preparar a análise.');
      modelContext.drawImage(buffer,0,0,384,384);
      const image={pixels:ctx.getImageData(0,0,width,height),modelPixels:modelContext.getImageData(0,0,384,384).data,width,height,key:id};
      setPhoto(image);setWalls([]);setDraft(null);setOriginal(false);nextWall.current=1;
      analyse(image);
    } catch (e) {
      if (id === loadId.current) { setError(e instanceof Error ? e.message : 'Não foi possível abrir esta fotografia.'); setNotice(''); }
    } finally {bitmap?.close();if (id === loadId.current) setLoading(false);}
  }

  useEffect(() => {
    if (!photo) return;
    let active = true;let url: string | undefined;
    const output = document.createElement('canvas');output.width = photo.width; output.height = photo.height;
    const ctx = output.getContext('2d');if (!ctx) return;
    ctx.putImageData(new ImageData(recolor(photo.pixels.data,photo.width,photo.height,walls), photo.width, photo.height), 0, 0);
    const footerHeight = 105 + walls.length * 25;
    const deliverable = document.createElement('canvas');const exportWidth = Math.max(800, photo.width);const scale = exportWidth / photo.width;
    deliverable.width = exportWidth; deliverable.height = Math.round(photo.height * scale) + footerHeight;
    const out = deliverable.getContext('2d');if (!out) return;
    out.drawImage(output, 0, 0, exportWidth, Math.round(photo.height * scale));
    const y = Math.round(photo.height * scale);
    out.fillStyle = '#f5f3ed'; out.fillRect(0,y,exportWidth,footerHeight);
    out.fillStyle = '#243d33'; out.font = 'bold 23px Arial'; out.fillText('GEOMETRAL · O meu projeto de cor',24,y+34);
    out.font = '17px Arial';walls.forEach((wall,i) => out.fillText(`${wall.kind??'Parede'} ${wall.id}: ${colorLabel(wall.color)}`,24,y+64+i*25));
    out.font = '14px Arial'; out.fillText('Pré-visualização aproximada · Confirmar cor em amostra · +351 912 714 277',24,y+footerHeight-18);
    deliverable.toBlob(blob => {
      if (!active) return;
      if (!blob) {setError('Não foi possível preparar a imagem. Experimente outra fotografia.');return;}
      url = URL.createObjectURL(blob);setExported({ file: new File([blob], 'geometral-meu-projeto.jpg', { type: 'image/jpeg' }), url, signature: exportSignature });
    }, 'image/jpeg', .92);
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [photo, walls, exportSignature]);

  useEffect(() => {
    if (!photo || !canvas.current) return;
    const ctx = canvas.current.getContext('2d');if (!ctx) return;
    const bytes=original?new Uint8ClampedArray(photo.pixels.data):recolor(photo.pixels.data,photo.width,photo.height,previewWalls);
    if(!original&&draft?.mask){
      const mask=draft.mask;
      for(let y=1;y<photo.height-1;y++)for(let x=1;x<photo.width-1;x++){
        const i=y*photo.width+x;
        if(mask[i]&&(!mask[i-1]||!mask[i+1]||!mask[i-photo.width]||!mask[i+photo.width])){bytes[i*4]=245;bytes[i*4+1]=220;bytes[i*4+2]=130;}
      }
    }
    ctx.putImageData(new ImageData(bytes,photo.width,photo.height),0,0);
    if(!original&&draft?.points?.length===4) {
      const scale=photo.width/Math.max(1,canvas.current.clientWidth);
      ctx.beginPath();draft.points.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x*photo.width,p.y*photo.height);else ctx.lineTo(p.x*photo.width,p.y*photo.height);});ctx.closePath();
      ctx.strokeStyle='#f5dc82';ctx.lineWidth=2*scale;ctx.stroke();
      draft.points.forEach((p,i)=>{ctx.beginPath();ctx.arc(p.x*photo.width,p.y*photo.height,11*scale,0,Math.PI*2);ctx.fillStyle='#243d33';ctx.fill();ctx.stroke();ctx.fillStyle='#fff';ctx.font=`bold ${12*scale}px Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p.x*photo.width,p.y*photo.height);});
    }
    if (keyboard&&!original) {
      const scale = photo.width / Math.max(1,canvas.current.clientWidth),x=cursor.x*photo.width,y=cursor.y*photo.height;
      ctx.beginPath();ctx.moveTo(x-10*scale,y);ctx.lineTo(x+10*scale,y);ctx.moveTo(x,y-10*scale);ctx.lineTo(x,y+10*scale);ctx.strokeStyle='#fff';ctx.lineWidth=3*scale;ctx.stroke();ctx.strokeStyle='#243d33';ctx.lineWidth=scale;ctx.stroke();
    }
  }, [photo,previewWalls,draft,original,cursor,keyboard]);

  function select(point:Point) {
    if(!photo||!labels||busy)return;
    setOriginal(false);setError('');
    const x=Math.min(photo.width-1,Math.floor(point.x*photo.width)),y=Math.min(photo.height-1,Math.floor(point.y*photo.height));
    const existing=walls.find(w=>w.mask?.[y*photo.width+x]);
    if(existing){setDraft({...existing});setColor(existing.color);setNotice(`${existing.kind} selecionado. Escolha a cor e confirme abaixo da paleta.`);return;}
    if(walls.length>=8){setError('Pode guardar até 8 superfícies nesta fotografia. Remova uma para continuar.');return;}
    const surface=selectSurface(labels,photo.width,photo.height,point);
    if(!surface){setDraft(null);setNotice('Este ponto não foi identificado como parede ou teto. Clique no centro de uma superfície livre.');return;}
    // Confirmed surfaces own their pixels. A second selection cannot recolour them.
    for(const wall of walls)if(wall.mask)for(let i=0;i<surface.mask.length;i++)if(wall.mask[i])surface.mask[i]=0;
    const points=surfaceQuad(surface.mask,photo.pixels.data,photo.width,photo.height,point);
    setDraft({id:nextWall.current,sourceMask:surface.mask,mask:clipSurface(surface.mask,photo.width,photo.height,points),points,kind:surface.kind,color});
    setNotice(`${surface.kind}: limites sugeridos. Se necessário, ajuste os quatro cantos antes de confirmar a cor.`);
  }
  function moveCorner(index:number,point:Point) {
    if(!photo||busy)return;
    setDraft(d=>{
      if(!d?.points||!d.sourceMask)return d;
      const points=d.points.map((p,i)=>i===index?point:p);
      // Reject crossed or collapsed shapes; corner order stays clockwise.
      const cross=points.map((p,i)=>{const a=points[(i+1)%4],b=points[(i+2)%4];return (a.x-p.x)*(b.y-a.y)-(a.y-p.y)*(b.x-a.x);});
      if(!validPolygon(points)||cross.some(v=>v<=0))return d;
      const mask=clipSurface(d.sourceMask,photo.width,photo.height,points);
      if(!mask.some(v=>v))return d;
      return {...d,points,mask};
    });
  }
  function pointerDown(event:PointerEvent<HTMLCanvasElement>) {
    pointerStart.current={x:event.clientX,y:event.clientY};
    if(busy||original||event.button!==0)return;
    const rect=event.currentTarget.getBoundingClientRect();
    const corner=draft?.points?.findIndex(p=>Math.hypot(p.x*rect.width-(event.clientX-rect.left),p.y*rect.height-(event.clientY-rect.top))<24)??-1;
    if(corner>=0){draggingCorner.current=corner;event.currentTarget.setPointerCapture(event.pointerId);event.preventDefault();}
  }
  function pointerMove(event:PointerEvent<HTMLCanvasElement>) {
    if(draggingCorner.current===null)return;
    const rect=event.currentTarget.getBoundingClientRect();
    moveCorner(draggingCorner.current,{x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))});
  }
  function pointer(event:PointerEvent<HTMLCanvasElement>) {
    if(draggingCorner.current!==null){pointerMove(event);draggingCorner.current=null;pointerStart.current=null;return;}
    const start=pointerStart.current;pointerStart.current=null;
    if(event.button!==0||!start||Math.hypot(start.x-event.clientX,start.y-event.clientY)>8)return;
    const rect=event.currentTarget.getBoundingClientRect();setKeyboard(false);
    select({x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))});
  }
  function key(event:KeyboardEvent<HTMLCanvasElement>) {
    if(busy)return;const step=event.shiftKey?.05:.01;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();setKeyboard(true);setCursor(p=>({x:Math.max(0,Math.min(1,p.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0))),y:Math.max(0,Math.min(1,p.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)))}));
    }else if(event.key==='Enter'||event.key===' '){event.preventDefault();select(cursor);}else if(event.key==='Escape'){setDraft(null);}
  }
  function chooseColor(hex:string){setColor(hex);setOriginal(false);setDraft(d=>d?{...d,color:hex}:null);}
  function confirmColor(){if(!draft)return;setWalls(w=>[...w.filter(p=>p.id!==draft.id),draft]);nextWall.current=Math.max(nextWall.current,draft.id+1);setDraft(null);setNotice('Cor confirmada. Clique noutra parede ou no teto, ou continue para o orçamento.');}
  function removeSurface(){if(!draft)return;setWalls(w=>w.filter(p=>p.id!==draft.id));setDraft(null);setNotice('Alteração removida. A superfície recuperou a cor original.');}
  async function share() {
    if (!ready || !exported) return;
    if (!navigator.canShare?.({files:[exported.file]}) || !navigator.share) {setNotice('Este navegador não partilha ficheiros diretamente. Descarregue a imagem e anexe-a na conversa da Geometral.');return;}
    setSharing(true);setError('');
    try {await navigator.share({files:[exported.file],title:'O meu projeto Geometral',text});setNotice('A partilha foi entregue à aplicação escolhida. Confirme o destinatário e o envio no WhatsApp.');}
    catch (e) {setNotice(e instanceof Error && e.name==='AbortError' ? 'Partilha cancelada. O seu projeto continua disponível.' : 'Não foi possível partilhar. Descarregue a imagem e anexe-a no WhatsApp.');}
    finally {setSharing(false);}
  }

  return <section id="simulador" className="wrap simulator" aria-labelledby="simulator-title">
    <div className="section-heading"><div><p className="eyebrow">EXPERIMENTE NO SEU ESPAÇO</p><h2 id="simulator-title">Antes de pintar,<br/><em>veja a diferença.</em></h2></div><p>Fotografe. Clique numa parede ou no teto.<br/>Escolha a cor e confirme a transformação.</p></div>
    <ol className="paint-steps"><li><span>01</span> A sua fotografia</li><li><span>02</span> Seleção automática e cor</li><li><span>03</span> Confirmar e pedir orçamento</li></ol>
    <input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" onChange={loadPhoto} hidden aria-label="Escolher fotografia"/>
    <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={loadPhoto} hidden aria-label="Tirar fotografia"/>
    <div className="paint-upload-actions"><Button variant="outline" onClick={()=>gallery.current?.click()} disabled={busy}><Upload/>{photo?'Trocar fotografia':'Carregar fotografia'}</Button><Button variant="outline" onClick={()=>camera.current?.click()} disabled={busy}><Camera/>Tirar fotografia</Button><span>JPG, PNG ou WebP · Até 12 MB</span></div>
    <p className="paint-hint">Na primeira utilização, a deteção descarrega cerca de 215 MB. Prefira uma ligação Wi-Fi. A fotografia mantém-se neste dispositivo.</p>
    {photo&&<p className="paint-hint">Guarde o resultado antes de trocar a fotografia.</p>}
    <div className="paint-live" aria-live="polite" aria-atomic="true">{notice}</div>
    {error&&<p className="paint-error" role="alert">{error}</p>}
    {detecting&&<Button variant="outline" onClick={()=>detectionFailed('Análise cancelada. Pode tentar novamente ou trocar a fotografia.')}><X/>Cancelar análise</Button>}
    {photo&&!busy&&!labels&&<Button variant="outline" onClick={()=>analyse({...photo,key:loadId.current})}><RefreshCw/>Tentar deteção novamente</Button>}
    {!photo?<div className="paint-empty"><Camera size={40}/><h3>A sua casa, com uma nova cor.</h3><p>Escolha uma fotografia bem iluminada, com paredes e teto visíveis.<br/>As superfícies são identificadas automaticamente.</p></div>:<div className="paint-workspace" aria-busy={busy}>
      <div className="paint-stage"><div className="paint-stage-header"><strong>{busy?'A identificar superfícies':original?'Fotografia original':draft?`${draft.kind} selecionado`:'Clique numa parede ou no teto'}</strong><Button variant="outline" onClick={()=>setOriginal(v=>!v)} disabled={busy} aria-pressed={original}><Eye/>{original?'Ver cores':'Ver original'}</Button></div>
        <canvas ref={canvas} width={photo.width} height={photo.height} className="paint-canvas marking" style={{touchAction:draft?'none':'pan-y'}} tabIndex={0} aria-label="Fotografia: clique numa parede ou no teto. Com o teclado, use as setas e Enter para selecionar." aria-describedby="paint-instructions" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointer} onPointerCancel={()=>{pointerStart.current=null;draggingCorner.current=null;}} onKeyDown={key}>O seu navegador precisa de suportar canvas para editar a fotografia.</canvas>
        <p id="paint-instructions" className="paint-hint">Clique numa parede ou no teto. O contorno de quatro lados limita a área; os objetos reconhecidos ficam protegidos. Arraste os cantos numerados para alinhar o contorno com a parede, incluindo a perspetiva.</p>
        {draft?.points&&<details className="paint-key-help"><summary>Ajustar os quatro cantos com precisão</summary><p>Use estes controlos ou arraste os cantos na fotografia. A cor fica limitada à área reconhecida como parede ou teto.</p>{draft.points.map((p,i)=><fieldset key={i} style={{marginBlock:12,border:0,padding:0}}><legend>Canto {i+1}</legend>{(['x','y'] as const).map(axis=><label key={axis} style={{display:'flex',gap:12,alignItems:'center'}}>{axis==='x'?'Horizontal':'Vertical'}<input style={{flex:1,minWidth:0}} type="range" min="0" max="100" step="0.5" value={p[axis]*100} aria-label={`Canto ${i+1}: ${axis==='x'?'horizontal':'vertical'}`} onChange={e=>moveCorner(i,{...p,[axis]:Number(e.target.value)/100})}/><output>{Math.round(p[axis]*100)}%</output></label>)}</fieldset>)}</details>}
        <details className="paint-key-help"><summary>Selecionar com o teclado</summary><p>Foque a fotografia. Use as setas para mover o cursor, Shift + seta para passos maiores e Enter para selecionar a superfície. Escape cancela a alteração. Use Tab para chegar às cores e ao botão de confirmação.</p></details>
      </div>
      <aside className="paint-controls" aria-label="Cores e pedido de orçamento"><h3>A sua escolha de cor</h3><p className="paint-hint">{draft?`${draft.kind} ${draft.id} · escolha uma cor`:'Clique primeiro numa parede ou no teto.'}</p>
        <div className="paint-wall-list">{walls.map(w=><Button variant="outline" key={w.id} aria-pressed={draft?.id===w.id} disabled={busy} onClick={()=>{setDraft({...w});setColor(w.color);setOriginal(false);}}><span className="paint-dot" style={{background:w.color}}/>{w.kind} {w.id}</Button>)}</div>
        <div className="paint-colors">{PALETTE.map(c=><button type="button" key={c.hex} aria-pressed={color===c.hex} className="paint-color" onClick={()=>chooseColor(c.hex)} disabled={busy||!draft}><span style={{background:c.hex}}/>{c.name}{color===c.hex&&<Check size={15}/>}</button>)}</div>
        <label className="paint-custom">Outra cor<input type="color" value={color} onChange={e=>chooseColor(e.target.value)} disabled={busy||!draft}/><span>{color.toUpperCase()}</span></label>
        <Button className="paint-confirm" disabled={busy||!draft} onClick={confirmColor}><Check/>Confirmar esta cor</Button>
        <div className="paint-tools"><Button variant="outline" disabled={!draft||busy} onClick={()=>{setDraft(null);setNotice('Alteração cancelada. As cores confirmadas foram mantidas.');}}><X/>Cancelar alteração</Button><Button variant="outline" onClick={removeSurface} disabled={!draft||busy}><Trash2/>Remover cor</Button></div>
        <p className="paint-hint">Só paredes e teto identificados recebem cor. Reveja a seleção antes de confirmar: detalhes finos e objetos pouco visíveis podem não ser reconhecidos. A tonalidade final deve ser confirmada numa amostra de tinta.</p>
        <div className="paint-quote"><h3>Gostou do resultado?</h3><label htmlFor="paint-location">Onde fica o espaço? <span>(opcional)</span></label><input id="paint-location" type="text" value={location} maxLength={160} placeholder="Ex.: Lisboa, Benfica" onChange={e=>setLocation(e.target.value)}/>
          {ready&&exported?<a className="button paint-download" href={exported.url} download="geometral-meu-projeto.jpg"><Download size={17}/>1. Descarregar imagem</a>:<Button disabled>{draft?'Confirme a cor para continuar':walls.length?'A preparar a imagem…':'Escolha e confirme uma cor'}</Button>}
          {ready?<a className="button paint-whatsapp" href={'https://wa.me/351912714277?text='+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>2. Pedir orçamento no WhatsApp</a>:<Button disabled><MessageCircle/>Pedir orçamento no WhatsApp</Button>}
          <p className="paint-hint">Anexe a imagem descarregada à conversa. A mensagem inclui as cores e a localização; a fotografia não é anexada automaticamente.</p>
          <Button variant="outline" disabled={!ready||sharing} onClick={share}><Share2/>{sharing?'A partilhar…':'Partilhar imagem pelo telemóvel'}</Button><p className="paint-hint">Na partilha, escolha WhatsApp e a Geometral: <a href="tel:+351912714277">+351 912 714 277</a>. O envio é confirmado por si.</p>
        </div>
      </aside>
    </div>}
    <p className="paint-privacy">A fotografia não é enviada nem guardada pela Geometral. Ao fechar ou atualizar a página, perde a edição. Guarde a imagem antes de sair.</p>
  </section>;
}
