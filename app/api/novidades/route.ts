import {publishedNews} from '@/lib/news';
import {destinations} from '@/lib/news-validation';
import {json} from '@/lib/enquiry-server';
export async function GET(request:Request){const page=new URL(request.url).searchParams.get('page')??'novidades';if(!Object.hasOwn(destinations,page))return json({error:'Página inválida.'},400);try{const items=await publishedNews(page);return json({items:items.map(item=>({...item,image:item.image?`/api/novidades/${item.id}/imagem`:null}))});}catch{return json({error:'Novidades indisponíveis.'},503);}}
