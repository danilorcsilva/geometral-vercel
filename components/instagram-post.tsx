'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

export default function InstagramPost({ permalink, thumbnail, thumbnailWidth = 308, thumbnailHeight = 465 }: { permalink: string; thumbnail?: string; thumbnailWidth?: number; thumbnailHeight?: number }) {
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const script = document.createElement('script');
    script.src = 'https://www.instagram.com/embed.js';
    script.async = true;
    script.onerror = () => setFailed(true);
    script.onload = () => {
      const instagram = (window as Window & { instgrm?: { Embeds: { process: () => void } } }).instgrm;
      instagram?.Embeds.process();
    };
    document.body.appendChild(script);
    const timeout = window.setTimeout(() => {
      if (!container.current?.querySelector('iframe')) setFailed(true);
    }, 15000);
    return () => { script.remove(); window.clearTimeout(timeout); };
  }, [enabled]);

  return <div className="news-post">
    {!enabled ? <div className="instagram-permission">
      {thumbnail && <Image className="instagram-thumbnail" src={thumbnail} alt="Apresentação da Geometral e dos seus serviços de pintura e acabamentos" width={thumbnailWidth} height={thumbnailHeight} unoptimized />}
      <span className="eyebrow">GEOMETRAL NO INSTAGRAM</span>
      <h2>Uma publicação,<br /><em>um novo olhar.</em></h2>
      <p>Veja o vídeo de @geometral.acabamentos. Ao carregar, permite a ligação ao Instagram, que pode utilizar cookies e receber dados de navegação.</p>
      <button type="button" className="button" onClick={() => setEnabled(true)}>Carregar publicação</button>
    </div> : <div ref={container} className="instagram-container">
      <blockquote className="instagram-media" data-instgrm-captioned data-instgrm-permalink={permalink} data-instgrm-version="14">
        <a href={permalink} target="_blank" rel="noopener noreferrer">Ver a publicação de @geometral.acabamentos no Instagram</a>
      </blockquote>
      {failed && <output>Não foi possível carregar a publicação. Pode vê-la diretamente no Instagram.</output>}
    </div>}
    <a className="text-link" href={permalink} target="_blank" rel="noopener noreferrer">Ver no Instagram ↗</a>
  </div>;
}
