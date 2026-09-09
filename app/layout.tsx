import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata={title:'Geometral | Pintura e acabamentos em Portugal',description:'Uma nova cor. Outra forma de sentir a casa. Pintura residencial, comercial e acabamentos personalizados. Fale com a Geometral pelo WhatsApp.'};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="pt-PT"><body>{children}</body></html>}
