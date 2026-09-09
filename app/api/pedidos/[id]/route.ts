import {authorized,bindings,dev,json,sameOrigin} from '@/lib/enquiry-server';
import type {StoredEnquiry} from '@/lib/enquiry-server';
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,context:Context){try{
 if(!await authorized(request))return json({error:'Inicie sessão para consultar este pedido.'},401);
 const {id}=await context.params;
 if(dev&&id==='demo')return json({id,name:'Pedido de demonstração',contact:'Contacto de exemplo',location:'Lisboa · demonstração',notes:'Exemplo de escolha para pintar uma sala. Não representa um cliente real.',selection:{room:'sala',colour:'terracota',finish:'cal'},photos:[],created:Math.floor(Date.now()/1000),expires:Math.floor(Date.now()/1000)+90*86400});
 const row=await bindings().DB.prepare('SELECT * FROM enquiries WHERE id=? AND expires>?').bind(id,Math.floor(Date.now()/1000)).first<StoredEnquiry>();
 if(!row)return json({error:'Pedido indisponível ou expirado.'},404);
 const photos=JSON.parse(row.photos) as string[];
 return json({...row,selection:JSON.parse(row.selection),photos:photos.map((_,index)=>`/api/pedidos/${id}/fotos/${index}`)});
 }catch{return json({error:'Não foi possível abrir este pedido.'},503);}}
export async function DELETE(request:Request,context:Context){try{
 if(!sameOrigin(request)||!await authorized(request))return json({error:'Acesso não autorizado.'},403);
 const {id}=await context.params,{DB,PHOTOS}=bindings(),row=await DB.prepare('SELECT photos FROM enquiries WHERE id=?').bind(id).first<{photos:string}>();
 if(!row)return json({error:'Pedido indisponível.'},404);const keys=JSON.parse(row.photos) as string[];if(keys.length)await PHOTOS.delete(keys);await DB.prepare('DELETE FROM enquiries WHERE id=?').bind(id).run();return json({ok:true});
 }catch{return json({error:'Não foi possível eliminar o pedido.'},503);}}
