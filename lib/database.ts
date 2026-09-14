import {Pool} from 'pg';
import {attachDatabasePool} from '@vercel/functions';
import {drizzle} from 'drizzle-orm/node-postgres';
let pool:Pool|undefined;
export function database(){
 if(!process.env.DATABASE_URL)throw Error('Database is not configured');
 if(!pool){pool=new Pool({connectionString:process.env.DATABASE_URL,max:3,idleTimeoutMillis:5000,connectionTimeoutMillis:10000});attachDatabasePool(pool);}
 return drizzle(pool);
}
export function connection(){database();return pool!;}
