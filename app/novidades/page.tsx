import NewsFeed from '@/components/news-feed';
export const dynamic='force-dynamic';
import type { Metadata } from 'next';
import { SiteHeader, SiteFooter } from '@/components/site-chrome';
import InstagramPost from '@/components/instagram-post';

export const metadata: Metadata = {
  title: 'Novidades | Geometral Acabamentos',
  description: 'Acompanhe as publicações da Geometral: pintura, acabamentos e inspiração para transformar espaços.',
};

export default function Novidades() {
  return <>
    <SiteHeader />
    <main id="conteudo" className="news-page wrap">
      <header className="news-heading">
        <p className="eyebrow">O DIA A DIA DA GEOMETRAL</p>
        <h1>Novidades<em> & inspiração.</em></h1>
        <p>Um olhar sobre a pintura e os acabamentos, partilhado pela Geometral.</p>
      </header>
      <NewsFeed page="novidades"/>
      <article className="news-feature" aria-label="Publicação da Geometral no Instagram">
        <div className="news-intro">
          <p className="eyebrow">EM DESTAQUE · INSTAGRAM</p>
          <h2>Acompanhe<br /><em>cada detalhe.</em></h2>
          <p>As nossas partilhas também têm lugar aqui. Veja as publicações em destaque e acompanhe a Geometral no Instagram.</p>
          <a className="text-link" href="https://www.instagram.com/geometral.acabamentos/" target="_blank" rel="noopener noreferrer">@geometral.acabamentos ↗</a>
        </div>
        <div className="news-posts">
          <InstagramPost permalink="https://www.instagram.com/reel/Daq2DozuRsA/" thumbnail="/images/novidades/Daq2DozuRsA.png" />
          <InstagramPost permalink="https://www.instagram.com/reel/DakfvofO9eh/" thumbnail="/images/novidades/DakfvofO9eh.png" thumbnailWidth={311} thumbnailHeight={521} />
          <InstagramPost permalink="https://www.instagram.com/reel/DdG7-j0Aw21/" />
        </div>
      </article>
    </main>
    <SiteFooter />
  </>;
}
