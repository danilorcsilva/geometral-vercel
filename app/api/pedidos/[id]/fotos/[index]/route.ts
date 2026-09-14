import {authorized,json} from '@/lib/enquiry-server';
import {connection} from '@/lib/database';
import {get} from '@vercel/blob';
export async function GET(request:Request,context:{params:Promise<{id:string;index:string}>}){try{
 if(!await authorized(request))return json({error:'Acesso não autorizado.'},401);const {id,index}=await context.params;if(!/^[0-2]$/.test(index))return json({error:'Fotografia indisponível.'},404);
 const row=(await connection().query('SELECT photos FROM enquiries WHERE id=$1 AND expires>$2',[id,Math.floor(Date.now()/1000)])).rows[0];const key=row?(JSON.parse(row.photos) as string[])[Number(index)]:null;if(!key)return json({error:'Fotografia indisponível.'},404);
 const object=await get(key,{access:'private'});if(!object||object.statusCode!==200)return json({error:'Fotografia indisponível.'},404);
 return new Response(object.stream,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','Content-Disposition':`attachment; filename="fotografia-${Number(index)+1}.jpg"`,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch{return json({error:'Não foi possível abrir a fotografia.'},503);}}
