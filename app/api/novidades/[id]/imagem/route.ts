import {database} from '@/lib/database';
import {news} from '@/db/schema';
import {eq} from 'drizzle-orm';
import {authorized,json} from '@/lib/enquiry-server';
import {get} from '@vercel/blob';
export async function GET(request:Request,context:{params:Promise<{id:string}>}){try{const {id}=await context.params,item=(await database().select().from(news).where(eq(news.id,id)))[0];if(!item?.image||(item.status!=='published'&&!await authorized(request)))return json({error:'Imagem indisponível.'},404);const blob=await get(item.image,{access:'private'});if(!blob||blob.statusCode!==200)return json({error:'Imagem indisponível.'},404);return new Response(blob.stream,{headers:{'Content-Type':'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}catch{return json({error:'Imagem indisponível.'},503);}}
