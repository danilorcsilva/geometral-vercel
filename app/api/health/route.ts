import {connection} from '@/lib/database';
export async function GET(){try{await connection().query('SELECT 1 FROM news LIMIT 1');return Response.json({status:'ok',database:'connected'},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({status:'unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});}}
