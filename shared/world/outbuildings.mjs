import {place} from './atlas.mjs'
import {facing} from './plan.mjs'
import {lairs,lairWorks,lairManner} from './lairs.mjs'

// Barns, kilns, chapels and everything else a village builds between its
// houses. The sculptor, the sight checks and a walker's shins share these
// numbers. A part is [u,v,w,d,h,see-through,turn], seen from the front.
const post=(u,v,w=.36,h=3)=>[u,v,w,w,h,true]
const pair=(u,v,w,h)=>[post(-u,v,w,h),post(u,v,w,h)]
// Three crossed boxes follow a round wall to within a hand's breadth.
const round=(r,h,{u=0,v=0,k=1,low=false}={})=>[[.98,.44],[.76,.76],[.44,.98]].map(([a,b])=>[u,v,a*2*r,b*2*r*k,h,low])
const ring=(n,r,at,w,d,h)=>Array.from({length:n},(_,i)=>{
 const a=i*Math.PI*2/n+at
 return [r*Math.sin(a),r*Math.cos(a),w,d,h,true,a/(Math.PI/2)]
})
const sides=(w,d,t,h,v=0,see=true)=>[-1,1].map(s=>[s*w/2,v,t,d,h,see])

export const works={
 // The farm.
 barn:{w:9.4,d:12,height:10.2,parts:[[0,0,8.8,11.3,7.2]]},
 shed:{w:3.4,d:3,height:3.2,parts:[[0,0,3.1,2.5,2.9]]},
 coop:{w:3,d:3,height:2.8,parts:[[.16,0,2.5,1.7,2.2,true]]},
 woodshed:{w:4.6,d:2.4,height:2.8,parts:[[0,0,4.3,2.1,2.6],[1.5,1.62,.5,.5,.52,true]]},
 cartshed:{w:7.8,d:5,height:4.9,parts:[[0,-2,7.3,.36,3.6,true],...sides(7,4.2,.36,3.6),...[-3.5,-1.17,1.17,3.5].map(u=>post(u,2,.36)),
  [-2.33,-.35,1.7,3.1,1.9,true],[2.2,-1.35,1.8,1.4,1.7,true]]},
 granary:{w:3.9,d:3.9,height:6.4,parts:[[0,0,3.3,3.3,5],[0,2.2,.98,1.05,.5,true]]},
 dovecote:{w:4.4,d:4.4,height:9.4,parts:round(1.84,7.4)},
 rick:{w:3.6,d:3.6,height:2.8,parts:round(1.52,2.5,{low:true})},
 wellhouse:{w:2.4,d:2.4,height:3.2,parts:[...round(.96,1.9,{low:true}),...pair(.98,0,.24,3)]},
 plot:{w:6,d:5,height:2.2,parts:[[0,-2.35,5.8,.16,.92,true],...sides(5.7,4.7,.16,.92),[-1.7,2.35,2.3,.16,.92,true],[1.7,2.35,2.3,.16,.92,true]]},
 smokehouse:{w:3,d:3,height:5.6,parts:[[0,0,2.25,2.25,4.6],[1.34,-.1,.55,1.25,.7,true]]},
 guardpost:{w:4,d:3.8,height:5.2,parts:[[0,-1.38,3.3,.4,2.7,true],...sides(3,2.8,.4,2.7),...pair(1.25,1.35,.6,2.7),[.9,-.1,.7,.7,.72,true],[-1.55,2.3,.62,.62,1.7,true]]},
 // Along the water.
 hull:{w:6.6,d:13,height:6.2,parts:[[0,-.7,5.4,7.2,5.2],[0,3.5,4,2.2,5],[0,-4.8,4,1.6,5]]},
 lampwall:{w:10,d:2.6,height:6.2,parts:[[0,0,9.6,1.4,5.6]]},
 boathouse:{w:5.4,d:7.4,height:5.6,parts:[...sides(4.4,6.3,.4,3.4),[0,-3.1,4.6,.4,3.4,true],[0,-.2,1.7,4.9,1.7,true]]},
 windpump:{w:4,d:4,height:10,parts:[...pair(1.4,1.4,.46,3),...pair(1.4,-1.4,.46,3),[0,0,1,1,2,true]]},
 oysterhouse:{w:5.6,d:6.4,height:5.6,parts:[[0,.12,5.1,5.7,1.06,true],[0,-.3,4.6,4.7,4.4]]},
 pilehouse:{w:6,d:7.4,height:7,parts:[-1,0,1].flatMap(i=>[-1,0,1].map(j=>post(i*2.2,-.55+j*2.5,.3,2.2)))},
 flightdeck:{w:5,d:5,height:10,parts:[...pair(1.85,1.85,.34,5),...pair(1.85,-1.85,.34,5)]},
 aviary:{w:5.4,d:5.4,height:6.4,parts:round(2.26,4.6,{low:true})},
 // Crafts.
 bottlekiln:{w:6,d:6,height:10,parts:[...round(2.5,8),[1.7,2.4,1.5,.42,1,true,.395],[-1.9,2.17,1.45,.65,.9,true,-.458]]},
 glassrack:{w:3.6,d:2,height:2,parts:[[0,0,3.4,1.3,1.95,true]]},
 salthouse:{w:8.4,d:8.4,height:10.4,parts:round(3.45,6)},
 saltpan:{w:4.4,d:3.6,height:2.4,parts:[[0,0,3.7,2.7,1.9,true]]},
 kettlehouse:{w:7,d:7,height:7,parts:[...round(2.5,6.4),[2.32,1.66,1.35,.45,1.4,true,.605],[-2.05,1.99,1.55,.65,1.1,true,-.509]]},
 sawmill:{w:9.4,d:6,height:5,parts:[...[-4.1,-1.37,1.37,4.1].flatMap(u=>[post(u,2.3,.36),post(u,-2.5,.36)]),
  [0,-.1,7.8,1.2,1.7,true],[4.98,-.15,1.1,4.3,1.6,true],[-2.4,3.45,3.7,1.7,1.2,true]]},
 clamp:{w:4.6,d:4.6,height:2.4,parts:round(1.86,2.2,{low:true})},
 pumphouse:{w:6.6,d:7.2,height:7.4,parts:[[0,-.3,5.5,5.9,5.2],...round(.6,1.9,{u:-2.95,v:-2.35,low:true}),[-2.97,1.2,.4,2.8,2.8,true],[3.02,1.7,.75,1.45,.62,true]]},
 // Chapels, cells and older stones.
 stave:{w:7.4,d:10,height:13.6,parts:[[0,0,6.6,8.4,9]]},
 chapel:{w:8.4,d:12.6,height:13,parts:[[0,-.75,7,10.1,9],...[-1,1].flatMap(s=>[-4.52,-1.5,1.5,4.52].map(v=>[s*3.64,v-.75,.84,.68,3.8]))]},
 cloister:{w:12.4,d:12.4,height:4.4,parts:[0,1,2,3].flatMap(q=>{
  const [c,s]=facing(q),turn=(u,v,w,d,h)=>[c*u+s*v,c*v-s*u,q%2?d:w,q%2?w:d,h,true]
  return [turn(-3.42,5.5,4.55,.42,3.5),turn(3.42,5.5,4.55,.42,3.5),...[-3.3,-1.98,-.66,.66,1.98].map(u=>turn(u,3.3,.34,.34,2.7))]
 }).concat(round(.98,1.7,{low:true}))},
 cell:{w:4,d:4,height:3.6,parts:round(1.78,3.4)},
 moonwell:{w:7,d:7,height:3.9,parts:[...ring(7,2.78,.22,1,.62,2.7),...round(1.6,.54,{low:true})]},
 sunshrine:{w:8,d:9,height:6.6,parts:[[0,0,7.4,7.4,1.05],[0,0,5.65,5.65,2.05],[0,0,3.95,3.95,3],
  ...Array.from({length:8},(_,i)=>[0,4.6-i/9*2.73,2.5,.52,.28+i/3,true]),[0,.2,1.1,1.9,4.5,true],[0,-.75,2.4,.4,6.4,true]]},
 owlpost:{w:2,d:2,height:6.2,parts:round(.58,5.2)},
 // Houses nobody else would build.
 skep:{w:8,d:8,height:6.8,parts:[...round(3.66,.54,{low:true}),...round(3.06,6)]},
 moothall:{w:7,d:8,height:11.2,parts:[...[-3.3,-1.1,1.1,3.3].flatMap(v=>pair(2.9,v,.44,2.9)),[.2,-.55,1.9,.9,.98,true],[0,2.7,1.95,.4,.52,true],[3.88,1.5,.95,3.6,2.9,true]]},
 goosepalace:{w:4,d:4.6,height:5.4,parts:round(1.74,4.2)},
 burrow:{w:7.6,d:7,height:5,parts:round(3.26,3,{v:-.25,k:.86})},
 capcottage:{w:8,d:8,height:6.6,parts:round(2.36,5.4)},
 silkrack:{w:7,d:3.2,height:5,parts:[-3.15,-1.05,1.05,3.15].map(u=>[u,0,.26,2.4,4,true])},
 rootlodge:{w:8,d:8,height:9.2,parts:round(2.96,8)},
 caravanserai:{w:15,d:5,height:4.9,parts:[[0,-2.06,14.6,.44,4.2,true],...sides(14.3,4.2,.44,4.2),...[-2.5,-1.5,-.5,.5,1.5,2.5].map(i=>post(i*2.8,1.87,.72,4.2))]},
 windtower:{w:4.6,d:4.6,height:13.6,parts:[[0,0,3.34,3.34,12]]},
 lodge:{w:8,d:9.6,height:7.6,parts:[[0,-.4,6.9,7.7,6.4]]},
 whalehall:{w:7.4,d:13,height:5.6,parts:[[0,-1.72,6,8,4.6],...pair(2.72,3.5,.34,3),...pair(2.6,4.8,.34,3),...pair(1.75,6.2,.62,3)]},
 iceden:{w:6,d:7,height:3.8,parts:[...round(2.5,3.1,{v:-.7}),[0,2.1,2.5,1.6,1.8]]},
 roost:{w:4.4,d:4.4,height:6.6,parts:round(1.72,6)},
 stables:{w:13.4,d:6.2,height:8.2,parts:[[0,0,12.7,5.1,5.4]]},
 ...lairWorks
}
// Posts in the wilds borrow the carpentry of the nearest village.
export const manner={westwatch:'fox',cinderpost:'kettle',gullpoint:'tide',...lairManner}
const yards={
 cross:[['skep',-8,22,1.75],['barn',-24,-12,0.25],['plot',6,12,2],['cartshed',-15,-22,0.25],['granary',6,-19,0],
  ['rick',-31,-6,0.5],['coop',-5,-19,0.25],['wellhouse',-4,-13,0]],
 marsh:[['hull',17,10,2.25],['smokehouse',5,-27,3.75],['guardpost',-6,29,1.75],['woodshed',-6,-19,0.5],['shed',6,18,2.5],
  ['pilehouse',8,28,2.5]],
 frost:[['stave',-10,17,1.25],['woodshed',-6,-23,0.5],['shed',5,-10,3.75],['guardpost',12,-27,3.75],['woodshed',-11,1,1],
  ['granary',-5,-10,0]],
 kiln:[['bottlekiln',7,19,2.25],['bottlekiln',14,23,1.75],['glassrack',21,21,2.25],['glassrack',10,10,2.5],['shed',-24,9,1.5],
  ['woodshed',-28,-3,0.5],['cartshed',-8,12,1.25]],
 lantern:[['lampwall',7,18,2.75],['boathouse',-8,28,1.5],['coop',18,3,2.75],['plot',-22,10,1.25],['shed',5,-8,3.75],
  ['wellhouse',4,-21,0]],
 tide:[['oysterhouse',-6,-20,0],['windpump',5,19,2.25],['granary',-8,11,1.75],['plot',-12,-1,1],['shed',6,-16,3.5],
  ['boathouse',7,-28,3.75]],
 veil:[['burrow',18,-8,3.5],['moonwell',-6,-22,0],['plot',22,7,3],['burrow',-7,9,1.75],['shed',6,-20,3.5],
  ['wellhouse',-21,5,1.25]],
 crown:[['salthouse',-7,23,2],['saltpan',-15,23,1.75],['saltpan',-10,11,0.75],['cartshed',6,-10,3.5],['guardpost',-29,-6,0.75],
  ['rick',-29,5,1.25]],
 penny:[['moothall',9,16,2.75],['goosepalace',-12,0,1],['plot',7,-14,3.5],['dovecote',-5,-13,0],['coop',-5,10,1.75],
  ['cartshed',18,8,2.75],['rick',-5,19,1.75]],
 rookery:[['flightdeck',11,-6,3.25],['aviary',-9,9,1.75],['boathouse',8,-17,3.5],['shed',6,17,2.5],['plot',-17,-11,1]],
 kettle:[['kettlehouse',7,-10,3.75],['woodshed',-4,-10,0],['shed',9,6,2.5],['coop',-7,21,1.25],['granary',-15,14,1.25]],
 moss:[['capcottage',8,12,2.75],['silkrack',10,-4,3.25],['silkrack',17,-1,3.25],['plot',-8,-15,0.75],['shed',-17,-6,0.5]],
 westwatch:[['guardpost',-10,-1,1],['woodshed',10,0,3.25]],
 cinderpost:[['guardpost',8,9,2.25],['shed',-12,-3,0.75]],
 gullpoint:[['guardpost',-5,-7,0.25],['smokehouse',7,5,2.5]],
 rose:[['chapel',-35,12,1.75],['stables',9,54,2.75],['dovecote',-6,49,1.5],['cartshed',-38,-7,1],['plot',38,-8,3.75],
  ['guardpost',54,-6,3.5]],
 arbor:[['rootlodge',-10,-33,0.5],['owlpost',-4,33,1.75],['rootlodge',-37,-10,0],['owlpost',11,28,2.25],['woodshed',-15,-20,0],
  ['plot',20,7,2.5],['wellhouse',-19,13,1.5],['shed',-5,22,1.75]],
 silk:[['caravanserai',-41,9,1.75],['windtower',31,14,2.75],['windtower',-11,-27,0],['plot',13,26,2],['granary',-5,34,2],
  ['wellhouse',-12,27,1.75]],
 fox:[['lodge',19,7,3],['burrow',-13,22,1.25],['plot',-19,-6,1],['burrow',25,-9,0],['woodshed',7,-7,3.5],['coop',2,9,2]],
 lion:[['sunshrine',-23,-14,0.25],['windtower',21,6,2.5],['plot',-7,9,1.25],['granary',-4,-9,0.25],['windtower',8,-5,3],
  ['cartshed',-31,2,1]],
 reed:[['pilehouse',-29,-8,0.5],['pilehouse',-28,-18,0.75],['smokehouse',-8,-15,0.5],['boathouse',-29,8,1.5],
  ['plot',26,-7,3.5],['shed',14,-6,3.5]],
 chord:[['cloister',-9,21,2],['cell',5,19,2.25],['cell',9,15,2.5],['cell',12,10,2.25],['dovecote',-20,14,1.25],
  ['plot',-25,-7,0.5],['woodshed',-20,6,1.5]],
 wren:[['sawmill',24,-9,3.75],['clamp',-6,30,1.75],['clamp',-6,24,1.75],['woodshed',-9,18,2],['lodge',-10,-24,0.75],
  ['shed',19,8,3],['plot',-7,-13,0.5]],
 brass:[['pumphouse',7,-19,3.75],['windtower',-7,20,1.75],['granary',-19,-7,0.75],['cartshed',18,6,2],['plot',7,28,2.5],
  ['windtower',23,-6,3.5]],
 sleet:[['whalehall',22,6,3],['woodshed',10,-17,0],['smokehouse',-21,5,1.25],['iceden',2,12,2],['shed',-7,15,2],
  ['guardpost',-34,-6,0.75]],
 firn:[['iceden',-6,-21,0],['iceden',-13,-27,3.75],['roost',6,18,2],['roost',-18,6,1.5],['woodshed',16,-5,3],
  ['shed',-16,-6,1]],
 haven:[['barn',49,53,2.25],['woodshed',24,-45,3.75],['dovecote',-32,26,1],['plot',-27,-38,1],['shed',55,36,3],
  ['coop',20,58,2],['plot',55,-40,3.75],['rick',55,46,2.25],['cartshed',-55,11,1.5]]
}
const size=kind=>({w:works[kind].w,d:works[kind].d,height:works[kind].height})
export const outbuildings=[
 ...Object.entries(yards).flatMap(([spot,rows])=>rows.map(([kind,u,v,q])=>({kind,spot,town:manner[spot]||spot,...place(spot,u,v),q,...size(kind)}))),
 ...lairs.map(a=>({...a,spot:a.town,town:manner[a.town],...size(a.kind)}))
]
