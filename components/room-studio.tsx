'use client';
// Blob previews cannot use an image proxy; protected links use full navigation.
/* oxlint-disable next/no-img-element, next/no-html-link-for-pages */
import {useEffect,useRef,useState} from 'react';
import type {ChangeEvent,SyntheticEvent} from 'react';
import {Check,Eye,Upload,X,MessageCircle,ArrowRight,Lock} from 'lucide-react';
import {Button} from '@/components/ui/button';
import RoomPreview from './room-preview';
import MaterialSwatch from './material-swatch';
import './room-studio.css';
import {COLOURS,FINISHES,ROOMS,DEFAULT_SELECTION,selectionLabel,validSelection} from '@/lib/room-catalog';
import type {Selection} from '@/lib/room-catalog';
import {photoType} from '@/lib/paint';
type Attachment={file:File;url:string};
export default function RoomStudio(){
 const [selection,setSelection]=useState<Selection>(DEFAULT_SELECTION),[family,setFamily]=useState('Todas'),[original,setOriginal]=useState(false);
 const [attachments,setAttachments]=useState<Attachment[]>([]),[preparing,setPreparing]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<{id:string;url:string}|null>(null);
 const [consent,setConsent]=useState(false);const upload=useRef<HTMLInputElement>(null),urls=useRef<string[]>([]);
 useEffect(()=>()=>{urls.current.forEach(u=>URL.revokeObjectURL(u));},[]);
 useEffect(()=>{const frame=requestAnimationFrame(()=>{const q=new URLSearchParams(window.location.search);const candidate={room:q.get('ambiente'),colour:q.get('cor'),finish:q.get('efeito')};if(validSelection(candidate))setSelection(candidate);});return()=>cancelAnimationFrame(frame);},[]);
 function choose(change:Partial<Selection>){setSelection(s=>({...s,...change}));setOriginal(false);setResult(null);}
 async function addPhotos(event:ChangeEvent<HTMLInputElement>){
  const files=Array.from(event.target.files??[]);event.target.value='';setError('');if(files.length+attachments.length>3){setError('Pode anexar até 3 fotografias.');return;}
  setPreparing(true);const added:Attachment[]=[];
  try{for(const file of files){
   if(!file.size||file.size>12*1024*1024||!photoType(new Uint8Array(await file.slice(0,12).arrayBuffer())))throw Error('Use fotografias JPG, PNG ou WebP até 12 MB.');
   const bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
   try{if(bitmap.width*bitmap.height>40_000_000||Math.min(bitmap.width,bitmap.height)<100)throw Error('A fotografia deve ter entre 100 × 100 píxeis e 40 megapíxeis.');
    const ratio=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio);const ctx=canvas.getContext('2d');if(!ctx)throw Error('Não foi possível preparar a fotografia.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',.85));if(!blob||blob.size>1024*1024)throw Error('Fotografia demasiado grande. Escolha uma imagem mais pequena.');
    added.push({file:new File([blob],`fotografia-${attachments.length+added.length+1}.jpg`,{type:'image/jpeg'}),url:URL.createObjectURL(blob)});
   }finally{bitmap.close();}
  }urls.current.push(...added.map(a=>a.url));setAttachments(a=>[...a,...added]);setResult(null);
  }catch(e){added.forEach(a=>URL.revokeObjectURL(a.url));setError(e instanceof Error?e.message:'Não foi possível preparar as fotografias.');}finally{setPreparing(false);}
 }
 async function submit(event:SyntheticEvent<HTMLFormElement>){event.preventDefault();setError('');if(!consent)return;setSaving(true);
  try{const data=new FormData(event.currentTarget);data.set('selection',JSON.stringify(selection));data.set('consent','yes');attachments.forEach(a=>data.append('photos',a.file));const response=await fetch('/api/pedidos',{method:'POST',body:data});const body=await response.json() as {id:string;error?:string};if(!response.ok)throw Error(body.error??'Não foi possível guardar o pedido.');setResult({id:body.id,url:new URL(`/pedidos/${body.id}`,window.location.origin).href});}
  catch(e){setError(e instanceof Error?e.message:'Falha de ligação. Tente novamente.');}finally{setSaving(false);}
 }
 const colour=COLOURS.find(c=>c.id===selection.colour)!;
 const message=result?`Olá, Geometral! Gostaria de um orçamento para esta inspiração: ${selectionLabel(selection)}.\nPedido e fotografias (acesso da equipa): ${result.url}`:'';
 return <section id="simulador" className="wrap simulator room-studio" aria-labelledby="simulator-title">
  <div className="section-heading"><div><p className="eyebrow">ESTÚDIO DE COR</p><h2 id="simulator-title">Uma escolha.<br/><em>Outra atmosfera.</em></h2></div><p>Explore ambientes preparados. Combine a cor e a textura.<br/>Depois, mostre-nos o seu espaço para pedir orçamento.</p></div>
  <div className="room-tabs" aria-label="Escolher ambiente">{ROOMS.map((r,i)=><button type="button" key={r.id} aria-pressed={selection.room===r.id} onClick={()=>choose({room:r.id})}><span>0{i+1}</span><strong>{r.name}</strong><ArrowRight size={19}/></button>)}</div>

  <div className="room-editor"><div className="room-scene-column"><RoomPreview selection={selection} original={original}/><div className="room-caption"><span>{ROOMS.find(r=>r.id===selection.room)?.subtitle}</span><Button variant="outline" onClick={()=>setOriginal(v=>!v)} aria-pressed={original}><Eye/>{original?'Ver escolha':'Ver original'}</Button></div></div>
   <aside className="room-palette">  <div className="room-featured"><div className="room-featured-heading"><p className="eyebrow">TEXTURAS EM DESTAQUE</p><p>Escolha a textura. Depois, encontre a sua cor.</p></div><div className="room-effects">{FINISHES.filter(f=>['cal','esponja'].includes(f.id)).map(f=><button type="button" className="room-effect" key={f.id} aria-pressed={selection.finish===f.id} onClick={()=>choose({finish:f.id})}><MaterialSwatch hex={colour.hex} finish={f.id}/><span className="room-effect-copy"><strong>{f.name}</strong><span>{f.description}</span><small>{selection.finish===f.id?'Selecionado · '+colour.name:'Experimentar com '+colour.name}{selection.finish===f.id&&<Check size={17}/>}</small></span></button>)}</div></div><div className="room-colour-heading"><p className="eyebrow">A SUA COMBINAÇÃO</p><h3>{colour.name}</h3><p className="room-colour-code">{colour.hex.toUpperCase()} · referência digital</p>
    </div><div className="room-families" aria-label="Famílias de cores">{['Todas','Neutros','Verdes','Azuis','Terra'].map(f=><button type="button" key={f} aria-pressed={family===f} onClick={()=>setFamily(f)}>{f}</button>)}</div>
    <div className="room-swatches">{COLOURS.filter(c=>family==='Todas'||c.family===family).map(c=><button type="button" key={c.id} aria-pressed={selection.colour===c.id} title={`${c.name} ${c.hex}`} onClick={()=>choose({colour:c.id})}><span style={{background:c.hex}}>{selection.colour===c.id&&<Check color={['neve','marfim','linho','areia','bruma','salvia'].includes(c.id)?'#243d33':'#fff'} size={20}/>}</span><small>{c.name}</small></button>)}</div>
    <label className="room-finish-label" htmlFor="room-finish">Textura e acabamento</label><select id="room-finish" value={selection.finish} onChange={e=>choose({finish:e.target.value})}>{FINISHES.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select><p className="paint-hint">{FINISHES.find(f=>f.id===selection.finish)?.description}</p><a className="button" href="#pedido-cor">Gostei desta combinação <ArrowRight size={17}/></a>
   </aside></div>
  <p className="paint-hint room-market-note">{COLOURS.length} cores e {FINISHES.length} acabamentos de inspiração. A aparência no ecrã é aproximada; a Geometral confirma a tinta, a textura e a aplicação em amostra. Referências de mercado: <a href="https://cin.com/deco/pt/pt/catalogo-interiores-1" target="_blank" rel="noreferrer">CIN</a> e <a href="https://tintasrobbialac.pt/catalogo/efeitos-decorativos?p=1" target="_blank" rel="noreferrer">Robbialac</a>. Não são códigos nem reproduções oficiais das marcas.</p>
  <div id="pedido-cor" className="room-request"><div><p className="eyebrow">DO EXEMPLO À SUA CASA</p><h3>Agora, mostre-nos<br/>o seu espaço.</h3><p>As suas fotografias ficam anexadas à combinação escolhida. A equipa consulta tudo no mesmo pedido.</p><div className="room-choice"><span className="room-choice-swatch"><MaterialSwatch hex={colour.hex} finish={selection.finish}/></span><div><strong>{selectionLabel(selection)}</strong><p>Fotografias originais, sem alteração de cores</p></div></div><a className="room-staff-link" href="/equipa"><Lock size={15}/> Área Geometral</a></div>
   <form onSubmit={submit} onChange={()=>setResult(null)}><fieldset disabled={saving||preparing}><div className="room-fields"><label>O seu nome<input name="name" required minLength={2} maxLength={100} autoComplete="name"/></label><label>Telefone ou email<input name="contact" required maxLength={160}/></label></div><label>Localização<input name="location" required maxLength={160} placeholder="Ex.: Lisboa, Benfica" autoComplete="address-level2"/></label><label>O que pretende pintar?<textarea name="notes" rows={3} maxLength={1500} placeholder="Divisões, área aproximada ou detalhes importantes…"/></label>
    <input ref={upload} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={addPhotos}/><Button type="button" variant="outline" onClick={()=>upload.current?.click()}><Upload/>{preparing?'A preparar…':'Anexar fotografias do meu espaço'}</Button><p className="paint-hint">Opcional · Até 3 imagens JPG, PNG ou WebP · 12 MB por fotografia</p>
    <div className="room-attachments">{attachments.map((a,i)=><div key={a.url}><img src={a.url} alt={`Fotografia do seu espaço ${i+1}`}/><button type="button" aria-label={`Remover fotografia ${i+1}`} onClick={()=>{URL.revokeObjectURL(a.url);setAttachments(v=>v.filter(p=>p!==a));setResult(null);}}><X size={16}/></button></div>)}</div>
    <label className="room-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Autorizo a Geometral a guardar estas fotografias e os meus dados para responder ao pedido. Serão disponibilizados à equipa durante 90 dias. Posso pedir a eliminação.</span></label>
    {!result&&<Button type="submit" className="paint-confirm" disabled={!consent||saving||preparing}>{saving?'A guardar o pedido…':'Guardar escolha e preparar WhatsApp'}<ArrowRight/></Button>}</fieldset>
   {error&&<p className="paint-error" role="alert">{error}</p>}{result&&<div className="room-success" aria-live="polite"><strong><Check size={18}/> Pedido guardado</strong><p>A escolha e {attachments.length} fotografia(s) estão associadas. Abra o WhatsApp e confirme o envio da mensagem.</p><a className="button paint-whatsapp" href={`https://wa.me/351912714277?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Enviar pedido pelo WhatsApp</a><p className="paint-hint">O link abre o pedido protegido da equipa Geometral. O envio da mensagem é confirmado por si.</p></div>}</form>
  </div>
 </section>;
}

