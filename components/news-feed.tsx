import {publishedNews} from '@/lib/news';
export default async function NewsFeed({page}:{page:string}){
 let items;try{items=await publishedNews(page);}catch{return <p className="news-unavailable" role="status">As novidades estão temporariamente indisponíveis.</p>;}
 if(!items.length)return null;
 return <section className="cms-feed" aria-label="Novidades da Geometral">{items.map(item=><article className="cms-card" key={item.id}>{item.image&&<img src={`/api/novidades/${item.id}/imagem?v=${item.updated}`} alt={item.title} loading="lazy"/>}<div><time dateTime={new Date(item.created*1000).toISOString()}>{new Date(item.created*1000).toLocaleDateString('pt-PT')}</time><h2>{item.title}</h2><p>{item.body}</p></div></article>)}</section>;
}
