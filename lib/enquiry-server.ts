import {connection} from './database';
import {digest,randomToken} from './passwords';
import {timingSafeEqual} from 'node:crypto';
import {del} from '@vercel/blob';
export const dev=false;
export const json=(body:unknown,status=200,extra:Record<string,string>={})=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...extra}});
export function sameOrigin(request:Request){return request.headers.get('origin')===new URL(request.url).origin&&request.headers.get('sec-fetch-site')!=='cross-site';}
export async function limitedBody(request:Request,max:number){
 const reader=request.body?.getReader();if(!reader)throw Error('Pedido vazio.');let size=0;const parts:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();throw Error('Pedido demasiado grande.');}parts.push(value);}
 const bytes=new Uint8Array(size);let at=0;for(const part of parts){bytes.set(part,at);at+=part.length;}return new Request(request.url,{method:'POST',headers:request.headers,body:bytes});
}
export async function rateLimit(request:Request,purpose:string,max:number,seconds:number){
 const now=Math.floor(Date.now()/1000),window=Math.floor(now/seconds);
 // Vercel overwrites this header; do not trust arbitrary forwarded headers.
 const ip=process.env.VERCEL?request.headers.get('x-vercel-forwarded-for')??'unknown':'local';
 const key=await digest(`${purpose}:${ip}:${window}`);
 const {rows}=await connection().query('INSERT INTO limits (key,count,expires) VALUES ($1,1,$2) ON CONFLICT(key) DO UPDATE SET count=limits.count+1 RETURNING count',[key,(window+1)*seconds]);return rows[0].count<=max;
}
export async function staffSession(request:Request){
 const token=request.headers.get('cookie')?.match(/(?:^|;\s*)geometral_session=([a-f0-9]{64})(?:;|$)/)?.[1];if(!token)return null;
 const {rows}=await connection().query('SELECT staff.id,staff.username FROM sessions JOIN staff ON staff.id=sessions.staff_id WHERE sessions.token=$1 AND sessions.expires>$2',[await digest(token),Math.floor(Date.now()/1000)]);return rows[0]??null;
}
export const authorized=staffSession;
export async function makeSession(id:number){const token=randomToken();await connection().query('INSERT INTO sessions(token,staff_id,expires) VALUES($1,$2,$3)',[await digest(token),id,Math.floor(Date.now()/1000)+28800]);return `geometral_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800${process.env.NODE_ENV==='production'?'; Secure':''}`;}
export async function canSetup(){return !!process.env.GEOMETRAL_SETUP_TOKEN&&!(await connection().query('SELECT id FROM staff LIMIT 1')).rowCount;}
export function validSetupToken(value:unknown){const expected=process.env.GEOMETRAL_SETUP_TOKEN;if(!expected||expected.length<32||typeof value!=='string')return false;const a=Buffer.from(value),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b);}
export type StoredEnquiry={id:string;name:string;contact:string;location:string;notes:string;selection:string;photos:string;created:number;expires:number};
export async function purgeExpired(){const now=Math.floor(Date.now()/1000),db=connection();const {rows}=await db.query('SELECT id,photos FROM enquiries WHERE expires<=$1 LIMIT 10',[now]);for(const row of rows){const keys=JSON.parse(row.photos) as string[];if(keys.length)await del(keys);await db.query('DELETE FROM enquiries WHERE id=$1',[row.id]);}await db.query('DELETE FROM sessions WHERE expires<=$1',[now]);await db.query('DELETE FROM limits WHERE expires<=$1',[now]);}
