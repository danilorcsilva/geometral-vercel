'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

let embedScript: Promise<void> | undefined;
function loadInstagram() {
  if (!embedScript) embedScript = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://www.instagram.com/embed.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { embedScript = undefined; script.remove(); reject(new Error('Instagram unavailable')); };
    document.body.appendChild(script);
  });
  return embedScript;
}

export default function InstagramPost({ permalink, thumbnail, thumbnailWidth = 308, thumbnailHeight = 465 }: { permalink: string; thumbnail?: string; thumbnailWidth?: number; thumbnailHeight?: number }) {
  const [failed, setFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    loadInstagram().then(() => {
      if (!active) return;
      const instagram = (window as Window & { instgrm?: { Embeds: { process: () => void } } }).instgrm;
      instagram?.Embeds.process();
    }).catch(() => { if (active) setFailed(true); });
    const timeout = window.setTimeout(() => {
      if (!container.current?.querySelector('iframe')) setFailed(true);
    }, 15000);
    return () => { active = false; window.clearTimeout(timeout); };
  }, []);

  return <div className="news-post">
    <div ref={container} className="instagram-container">
      <blockquote className="instagram-media" data-instgrm-captioned data-instgrm-permalink={permalink} data-instgrm-version="14">
        {thumbnail && <Image className="instagram-thumbnail" src={thumbnail} alt="Apresentação da Geometral e dos seus serviços de pintura e acabamentos" width={thumbnailWidth} height={thumbnailHeight} unoptimized />}
        <a href={permalink} target="_blank" rel="noopener noreferrer">Ver a publicação de @geometral.acabamentos no Instagram</a>
      </blockquote>
      {failed && <output>Não foi possível carregar a publicação. Pode vê-la diretamente no Instagram.</output>}
    </div>
    <a className="text-link" href={permalink} target="_blank" rel="noopener noreferrer">Ver no Instagram ↗</a>
  </div>;
}
