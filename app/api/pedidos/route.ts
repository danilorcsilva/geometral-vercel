import {authorized,json,limitedBody,purgeExpired,rateLimit,sameOrigin} from '@/lib/enquiry-server';
import {connection} from '@/lib/database';
import {put,del} from '@vercel/blob';
import {enquiryInput,validJpeg} from '@/lib/enquiry-validation';
import sharp from 'sharp';
export async function GET(request:Request){try{if(!await authorized(request))return json({error:'Inicie sessão para consultar os pedidos.'},401);await purgeExpired();const {rows}=await connection().query('SELECT id,name,location,selection,created FROM enquiries WHERE expires>$1 ORDER BY created DESC LIMIT 100',[Math.floor(Date.now()/1000)]);return json({items:rows});}catch{return json({error:'Não foi possível consultar os pedidos.'},503);}}
export async function POST(request:Request){
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 const keys:string[]=[];
 try{
  if(!await rateLimit(request,'upload',5,3600))return json({error:'Atingiu o limite de pedidos. Tente novamente dentro de uma hora.'},429);
  let data:FormData;try{data=await(await limitedBody(request,3500000)).formData();}catch{return json({error:'Pedido inválido ou demasiado grande.'},400);}
  let input;try{input=enquiryInput(data);}catch(e){return json({error:e instanceof Error?e.message:'Dados inválidos.'},400);}
  const photos=data.getAll('photos');if(photos.length>3)return json({error:'Pode anexar até 3 fotografias.'},400);
  const files:Buffer[]=[];
  for(const file of photos){if(!(file instanceof File)||file.type!=='image/jpeg'||!/\.jpe?g$/i.test(file.name)||file.size>1048576)return json({error:'Formato ou tamanho de fotografia inválido.'},400);const bytes=new Uint8Array(await file.arrayBuffer());if(!validJpeg(bytes))return json({error:'Fotografia inválida. Volte a carregá-la.'},400);try{files.push(await sharp(bytes,{limitInputPixels:2560000}).rotate().jpeg({quality:85}).toBuffer());}catch{return json({error:'Fotografia inválida.'},400);}}
  const id=crypto.randomUUID(),now=Math.floor(Date.now()/1000);await purgeExpired();
  for(const bytes of files){const blob=await put(`pedidos/${id}/${crypto.randomUUID()}.jpg`,bytes,{access:'private',contentType:'image/jpeg',addRandomSuffix:false});keys.push(blob.url);}
  await connection().query('INSERT INTO enquiries(id,name,contact,location,notes,selection,photos,created,expires) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,input.name,input.contact,input.location,input.notes,JSON.stringify(input.selection),JSON.stringify(keys),now,now+90*86400]);return json({id},201);
 }catch{if(keys.length)await del(keys).catch(()=>{});return json({error:'Não foi possível guardar o pedido. Tente novamente.'},503);}
}
