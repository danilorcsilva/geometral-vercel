export const COLOURS = [
 ['neve','Neve','#f4f3ef','Neutros'],['marfim','Marfim','#e8e0cd','Neutros'],['linho','Linho','#d7cbb5','Neutros'],['areia','Areia','#c5b191','Neutros'],['greige','Greige','#aaa399','Neutros'],['pedra','Pedra','#7f8585','Neutros'],
 ['salvia','Sálvia','#a1ad94','Verdes'],['eucalipto','Eucalipto','#768e83','Verdes'],['azeitona','Azeitona','#777849','Verdes'],['musgo','Musgo','#586447','Verdes'],['floresta','Floresta','#314f43','Verdes'],['petroleo','Petróleo','#315d60','Verdes'],
 ['bruma','Bruma','#b7c8cf','Azuis'],['ceu','Céu','#8baac2','Azuis'],['ardosia','Ardósia','#697e92','Azuis'],['oceano','Oceano','#366586','Azuis'],['noite','Noite','#2d3c54','Azuis'],['lavanda','Lavanda','#a7a0b5','Azuis'],
 ['argila','Argila','#c79780','Terra'],['terracota','Terracota','#ad6c50','Terra'],['tijolo','Tijolo','#874c3d','Terra'],['ocre','Ocre','#bc9148','Terra'],['rosa','Rosa antigo','#c29896','Terra'],['cacau','Cacau','#786357','Terra'],
 ['calcario','Calcário','#ded8c9','Neutros'],['aveia','Aveia','#ccbda3','Neutros'],['taupe','Taupe','#998779','Neutros'],['cimento','Cimento','#96938c','Neutros'],
 ['barro','Barro rosado','#ba8d7a','Terra'],['cobre','Cobre queimado','#995f46','Terra'],['oliva','Oliva mineral','#898b68','Verdes'],['azul-mineral','Azul mineral','#7e979f','Azuis'],
].map(([id,name,hex,family])=>({id,name,hex,family}));
export const FINISHES = [
 {id:'mate',name:'Mate liso',description:'Aspeto uniforme, sem brilho.'},
 {id:'acetinado',name:'Acetinado',description:'Reflexo suave e luminoso.'},
 {id:'areado',name:'Areado fino',description:'Grão subtil, inspirado em efeitos de quartzo.'},
 {id:'cal',name:'Efeito limewash',description:'Aspeto mate de cal, com nuvens de cor e pinceladas suaves sobrepostas.'},
 {id:'esponja',name:'Velatura com esponja',description:'Camadas translúcidas com marcas irregulares de esponja e contraste entre tons.'},
 {id:'estuque',name:'Estuque decorativo',description:'Movimento espatulado e contraste delicado.'},
 {id:'metalizado',name:'Metalizado suave',description:'Reflexos decorativos com brilho pontual.'},
];
export type Room = {id:string;name:string;subtitle:string;image:string;wall:number[][];holes?:number[][][]};
const xy=(points:number[][])=>points.map(([x,y])=>[x/1536,y/1024]);
export const ROOMS:Room[] = [
 {id:'sala',name:'Sala',subtitle:'Luz, convívio e uma parede com presença.',image:'/images/rooms/sala.jpg',wall:xy([[131,0],[1406,0],[1406,703],[1360,703],[1357,634],[1352,618],[1345,610],[1320,602],[1265,596],[1210,595],[1215,546],[1205,540],[1140,548],[1070,545],[1061,559],[1008,555],[953,550],[944,558],[846,564],[748,565],[657,563],[594,561],[521,558],[518,546],[477,550],[405,557],[400,545],[371,552],[330,555],[273,551],[254,551],[250,560],[254,583],[209,590],[170,601],[131,610]])},
 {id:'quarto',name:'Quarto',subtitle:'Um refúgio para abrandar.',image:'/images/rooms/quarto.jpg',wall:xy([[55,0],[1497,0],[1497,771],[1373,771],[1373,727],[1310,717],[1308,685],[1272,685],[1270,716],[1180,705],[1170,713],[1150,701],[1091,678],[1090,576],[1040,576],[1038,561],[997,568],[898,570],[860,566],[796,568],[760,560],[749,567],[676,573],[578,569],[504,570],[466,563],[462,576],[434,576],[434,678],[411,685],[370,710],[329,718],[325,710],[293,710],[290,684],[216,684],[214,712],[206,715],[206,726],[152,734],[152,771],[55,771]])},
 {id:'cozinha',name:'Cozinha',subtitle:'Cor no coração da casa.',image:'/images/rooms/cozinha.jpg',wall:xy([[80,0],[1536,0],[1536,671],[1510,670],[1507,602],[1495,593],[1482,582],[1482,568],[1460,562],[1458,540],[1461,533],[1456,524],[1447,522],[1438,528],[1437,541],[1440,557],[1426,569],[1414,573],[1408,585],[1399,573],[1386,573],[1377,580],[1377,596],[1385,615],[1384,627],[1380,686],[690,686],[690,654],[663,654],[661,568],[655,554],[646,553],[640,562],[637,581],[642,637],[645,640],[645,686],[368,686],[368,615],[360,613],[360,607],[351,607],[350,615],[340,618],[340,687],[334,687],[334,618],[327,615],[327,610],[313,610],[312,615],[303,616],[302,687],[257,687],[270,667],[273,650],[250,646],[237,642],[224,633],[208,633],[196,638],[182,639],[177,646],[141,650],[140,661],[151,681],[163,687],[80,687]])},
];
export type Selection={room:string;colour:string;finish:string};
export const DEFAULT_SELECTION:Selection={room:'sala',colour:'aveia',finish:'cal'};
export function validSelection(value:unknown):value is Selection {
 if(!value||typeof value!=='object')return false;
 const v=value as Selection;
 return ROOMS.some(x=>x.id===v.room)&&COLOURS.some(x=>x.id===v.colour)&&FINISHES.some(x=>x.id===v.finish);
}
export function selectionLabel(s:Selection){return `${ROOMS.find(r=>r.id===s.room)?.name} · ${COLOURS.find(c=>c.id===s.colour)?.name} · ${FINISHES.find(f=>f.id===s.finish)?.name}`;}
