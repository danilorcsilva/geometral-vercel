import {Pool} from 'pg';
import {drizzle} from 'drizzle-orm/node-postgres';
import {migrate} from 'drizzle-orm/node-postgres/migrator';
const pool=new Pool({connectionString:process.env.DATABASE_URL_UNPOOLED||process.env.DATABASE_URL,max:1});
try{await migrate(drizzle(pool),{migrationsFolder:'drizzle-postgres'});console.log('Migrations applied');}finally{await pool.end();}
