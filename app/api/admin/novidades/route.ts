import {database} from '@/lib/database';
import {news} from '@/db/schema';
import {desc,eq} from 'drizzle-orm';
import {authorized,json,limitedBody,rateLimit,sameOrigin} from '@/lib/enquiry-server';
import {newsInput} from '@/lib/news-validation';
import {put,del} from '@vercel/blob';
import sharp from 'sharp';
export async function GET(request:Request){try{if(!await authorized(request))return json({error:'Inicie sessão.'},401);return json({items:await database().select().from(news).orderBy(desc(news.created)).limit(200)});}catch{return json({error:'Não foi possível carregar as novidades.'},503);}}
export async function POST(request:Request){return save(request);}
export async function PUT(request:Request){return save(request);}
async function save(request:Request){
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 let uploaded:string|undefined;
 try{
  if(!await authorized(request))return json({error:'Inicie sessão.'},401);
  if(!await rateLimit(request,'news',60,3600))return json({error:'Aguarde antes de voltar a guardar.'},429);
  let data:FormData;let input;try{data=await(await limitedBody(request,3500000)).formData();input=newsInput(data);}catch(e){return json({error:e instanceof Error?e.message:'Dados inválidos.'},400);}
  const isUpdate=request.method==='PUT',rawId=data.get('id');if(isUpdate&&(typeof rawId!=='string'||! /^[a-f0-9-]{36}$/.test(rawId)))return json({error:'Publicação inválida.'},400);
  const id=isUpdate?rawId as string:crypto.randomUUID(),db=database();const existing=isUpdate?(await db.select().from(news).where(eq(news.id,id)))[0]:undefined;if(isUpdate&&!existing)return json({error:'Publicação não encontrada.'},404);
  let image=existing?.image??null;const file=data.get('image');
  if(file instanceof File&&file.size){if(file.size>3*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)||! /\.(jpe?g|png|webp)$/i.test(file.name))return json({error:'Use uma imagem JPG, PNG ou WebP até 3 MB.'},400);
   let bytes;try{const source=await file.arrayBuffer();const meta=await sharp(source,{limitInputPixels:16000000}).metadata();if(!['jpeg','png','webp'].includes(meta.format??''))throw Error();bytes=await sharp(source,{limitInputPixels:16000000}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).jpeg({quality:85}).toBuffer();}catch{return json({error:'Imagem inválida.'},400);}
   const blob=await put(`novidades/${id}/${crypto.randomUUID()}.jpg`,bytes,{access:'private',contentType:'image/jpeg',addRandomSuffix:false});uploaded=blob.url;image=blob.url;
  }else if(data.get('removeImage')==='yes'){image=null;}
  const now=Math.floor(Date.now()/1000);if(isUpdate)await db.update(news).set({...input,image,updated:now}).where(eq(news.id,id));else await db.insert(news).values({id,...input,image,created:now,updated:now});
  uploaded=undefined;
  if(existing?.image&&existing.image!==image)await del(existing.image).catch(()=>{});
  return json({id},isUpdate?200:201);
 }catch{if(uploaded)await del(uploaded).catch(()=>{});return json({error:'Não foi possível guardar a novidade.'},503);}
}
export async function DELETE(request:Request){try{if(!sameOrigin(request))return json({error:'Origem inválida.'},403);if(!await authorized(request))return json({error:'Inicie sessão.'},401);const id=new URL(request.url).searchParams.get('id');if(!id)return json({error:'Publicação inválida.'},400);const db=database(),item=(await db.select().from(news).where(eq(news.id,id)))[0];if(!item)return json({error:'Publicação não encontrada.'},404);await db.delete(news).where(eq(news.id,id));if(item.image)await del(item.image).catch(()=>{});return json({ok:true});}catch{return json({error:'Não foi possível eliminar.'},503);}}
