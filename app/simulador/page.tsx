import type {Metadata} from 'next';
import RoomStudio from '@/components/room-studio';
import {SiteHeader,SiteFooter} from '@/components/site-chrome';
export const metadata:Metadata={title:'Simulador de cores | Geometral Acabamentos'};
export default function SimulatorPage(){return <><SiteHeader/><main id="conteudo"><RoomStudio/></main><SiteFooter/></>;}
