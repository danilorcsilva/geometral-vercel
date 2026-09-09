import {authorized,bindings,json} from '@/lib/enquiry-server';
export async function GET(request:Request,context:{params:Promise<{id:string;index:string}>}){try{
 if(!await authorized(request))return json({error:'Acesso não autorizado.'},401);
 const {id,index}=await context.params;if(!/^[0-2]$/.test(index))return json({error:'Fotografia indisponível.'},404);
 const row=await bindings().DB.prepare('SELECT photos FROM enquiries WHERE id=? AND expires>?').bind(id,Math.floor(Date.now()/1000)).first<{photos:string}>();
 const key=row?(JSON.parse(row.photos) as string[])[Number(index)]:null;if(!key)return json({error:'Fotografia indisponível.'},404);
 const object=await bindings().PHOTOS.get(key);if(!object)return json({error:'Fotografia indisponível.'},404);
 return new Response(object.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','Content-Disposition':`inline; filename="fotografia-${Number(index)+1}.jpg"`,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return json({error:'Não foi possível abrir a fotografia.'},503);}}
