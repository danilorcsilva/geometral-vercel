export type Point = { x: number; y: number };
export type Wall = { id: number; points?: Point[]; mask?: Uint8Array; sourceMask?: Uint8Array; kind?: 'Parede' | 'Teto'; color: string };
export const MAX_BYTES = 12 * 1024 * 1024;
export const PALETTE = [
  { name: 'Linho', hex: '#e6dfd1' }, { name: 'Areia', hex: '#c6b293' },
  { name: 'Sálvia', hex: '#9ba58e' }, { name: 'Floresta', hex: '#314e40' },
  { name: 'Terracota', hex: '#ab7762' }, { name: 'Branco', hex: '#f5f3ed' },
];
export function photoType(bytes: Uint8Array): string | null {
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if ([137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v)) return 'image/png';
  if (String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP') return 'image/webp';
  return null;
}
export function contains(p: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) inside = !inside;
  }
  return inside;
}
export function validPolygon(points: Point[]): boolean {
  if (points.length < 3 || points.length > 30 || points.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1)) return false;
  let area = 0;
  const cross = (a:Point,b:Point,c:Point) => (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  for (let i=0; i<points.length; i++) {
    const a=points[i], b=points[(i+1)%points.length];
    area += a.x*b.y-b.x*a.y;
    for (let j=i+2; j<points.length; j++) {
      if (i===0 && j===points.length-1) continue;
      const c=points[j], d=points[(j+1)%points.length];
      if (cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0) return false;
    }
  }
  return Math.abs(area)/2 > 0.0005;
}
// Read only the original pixels: changing a colour never accumulates distortion.
export function recolor(source: Uint8ClampedArray, width: number, height: number, walls: Wall[]): Uint8ClampedArray<ArrayBuffer> {
  if (source.length !== width*height*4) throw new Error('Dimensões inválidas.');
  const output = new Uint8ClampedArray(source);
  for (const wall of walls) {
    if ((!wall.mask && !validPolygon(wall.points ?? [])) || (wall.mask && wall.mask.length !== width*height) || !/^#[\da-f]{6}$/i.test(wall.color)) throw new Error('Parede inválida.');
    const rgb=[1,3,5].map(i => parseInt(wall.color.slice(i,i+2),16));
    const pts=wall.points ?? [];
    const x0=wall.mask ? 0 : Math.max(0,Math.floor(Math.min(...pts.map(p=>p.x))*width));
    const x1=wall.mask ? width : Math.min(width,Math.ceil(Math.max(...pts.map(p=>p.x))*width));
    const y0=wall.mask ? 0 : Math.max(0,Math.floor(Math.min(...pts.map(p=>p.y))*height));
    const y1=wall.mask ? height : Math.min(height,Math.ceil(Math.max(...pts.map(p=>p.y))*height));
    const selected:number[]=[]; let luminance=0;
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      if (wall.mask ? !wall.mask[y*width+x] : !contains({x:(x+.5)/width,y:(y+.5)/height},pts)) continue;
      const i=(y*width+x)*4;
      if (source[i+3]===0) continue;
      selected.push(i); luminance+=source[i]*.2126+source[i+1]*.7152+source[i+2]*.0722;
    }
    const mean=Math.max(1,luminance/Math.max(1,selected.length));
    for(const i of selected) {
      const l=source[i]*.2126+source[i+1]*.7152+source[i+2]*.0722;
      const shade=Math.max(.15,Math.min(1.4,l/mean));
      for(let c=0;c<3;c++) output[i+c]=Math.min(255,rgb[c]*shade);
    }
  }
  return output;
}
export function colorLabel(hex:string):string {
  return `${PALETTE.find(p=>p.hex.toLowerCase()===hex.toLowerCase())?.name ?? 'Personalizada'} (${hex.toUpperCase()})`;
}
export function quoteMessage(walls:Wall[], location:string):string {
  return ['Olá, Geometral! Gostaria de pedir um orçamento de pintura.',
    location.trim() ? `Localização: ${location.trim().slice(0,160)}` : '',
    ...walls.map(w=>`${w.kind ?? 'Parede'} ${w.id}: ${colorLabel(w.color)}`),
    'Preparei uma pré-visualização de cores e vou anexar a imagem.',
    'As cores são referências digitais; gostaria de confirmar a tinta e os acabamentos.'].filter(Boolean).join('\n');
}

// Only model-approved surfaces can be selected. Object and uncertain labels are 0.
export function selectSurface(labels: Uint8Array, width: number, height: number, point: Point): {mask:Uint8Array;kind:'Parede'|'Teto'} | null {
  if (labels.length !== width*height || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
  const x=Math.max(0,Math.min(width-1,Math.floor(point.x*width)));
  const y=Math.max(0,Math.min(height-1,Math.floor(point.y*height)));
  const seed=y*width+x, label=labels[seed];
  if (label!==1 && label!==2) return null;
  const mask=new Uint8Array(labels.length), queue=new Int32Array(labels.length);
  let head=0,tail=1;queue[0]=seed;mask[seed]=1;
  while(head<tail) {
    const i=queue[head++], px=i%width;
    const visit=(n:number)=>{if(n>=0 && n<labels.length && !mask[n] && labels[n]===label){mask[n]=1;queue[tail++]=n;}};
    if(px>0)visit(i-1);if(px<width-1)visit(i+1);visit(i-width);visit(i+width);
  }
  return tail<Math.max(16,width*height*.0005)?null:{mask,kind:label===2?'Teto':'Parede'};
}

// Conservatively inset the paintable mask at boundaries against objects.
export function protectEdges(labels:Uint8Array,width:number,height:number,radius=2):Uint8Array {
  const out=new Uint8Array(labels.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++) {
    const i=y*width+x, label=labels[i];if(!label)continue;
    let safe=true;
    for(let dy=-radius;dy<=radius&&safe;dy++)for(let dx=-radius;dx<=radius;dx++) {
      const nx=x+dx,ny=y+dy;
      if(nx>=0&&nx<width&&ny>=0&&ny<height&&labels[ny*width+nx]!==label){safe=false;break;}
    }
    if(safe)out[i]=label;
  }
  return out;
}
