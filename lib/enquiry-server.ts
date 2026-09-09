import {env} from 'cloudflare:workers';
import {digest,randomToken} from './passwords';
type Bindings={DB:D1Database;PHOTOS:R2Bucket;GEOMETRAL_OWNER_EMAIL?:string};
export function bindings(){const e=env as unknown as Bindings;if(!e.DB||!e.PHOTOS)throw Error('Serviço temporariamente indisponível.');return e;}
export const dev=import.meta.env.DEV;
export const json=(body:unknown,status=200,extra:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
export function sameOrigin(request:Request){const origin=request.headers.get('origin');return origin===new URL(request.url).origin&&request.headers.get('sec-fetch-site')!=='cross-site';}
export async function limitedBody(request:Request,max:number){
 const reader=request.body?.getReader();if(!reader)throw Error('Pedido vazio.');let size=0;const parts:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Error('Pedido demasiado grande.');}parts.push(value);}
 const bytes=new Uint8Array(size);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}return new Request(request.url,{method:'POST',headers:request.headers,body:bytes});
}
export async function rateLimit(request:Request,purpose:string,max:number,seconds:number){
 const now=Math.floor(Date.now()/1000),window=Math.floor(now/seconds),ip=request.headers.get('cf-connecting-ip')??'unknown';
 const key=await digest(`${purpose}:${ip}:${window}`),db=bindings().DB;
 const row=await db.prepare('INSERT INTO limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(window+1)*seconds).first<{count:number}>();
 return !!row&&row.count<=max;
}
export async function staffSession(request:Request){
 const token=request.headers.get('cookie')?.split(';').map(c=>c.trim()).find(c=>c.startsWith('geometral_session='))?.slice(18);
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const row=await bindings().DB.prepare('SELECT staff.id, staff.username FROM sessions JOIN staff ON staff.id=sessions.staff_id WHERE sessions.token=? AND sessions.expires>?').bind(await digest(token),Math.floor(Date.now()/1000)).first<{id:number;username:string}>();return row;
}
export async function authorized(request:Request){if(dev&&new URL(request.url).hostname==='localhost')return {id:0,username:'Demonstração local'};return staffSession(request);}
export async function makeSession(id:number){const token=randomToken();await bindings().DB.prepare('INSERT INTO sessions(token,staff_id,expires) VALUES(?,?,?)').bind(await digest(token),id,Math.floor(Date.now()/1000)+28800).run();return `geometral_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${dev?'':'; Secure'}`;}
export async function canSetup(request:Request){
 const owner=bindings().GEOMETRAL_OWNER_EMAIL?.toLowerCase(),email=request.headers.get('oai-authenticated-user-email')?.toLowerCase();
 if(!owner||email!==owner)return false;
 return !(await bindings().DB.prepare('SELECT id FROM staff LIMIT 1').first());
}
export type StoredEnquiry={id:string;name:string;contact:string;location:string;notes:string;selection:string;photos:string;created:number;expires:number};
export async function purgeExpired(){
 const {DB,PHOTOS}=bindings(),now=Math.floor(Date.now()/1000);
 const expired=await DB.prepare('SELECT id,photos FROM enquiries WHERE expires<=? LIMIT 10').bind(now).all<{id:string;photos:string}>();
 for(const row of expired.results){const keys=JSON.parse(row.photos) as string[];if(keys.length)await PHOTOS.delete(keys);await DB.prepare('DELETE FROM enquiries WHERE id=?').bind(row.id).run();}
 await DB.batch([DB.prepare('DELETE FROM sessions WHERE expires<=?').bind(now),DB.prepare('DELETE FROM limits WHERE expires<=?').bind(now)]);
}
