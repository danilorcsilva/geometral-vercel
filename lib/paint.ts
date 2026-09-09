export type Point = { x: number; y: number };
export type Wall = { id: number; points: Point[]; color: string };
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
    if (!validPolygon(wall.points) || !/^#[\da-f]{6}$/i.test(wall.color)) throw new Error('Parede inválida.');
    const rgb=[1,3,5].map(i => parseInt(wall.color.slice(i,i+2),16));
    const x0=Math.max(0,Math.floor(Math.min(...wall.points.map(p=>p.x))*width));
    const x1=Math.min(width,Math.ceil(Math.max(...wall.points.map(p=>p.x))*width));
    const y0=Math.max(0,Math.floor(Math.min(...wall.points.map(p=>p.y))*height));
    const y1=Math.min(height,Math.ceil(Math.max(...wall.points.map(p=>p.y))*height));
    const selected:number[]=[]; let luminance=0;
    for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
      if (!contains({x:(x+.5)/width,y:(y+.5)/height},wall.points)) continue;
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
    ...walls.map(w=>`Parede ${w.id}: ${colorLabel(w.color)}`),
    'Preparei uma pré-visualização de cores e vou anexar a imagem.',
    'As cores são referências digitais; gostaria de confirmar a tinta e os acabamentos.'].filter(Boolean).join('\n');
}
