import {chart,point} from './geography.mjs'
import {vault} from './tollgrave.mjs'

// A town, a pass or a ruin is an anchor. NPCs, paving, battlefields and
// individual buildings are laid out in metres around those anchors.
export const start={x:0,z:13},water=-.48
const village=(id,name,u,v,r,h,stone)=>({id,name,...point(u,v),r,h:Math.round(h*128)/128,stone})
export const settlements=[
 {id:'haven',name:'Bellhaven',x:0,z:0,r:76,h:0,stone:[5.55,-4.65]},
 village('cross','Honeycross',1312,822,30,7.4,[-4,-3.9]),
 village('marsh','Redfen Watch',765,512,32,3.2,[4,4]),
 village('frost','Greycliff',384,371,32,18.3,[4,-4]),
 village('kiln','Glassworks',676,173,32,13.4,[-4,-4]),
 village('lantern','Lamplight',1664,754,32,4.1,[-4,4]),
 village('tide','Tidecross',1458,867,32,2.1,[4,4]),
 village('veil','Veilgrove',961,768,32,8.6,[-4,-4]),
 village('crown','Salt Keep',270,815,32,7.8,[4,4]),
 village('penny','Pennywick',1414,748,21,5.6,[-4,-3]),
 village('rookery','The Rookery',1616,846,21,3.8,[4,4]),
 village('kettle','Kettletop',545,349,21,15.2,[4,-4]),
 village('moss','Mosswake',879,829,23,4.9,[-4,4]),
 village('rose','Crownfast',448,610,68,13.2,[7,7]),
 village('arbor','Thornweald',1066,627,54,9.3,[-5,6]),
 village('silk','Sunsilk',1494,302,55,7.5,[6,-6]),
 village('fox','Foxrun',1182,530,32,9.8,[-5,-4]),
 village('lion','Lionglass',1660,408,34,8.1,[6,5]),
 village('reed','Reedwake',1214,879,33,1.9,[-5,4]),
 village('chord','Highchord Abbey',305,527,32,14.4,[-5,5]),
 village('wren','Wrenwood',996,516,33,12.3,[5,-5]),
 village('brass','The Brass Well',1612,276,35,6.1,[5,5]),
 village('sleet','Northlight',924,225,38,12.4,[4,-6]),
 village('firn','Rookery of Ice',342,148,34,17,[-4,6])
]
export const towns=Object.fromEntries(settlements.map(t=>[t.id,t]))

