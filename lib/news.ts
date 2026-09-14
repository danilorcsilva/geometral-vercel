import {and,desc,eq} from 'drizzle-orm';
import {database} from './database';
import {news} from '@/db/schema';
export async function publishedNews(page:string){return database().select({id:news.id,title:news.title,body:news.body,page:news.page,image:news.image,created:news.created,updated:news.updated}).from(news).where(and(eq(news.page,page),eq(news.status,'published'))).orderBy(desc(news.created)).limit(50);}
