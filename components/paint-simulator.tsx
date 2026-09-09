'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, KeyboardEvent, PointerEvent } from 'react';
import { Camera, Upload, Undo2, Check, Plus, Trash2, Download, Share2, MessageCircle, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_BYTES, PALETTE, colorLabel, photoType, quoteMessage, recolor, validPolygon } from '@/lib/paint';
import type { Point, Wall } from '@/lib/paint';

type Photo = { pixels: ImageData; width: number; height: number; key: number };
type Export = { file: File; url: string; signature: string };

export default function PaintSimulator() {
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [walls, setWalls] = useState<Wall[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [drawing, setDrawing] = useState(true);
  const [color, setColor] = useState('#9ba58e');
  const [original, setOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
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
  const pointerStart = useRef<{x:number;y:number} | null>(null);
  const exportSignature = JSON.stringify([photo?.key, walls]);
  const ready = !!exported && exported.signature === exportSignature && !busy && !drawing && walls.length > 0;
  const text = quoteMessage(walls, location);

  useEffect(() => () => { loadId.current++; }, []);

  async function loadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const id = ++loadId.current;
    setBusy(true); setError(''); setNotice('A preparar a fotografia…');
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
      setPhoto({ pixels: ctx.getImageData(0,0,width,height), width, height, key: id });
      setWalls([]); setPoints([]); setSelected(null); setDrawing(true); setOriginal(false); nextWall.current = 1;
      setNotice('Fotografia pronta. Toque nos cantos da primeira parede e confirme a área.');
    } catch (e) {
      if (id === loadId.current) { setError(e instanceof Error ? e.message : 'Não foi possível abrir esta fotografia.'); setNotice(''); }
    } finally {
      bitmap?.close();
      if (id === loadId.current) setBusy(false);
    }
  }

  // A separate rendered photo is reused for viewing and export. Export excludes selection marks.
  useEffect(() => {
    if (!photo) return;
    let active = true;
    let url: string | undefined;
    const output = document.createElement('canvas');
    output.width = photo.width; output.height = photo.height;
    const ctx = output.getContext('2d');
    if (!ctx) return;
    const bytes = recolor(photo.pixels.data, photo.width, photo.height, walls);
    ctx.putImageData(new ImageData(bytes, photo.width, photo.height), 0, 0);
    const footerHeight = 105 + walls.length * 25;
    const deliverable = document.createElement('canvas');
    const exportWidth = Math.max(800, photo.width);
    const scale = exportWidth / photo.width;
    deliverable.width = exportWidth; deliverable.height = Math.round(photo.height * scale) + footerHeight;
    const out = deliverable.getContext('2d');
    if (!out) return;
    out.drawImage(output, 0, 0, exportWidth, Math.round(photo.height * scale));
    const y = Math.round(photo.height * scale);
    out.fillStyle = '#f5f3ed'; out.fillRect(0,y,exportWidth,footerHeight);
    out.fillStyle = '#243d33'; out.font = 'bold 23px Arial'; out.fillText('GEOMETRAL · O meu projeto de cor',24,y+34);
    out.font = '17px Arial';
    walls.forEach((wall,i) => out.fillText(`Parede ${wall.id}: ${colorLabel(wall.color)}`,24,y+64+i*25));
    out.font = '14px Arial'; out.fillText('Pré-visualização aproximada · Confirmar cor em amostra · +351 912 714 277',24,y+footerHeight-18);
    deliverable.toBlob(blob => {
      if (!active) return;
      if (!blob) {setError('Não foi possível preparar a imagem. Experimente outra fotografia.');return;}
      url = URL.createObjectURL(blob);
      setExported({ file: new File([blob], 'geometral-meu-projeto.jpg', { type: 'image/jpeg' }), url, signature: exportSignature });
    }, 'image/jpeg', .92);
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [photo, walls, exportSignature]);

  useEffect(() => {
    if (!photo || !canvas.current) return;
    const ctx = canvas.current.getContext('2d');
    if (!ctx) return;
    ctx.putImageData(original ? photo.pixels : new ImageData(recolor(photo.pixels.data,photo.width,photo.height,walls),photo.width,photo.height),0,0);
    if (original) return;
    const scale = photo.width / Math.max(1,canvas.current.clientWidth);
    const path = (pts: Point[]) => {
      ctx.beginPath(); pts.forEach((p,i) => i === 0 ? ctx.moveTo(p.x*photo.width,p.y*photo.height) : ctx.lineTo(p.x*photo.width,p.y*photo.height));
    };
    if (drawing && points.length) {
      path(points); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3*scale; ctx.stroke();
      if (points.length > 2) { ctx.closePath(); ctx.fillStyle = '#ffffff22'; ctx.fill(); }
      for (const [i,p] of points.entries()) {
        ctx.beginPath(); ctx.arc(p.x*photo.width,p.y*photo.height,8*scale,0,Math.PI*2); ctx.fillStyle='#243d33'; ctx.fill(); ctx.strokeStyle='#fff'; ctx.lineWidth=2*scale;ctx.stroke();
        ctx.fillStyle='#fff';ctx.font=`${10*scale}px Arial`;ctx.textAlign='center';ctx.fillText(String(i+1),p.x*photo.width,p.y*photo.height+3*scale);
      }
      ctx.textAlign='start';
    }
    if (keyboard && drawing) {
      const x=cursor.x*photo.width, y=cursor.y*photo.height;
      ctx.beginPath();ctx.moveTo(x-10*scale,y);ctx.lineTo(x+10*scale,y);ctx.moveTo(x,y-10*scale);ctx.lineTo(x,y+10*scale);ctx.strokeStyle='#fff';ctx.lineWidth=3*scale;ctx.stroke();
      ctx.strokeStyle='#243d33';ctx.lineWidth=scale;ctx.stroke();
    }
  }, [photo,walls,points,drawing,original,cursor,keyboard]);

  function addPoint(point: Point) {
    if (!drawing || original || busy) return;
    if (points.length >= 30) { setError('Máximo de 30 pontos por parede. Confirme a área ou retire um ponto.'); return; }
    setPoints(current => [...current, point]); setError('');
  }
  function pointer(event: PointerEvent<HTMLCanvasElement>) {
    const start=pointerStart.current; pointerStart.current=null;
    if (event.button !== 0 || !start || Math.hypot(start.x-event.clientX,start.y-event.clientY)>8) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setKeyboard(false);
    addPoint({ x: Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)), y: Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height)) });
  }
  function key(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!drawing || original) return;
    const step=event.shiftKey ? .05 : .01;
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault(); setKeyboard(true);
      setCursor(p => ({x:Math.max(0,Math.min(1,p.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0))),y:Math.max(0,Math.min(1,p.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0)))}));
    } else if (event.key==='Enter' || event.key===' ') { event.preventDefault();addPoint(cursor); }
    else if (event.key==='Backspace') { event.preventDefault();setPoints(p=>p.slice(0,-1)); }
    else if (event.key==='Escape') {setPoints([]);}
  }
  function confirmWall() {
    if (!validPolygon(points)) {setError('Marque pelo menos 3 cantos em volta da parede, sem cruzar linhas. A área selecionada é demasiado pequena ou inválida.');return;}
    const id=nextWall.current++;
    setWalls(current=>[...current,{id,points,color}]);setSelected(id);setPoints([]);setDrawing(false);setError('');
    setNotice(`Parede ${id} pronta. Experimente uma cor ou adicione outra parede.`);
  }
  function chooseColor(hex:string) {
    setColor(hex); setOriginal(false);
    if (!drawing && selected!==null) setWalls(current=>current.map(w=>w.id===selected?{...w,color:hex}:w));
  }
  function newWall() {
    if (walls.length >= 8) {setError('Pode experimentar até 8 paredes por fotografia.');return;}
    setDrawing(true);setSelected(null);setOriginal(false);setPoints([]);setNotice('Toque nos cantos da nova parede.');setError('');
  }
  function removeWall() {
    setWalls(current=>current.filter(w=>w.id!==selected));setSelected(null);setDrawing(true);setPoints([]);setNotice('Parede removida. Pode marcar uma nova área.');
  }
  async function share() {
    if (!ready || !exported) return;
    if (!navigator.canShare?.({files:[exported.file]}) || !navigator.share) {
      setNotice('Este navegador não partilha ficheiros diretamente. Descarregue a imagem e anexe-a na conversa da Geometral.');return;
    }
    setSharing(true);setError('');
    try {
      await navigator.share({files:[exported.file],title:'O meu projeto Geometral',text});
      setNotice('A partilha foi entregue à aplicação escolhida. Confirme o destinatário e o envio no WhatsApp.');
    } catch (e) {
      setNotice(e instanceof Error && e.name==='AbortError' ? 'Partilha cancelada. O seu projeto continua disponível.' : 'Não foi possível partilhar. Descarregue a imagem e anexe-a no WhatsApp.');
    } finally {setSharing(false);}
  }

  return <section id="simulador" className="wrap simulator" aria-labelledby="simulator-title">
    <div className="section-heading"><div><p className="eyebrow">EXPERIMENTE NO SEU ESPAÇO</p><h2 id="simulator-title">Antes de pintar,<br/><em>veja a diferença.</em></h2></div><p>Fotografe. Escolha as paredes. Dê-lhes cor.<br/>Depois, peça um orçamento com a sua ideia.</p></div>
    <ol className="paint-steps"><li><span>01</span> A sua fotografia</li><li><span>02</span> As paredes e as cores</li><li><span>03</span> O seu pedido de orçamento</li></ol>
    <input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" onChange={loadPhoto} hidden aria-label="Escolher fotografia"/>
    <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={loadPhoto} hidden aria-label="Tirar fotografia"/>
    <div className="paint-upload-actions"><Button variant="outline" onClick={()=>gallery.current?.click()} disabled={busy}><Upload/>{photo?'Trocar fotografia':'Carregar fotografia'}</Button><Button variant="outline" onClick={()=>camera.current?.click()} disabled={busy}><Camera/>Tirar fotografia</Button><span>JPG, PNG ou WebP · Até 12 MB</span></div>
    {photo && <p className="paint-hint">Trocar a fotografia substitui as paredes e cores atuais. Guarde o resultado antes de trocar.</p>}
    <div className="paint-live" aria-live="polite" aria-atomic="true">{busy?'A preparar a fotografia…':notice}</div>
    {error && <p className="paint-error" role="alert">{error}</p>}
    {!photo ? <div className="paint-empty"><Camera size={40}/><h3>A sua casa, com uma nova cor.</h3><p>Escolha uma fotografia bem iluminada, com as paredes visíveis.<br/>A fotografia é processada apenas neste dispositivo.</p></div> : <div className="paint-workspace" aria-busy={busy}>
      <div className="paint-stage"><div className="paint-stage-header"><strong>{original?'Fotografia original':drawing?'Marcar parede':'Pré-visualização'}</strong><Button variant="outline" onClick={()=>setOriginal(v=>!v)} disabled={busy} aria-pressed={original}><Eye/>{original?'Ver cores':'Ver original'}</Button></div>
        <canvas ref={canvas} width={photo.width} height={photo.height} className={drawing&&!original?'paint-canvas marking':'paint-canvas'} tabIndex={0} aria-label="Fotografia para marcar paredes. Use as setas para mover o cursor e Enter para colocar cada ponto." aria-describedby="paint-instructions" onPointerDown={event=>{pointerStart.current={x:event.clientX,y:event.clientY};}} onPointerUp={pointer} onPointerCancel={()=>{pointerStart.current=null;}} onKeyDown={key}>O seu navegador precisa de suportar canvas para editar a fotografia.</canvas>
        <p id="paint-instructions" className="paint-hint">{drawing?'Toque nos cantos da parede, pela ordem do contorno, e confirme a área. Deixe móveis, portas e janelas fora da seleção.':'Escolha uma parede nos botões ao lado para mudar a sua cor.'}</p>
        {drawing && <div className="paint-tools"><Button variant="outline" disabled={!points.length||original||busy} onClick={()=>setPoints(p=>p.slice(0,-1))}><Undo2/>Retirar ponto</Button><Button disabled={points.length<3||original||busy} onClick={confirmWall}><Check/>Confirmar área ({points.length} pontos)</Button><Button variant="outline" disabled={busy} onClick={()=>{setPoints([]);setDrawing(false);setSelected(walls.at(-1)?.id??null);if(walls.length)setColor(walls.at(-1)!.color);}}>Cancelar seleção</Button></div>}
        <details className="paint-key-help"><summary>Marcar com o teclado</summary><p>Foque a fotografia. Use as setas para mover o cursor, Shift + seta para passos maiores e Enter para colocar um ponto. Backspace retira o último ponto; Escape limpa o contorno. Use Tab para chegar a «Confirmar área».</p></details>
      </div>
      <aside className="paint-controls" aria-label="Cores e pedido de orçamento"><h3>A sua escolha de cor</h3><p className="paint-hint">{drawing?'Cor para a nova parede':selected?`A editar a parede ${selected}`:'Marque uma parede para começar.'}</p>
        <div className="paint-wall-list">{walls.map(w=><Button variant="outline" key={w.id} aria-pressed={selected===w.id&&!drawing} disabled={busy||drawing} onClick={()=>{setSelected(w.id);setColor(w.color);setOriginal(false);}}><span className="paint-dot" style={{background:w.color}}/>Parede {w.id}</Button>)}</div>
        <div className="paint-colors">{PALETTE.map(c=><button type="button" key={c.hex} aria-pressed={color===c.hex} className="paint-color" onClick={()=>chooseColor(c.hex)} disabled={busy||(!drawing&&selected===null)}><span style={{background:c.hex}}/>{c.name}{color===c.hex&&<Check size={15}/>}</button>)}</div>
        <label className="paint-custom">Outra cor<input type="color" value={color} onChange={e=>chooseColor(e.target.value)} disabled={busy||(!drawing&&selected===null)}/><span>{color.toUpperCase()}</span></label>
        <div className="paint-tools"><Button variant="outline" onClick={newWall} disabled={drawing||busy||walls.length>=8}><Plus/>Outra parede</Button><Button variant="outline" onClick={removeWall} disabled={selected===null||drawing||busy}><Trash2/>Remover</Button></div>
        <p className="paint-hint">Seleção manual de paredes. A cor aplicada preserva as variações de luz; o resultado é aproximado e deve ser confirmado numa amostra de tinta.</p>
        <div className="paint-quote"><h3>Gostou do resultado?</h3><label htmlFor="paint-location">Onde fica o espaço? <span>(opcional)</span></label><input id="paint-location" type="text" value={location} maxLength={160} placeholder="Ex.: Lisboa, Benfica" onChange={e=>setLocation(e.target.value)}/>
          {ready&&exported?<a className="button paint-download" href={exported.url} download="geometral-meu-projeto.jpg"><Download size={17}/>1. Descarregar imagem</a>:<Button disabled>{walls.length&&!drawing?'A preparar a imagem…':'Confirme uma parede para continuar'}</Button>}
          {ready?<a className="button paint-whatsapp" href={'https://wa.me/351912714277?text='+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/>2. Pedir orçamento no WhatsApp</a>:<Button disabled><MessageCircle/>Pedir orçamento no WhatsApp</Button>}
          <p className="paint-hint">Anexe a imagem descarregada à conversa. A mensagem inclui as cores e a localização; a fotografia não é anexada automaticamente.</p>
          <Button variant="outline" disabled={!ready||sharing} onClick={share}><Share2/>{sharing?'A partilhar…':'Partilhar imagem pelo telemóvel'}</Button><p className="paint-hint">Na partilha, escolha WhatsApp e a Geometral: <a href="tel:+351912714277">+351 912 714 277</a>. O envio é confirmado por si.</p>
        </div>
      </aside>
    </div>}
    <p className="paint-privacy">A fotografia não é enviada nem guardada pela Geometral neste simulador. Ao fechar ou atualizar a página, perde a edição. Guarde a imagem antes de sair.</p>
  </section>;
}
