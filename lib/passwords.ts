const encoder=new TextEncoder();
export const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
export async function digest(value:string){return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))));}
export function randomToken(){return hex(crypto.getRandomValues(new Uint8Array(32)));}
export async function passwordHash(password:string,salt=hex(crypto.getRandomValues(new Uint8Array(16)))){
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256);
 return `${salt}:${hex(new Uint8Array(bits))}`;
}
export async function passwordMatches(password:string,stored:string){
 if(!/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(stored))return false;
 const actual=await passwordHash(password,stored.split(':')[0]);let diff=0;for(let i=0;i<stored.length;i++)diff|=actual.charCodeAt(i)^stored.charCodeAt(i);return diff===0;
}
