import TeamArea from '@/components/team-area';
export const metadata={title:'Pedido de orçamento | Geometral',robots:{index:false,follow:false}};
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <TeamArea id={id}/>;}
