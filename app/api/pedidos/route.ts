import {authorized,bindings,json,limitedBody,purgeExpired,rateLimit,sameOrigin} from '@/lib/enquiry-server';
import {enquiryInput,validJpeg} from '@/lib/enquiry-validation';
export async function GET(request:Request){try{
 if(!await authorized(request))return json({error:'Inicie sessão para consultar os pedidos.'},401);
 await purgeExpired();const rows=await bindings().DB.prepare('SELECT id,name,location,selection,created FROM enquiries WHERE expires>? ORDER BY created DESC LIMIT 100').bind(Math.floor(Date.now()/1000)).all();return json({items:rows.results});
 }catch{return json({error:'Não foi possível consultar os pedidos.'},503);}}
export async function POST(request:Request){
 if(!sameOrigin(request))return json({error:'Origem inválida.'},403);
 const keys:string[]=[];
 try{
  if(!await rateLimit(request,'upload',5,3600))return json({error:'Atingiu o limite de pedidos. Tente novamente dentro de uma hora.'},429);
  let data:FormData;try{data=await(await limitedBody(request,13*1024*1024)).formData();}catch{return json({error:'Pedido inválido ou demasiado grande.'},400);}
  let input;try{input=enquiryInput(data);}catch(e){return json({error:e instanceof Error?e.message:'Dados inválidos.'},400);}
  const photos=data.getAll('photos');if(photos.length>3)return json({error:'Pode anexar até 3 fotografias.'},400);
  const files:Uint8Array[]=[];
  for(const file of photos){if(!(file instanceof File)||file.type!=='image/jpeg'||!/\.jpe?g$/i.test(file.name)||file.size>4*1024*1024)return json({error:'Formato de fotografia inválido.'},400);const bytes=new Uint8Array(await file.arrayBuffer());if(!validJpeg(bytes))return json({error:'Fotografia inválida. Volte a carregá-la no formulário.'},400);files.push(bytes);}
  const id=crypto.randomUUID(),{DB,PHOTOS}=bindings(),now=Math.floor(Date.now()/1000);
  await purgeExpired();
  for(const bytes of files){const key=`pedidos/${id}/${crypto.randomUUID()}.jpg`;keys.push(key);await PHOTOS.put(key,bytes,{httpMetadata:{contentType:'image/jpeg'},customMetadata:{enquiry:id}});}
  await DB.prepare('INSERT INTO enquiries(id,name,contact,location,notes,selection,photos,created,expires) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,input.name,input.contact,input.location,input.notes,JSON.stringify(input.selection),JSON.stringify(keys),now,now+90*86400).run();
  return json({id},201);
 }catch{if(keys.length)await bindings().PHOTOS.delete(keys).catch(()=>{});return json({error:'Não foi possível guardar o pedido. Tente novamente.'},503);}
}