// Open fields around old bells, enemy sanctuaries and gates in the wilds.
const site=(u,v,h,r=13)=>({...point(u,v),h,r})
export const sites={
 ferry:{x:-69,z:13,h:1,r:6},mill:{x:11,z:47,h:0,r:7},
 grave:{x:-103,z:-48,h:2.4,r:8},
 kilnGate:{x:144,z:-88,h:9,r:16},choir:{x:12,z:-232,h:16.5,r:22},
 scholar:{x:23,z:-134,h:5.7,r:9},
 westwatch:site(857,565,11.3,16),cinderpost:site(794,217,14.6,20),gullpoint:site(1514,904,3.3,14),
 letterbox:site(1583,817,4.4,12),goose:site(1383,697,8.1,14),
 springs:site(566,391,10.4),laundry:site(831,877,6.2),
 orchard:site(1245,859,7.7,18),redmast:site(678,423,7.2,18),
 index:site(369,288,18.4,19),crucible:site(765,136,18.2,19),
 wickless:site(1680,719,4.3,17),surf:site(1508,921,3.1,18),
 thorn:site(908,847,7,18),queen:site(238,936,6.5,32),
 chapel:site(231,607,11.6),garrison:site(626,595,13.2),
 bark:site(1011,550,9.9),dream:site(1032,845,6.1),
 dial:site(1472,149,10.1),dunealtar:site(1701,465,9.1),beacon:site(1266,908,3.1),
 choirglass:site(219,654,11.4),weft:site(1011,888,7.8),diadem:site(1572,167,10.5),
 abbeyFall:site(234,661,10.5,17),harrow:site(1026,884,7.4,17),thirst:site(1588,157,12.1,17),
 oldhart:site(327,709,12),feathers:site(581,513,10),
 vixen:site(1262,456,8.6),firsthart:site(1051,854,7.2),
 collector:site(1507,175,10),serpent:site(1721,475,7.9),otter:site(1249,903,2.1),
 northBeacon:site(824,208,19),cradle:site(185,235,12.8),fort:site(479,129,20.8),
 islet:site(1714,113,3.4),reedbank:site(552,900,8.5),
 // Ruins, camps and lairs beside the long roads. See lairs.mjs.
 candlemine:{x:-37,z:212,h:10.1,r:13},oldyard:{x:253,z:13,h:5.2,r:19},farmstead:{x:-388,z:44,h:11.3,r:21},
 burntmill:{x:-715,z:41,h:2.7,r:14},bellwether:{x:-2723,z:-1029,h:11,r:15},brambleden:{x:-1580,z:-691,h:5.9,r:13},
 tattercamp:{x:-2008,z:-1464,h:15.3,r:17},spoolgrove:{x:-1832,z:260,h:10.1,r:15},gillcove:{x:-3272,z:58,h:2.5,r:16},
 galleon:{x:-3577,z:-94,h:1.4,r:17},saltlight:{x:-630,z:350,h:1.4,r:11},grinpool:{x:-3140,z:-418,h:1.9,r:11},
 ogrehall:{x:-2355,z:-798,h:8.8,r:17},aqueduct:{x:-3000,z:-101,h:5.8,r:25},vineyard:{x:-2690,z:-147,h:5.2,r:19},
 dolmen:{x:-3331,z:-572,h:8,r:11},hollowoak:{x:-1229,z:-244,h:7.8,r:15},lumbercamp:{x:-1037,z:193,h:9.1,r:15},
 regentshrine:{x:-679,z:-749,h:3.6,r:16},pyramid:{x:237,z:-716,h:7.9,r:25},buriedtitan:{x:-44,z:-862,h:8.9,r:15},
 bonefield:{x:243,z:-1121,h:6.8,r:18},ashenroost:{x:27,z:-1619,h:6.3,r:21},frozenspire:{x:-1641,z:-1385,h:17.9,r:16},
 frostgate:{x:-3237,z:-1349,h:16.1,r:14},
 // The door to Tollgrave, at the foot of the cliff below the Broken Choir.
 lychgate:{x:67,z:-173,h:8.6,r:11}
}
export const anchors={...sites,...towns}
export function local(id,x=0,z=0){
 const a=anchors[id]
 if(!a)throw Error('Unknown world anchor '+id)
 return [Math.round((a.x+x)*10000)/10000,Math.round((a.z+z)*10000)/10000]
}
export function place(id,x=0,z=0){
 const p=local(id,x,z)
 return {x:p[0],z:p[1]}
}
export const landmarksGrades=[
 ...Object.values(sites).map(a=>({...a,apron:a.r>=16?31:23}))
]

// The large map labels are the geographical regions. The numbers used by
// recipes, encounter tables, weather and ambience describe local districts.
export const regions=[
 ['The Chimevale',...chart(1437,694),'1–8'],
 ['Morrowwood',...chart(1118,557),'6–16'],
 ['Rosemarch',...chart(491,544),'6–14'],
 ['The Brass Downs',...chart(219,854),'10–12'],
 ['Rimewatch',...chart(422,334),'8–10'],
 ['The White Reach',...chart(561,140),'8–16'],
 ['Sunspun Expanse',...chart(1546,335),'14–18']
]
export const districts=[
 ['Bellhaven',0,0,71,1],['Briarwood',...chart(1483,769),142,3],
 ['Ember Rise',...chart(1599,748),160,4],['Hushmead',...chart(1514,745),146,1],
 ['The Broken Choir',...chart(1540,691),168,5],['Gullwater',...chart(1577,834),168,1],
 ['Amberfields',...chart(1340,783),246,3],['Redfen March',...chart(762,470),270,6],
 ['Rimewatch',...chart(421,387),210,8],['Cinder Scar',...chart(724,162),279,8],
 ['Lantern Strand',...chart(1634,737),134,5],['Tidecross Coast',...chart(1387,881),165,5],
 ['Veilgrove',...chart(893,800),223,7],['The Brass Downs',...chart(266,846),236,10],
 ['Rosemarch',...chart(456,559),285,11],['Morrowwood',...chart(1089,614),252,12],
 ['Sunspun Expanse',...chart(1482,240),288,14],['The White Reach',...chart(460,141),250,11],
 [vault.name,vault.x,vault.z,0,3]
]
const colours=['#e6c982','#9ddd69','#ff9947','#a9d05d','#c7abff','#79d9ff','#ebc354','#f99364',
 '#b3d6fd','#f29577','#f9d27f','#5de3cf','#a9acfa','#f7b19c','#f3a694','#53e1b4','#ffb960','#c2eeff','#d9b27c']
export const zones=districts.map(([name,x,z],i)=>[name,x,z,colours[i]])
export const grades=['Sanctuary','3–4','4–6','1–2','5–8','1–3','3–5','6–8','8–10','8–11','5–7','5–10','7–10','10–12','11–14','6–16','14–18','11–16','5–8']
