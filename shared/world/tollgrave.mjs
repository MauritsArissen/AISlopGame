// Tollgrave, the vault below the Broken Choir. It lies in a corner of the
// open sea that nobody can sail to, and every company has a copy to itself.
// The realm, the sculptor and the client all build it from this plan.
// Rooms are drawn in metres from the middle: u to the east, v to the south.
// The party is a suggestion: made for three, and five is the most it holds.
export const vault={x:843,z:599,w:150,d:232,index:18,name:'Tollgrave',level:5,party:[3,5]}
export const inVault=(x,z)=>Math.abs(x-vault.x)<=vault.w/2&&Math.abs(z-vault.z)<=vault.d/2
export const below=(u,v)=>({x:vault.x+u,z:vault.z+v})

const box=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]]
const clipped=(u,v,w,d,c)=>[[u-w/2+c,v-d/2],[u+w/2-c,v-d/2],[u+w/2,v-d/2+c],[u+w/2,v+d/2-c],[u+w/2-c,v+d/2],[u-w/2+c,v+d/2],[u-w/2,v+d/2-c],[u-w/2,v-d/2+c]]
const wheel=(u,v,r,n)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n;return [u+r*Math.sin(a)/Math.cos(Math.PI/n),v-r*Math.cos(a)/Math.cos(Math.PI/n)]})

// Corners run clockwise as seen on a map. `h` is the height of the floor
// and `top` the height of the vault above it, which starts at `spring` on
// the wall and is full height `reach` metres from it.
export const halls=[
 {id:'porch',name:'The Lych Door',at:[0,96],shape:box(0,96,14,14),h:14,top:10.4,spring:6.8,reach:6.2},
 {id:'nave',name:'The Hall of Names',at:[0,58],shape:box(0,58,20,46),h:11,top:12.4,spring:7,reach:8.8},
 {id:'chandlery',name:'The Chandlery',at:[0,10],shape:clipped(0,10,34,34,9),h:9,top:15,spring:7.4,reach:10,lair:'tallow'},
 {id:'foundry',name:'The Casting Floor',at:[-45,-2],shape:clipped(-45,-2,36,28,4),h:7,top:12.4,spring:6.8,reach:6},
 {id:'garth',name:'The Garth of Cracked Bells',at:[-52,-44],shape:clipped(-52,-44,36,36,10),h:5,top:15.6,spring:7,reach:10.5,lair:'sexton'},
 {id:'gallery',name:'The Rope Walk',at:[-2,-48],shape:box(-2,-48,44,16),h:5,top:11.4,spring:6.9,reach:6.8},
 {id:'silence',name:'The Silent Bell',at:[12,-88],shape:wheel(12,-88,22,16),h:3,top:21,spring:9.4,reach:15,lair:'unrung'}
]
// A passage leads from one floor to the next. The first height belongs to
// its first end. `along` is the way it runs.
export const passages=[
 {id:'stair',shape:box(0,85,6,8.4),from:[0,89],to:[0,81],h:[14,11],top:6.2,spring:3.5,reach:2.7},
 {id:'descent',shape:box(0,31,6,8.4),from:[0,35],to:[0,27],h:[11,9],top:6.2,spring:3.5,reach:2.7},
 {id:'flue',shape:box(-22,6,10.4,6),from:[-17,6],to:[-27,6],h:[9,7],top:6,spring:3.4,reach:2.7},
 {id:'sluice',shape:box(-52,-21,6,10.4),from:[-52,-16],to:[-52,-26],h:[7,5],top:6,spring:3.4,reach:2.7},
 {id:'crossing',shape:box(-29,-48,10.4,6),from:[-34,-48],to:[-24,-48],h:[5,5],top:6,spring:3.4,reach:2.7},
 {id:'last',shape:box(12,-61,7,10.6),from:[12,-56],to:[12,-66],h:[5,3],top:6.6,spring:3.6,reach:3.1}
]
export const spaces=[...halls,...passages]
// Portcullises. A closed one stops a hero, a spell and a creature. `way` is
// the side it looks to and `until` names the resident who holds it shut.
export const gates=[
 {id:0,u:0,v:27.4,w:6,d:.8,lair:'tallow'},
 {id:1,u:-17.4,v:6,w:.8,d:6,until:'tallow',lair:'tallow'},
 {id:2,u:-52,v:-25.6,w:6,d:.8,lair:'sexton'},
 {id:3,u:-33.6,v:-48,w:.8,d:6,until:'sexton',lair:'sexton'},
 {id:4,u:12,v:-65.6,w:7,d:.8,lair:'unrung'}
].map(g=>({...g,...below(g.u,g.v)}))
export const barring=(mask,x,z,r=.37)=>{
 for(const g of gates)if(mask>>g.id&1&&Math.abs(x-g.x)<g.w/2+r&&Math.abs(z-g.z)<g.d/2+r)return true
 return false
}
// Whether a straight line runs into a closed portcullis.
export function barred(mask,a,b){
 if(!mask)return false
 const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.3)
 for(let i=0;i<=n;i++)if(barring(mask,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,.05))return true
 return false
}

// Distance to the outline of a space, negative on its floor.
export function edge(shape,u,v){
 const sides=shape.sides||=shape.map(([a,b],i)=>{
  const [c,d]=shape[(i+1)%shape.length]
  return [a,b,c-a,d-b,Math.hypot(c-a,d-b)]
 })
 let far=-Infinity
 for(let i=0;i<sides.length;i++){
  const side=sides[i],n=((u-side[0])*side[3]-(v-side[1])*side[2])/side[4]
  if(n>far)far=n
 }
 return far
}
export function hallAt(x,z,slack=0){
 const u=x-vault.x,v=z-vault.z
 return halls.find(a=>edge(a.shape,u,v)<=slack)
}
export function levelOf(s,u,v){
 if(!s.from)return s.h
 const [a,b]=s.from,[c,d]=s.to,l2=(c-a)**2+(d-b)**2
 const t=Math.min(1,Math.max(0,((u-a)*(c-a)+(v-b)*(d-b))/l2))
 return s.h[0]+(s.h[1]-s.h[0])*t
}
// Behind the walls the rock keeps the level of the floor next to it.
// Every step asks for it, so each square metre remembers which spaces can be
// the nearest. An outline never comes closer faster than you walk.
const nearby=new Map()
function candidates(u,v){
 const i=Math.round(u),j=Math.round(v),key=i*4096+j
 let list=nearby.get(key)
 if(!list){
  const far=spaces.map(s=>edge(s.shape,i,j)),reach=Math.min(...far)+1.5
  nearby.set(key,list=spaces.filter((_,k)=>far[k]<=reach))
 }
 return list
}
export function floorOf(x,z){
 const u=x-vault.x,v=z-vault.z
 let best=Infinity,level=0
 for(const s of candidates(u,v)){
  const d=edge(s.shape,u,v)
  if(d<best-1e-6){best=d;level=levelOf(s,u,v)}
 }
 return level
}
// The height of the vaulting overhead, for the camera.
export function ceilingAt(x,z){
 const u=x-vault.x,v=z-vault.z
 let top=0
 for(const s of spaces){
  const d=edge(s.shape,u,v)
  if(d<.4)top=Math.max(top,levelOf(s,u,v)+rise(s,-d))
 }
 return top
}
// The curve of the vaulting, d metres in from the wall.
export function rise(s,d){
 const k=1-Math.min(1,Math.max(0,d/s.reach))
 return s.spring+(s.top-s.spring)*Math.sqrt(1-k*k)
}

// Cut every side of every space where another one opens onto it. What is
// left is wall: [start, end, outward normal, the space it belongs to].
function outline(){
 const out=[]
 for(const s of spaces)for(let i=0;i<s.shape.length;i++){
  const [a,b]=s.shape[i],[c,d]=s.shape[(i+1)%s.shape.length],l=Math.hypot(c-a,d-b)
  const point=t=>[a+(c-a)*t,b+(d-b)*t]
  const normal=[(d-b)/l,-(c-a)/l]
  let start=null
  const n=Math.round(l/.05)
  for(let k=0;k<=n+1;k++){
   const [u,v]=point(Math.min(k,n)/n)
   const open=k>n||spaces.some(o=>o!==s&&edge(o.shape,u,v)<.02)
   if(!open&&start===null)start=k/n
   if(open&&start!==null){
    const end=(k-1)/n
    if((end-start)*l>.3)out.push({from:point(start).map(tidy),to:point(end).map(tidy),normal,space:s.id})
    start=null
   }
  }
 }
 return out
}
const tidy=n=>Math.round(n*20)/20
export const walls=outline()
export const thickness=1.2
// Free-standing stone: pillars, tombs and the furnace. Half of a fight is
// knowing what to stand behind. [kind,u,v,w,d,h,turn]
export const fittings=[
 ...[41,49,58,67,75].flatMap(v=>[-6,6].map(u=>['pillar',u,v,1.7,1.7,12,0])),
 ...[45,53.5,62.5,71].flatMap(v=>[-1,1].map(s=>['tomb',s*8.6,v,1.5,2.7,1.15,0])),
 ['font',-4.3,93.6,1.7,1.7,1.1,0],['font',4.3,93.6,1.7,1.7,1.1,0],
 ...[[-11.5,-1.5],[11.5,-1.5],[-11.5,21.5],[11.5,21.5]].map(([u,v])=>['candelabrum',u,v,1.5,1.5,4.6,0]),
 ['furnace',-45,-13,6,4.4,7.4,0],['mould',-33.6,-8.6,3,2.6,2.1,0],['mould',-59,6.6,2.6,3,2.1,0],
 ...[-54,-36].map(u=>['pier',u,.5,2,2,12,0]),
 ...[[-65,-53],[-61,-31.4],[-41,-33],[-40.4,-57.4]].map(([u,v],i)=>['cracked',u,v,3.1,3.1,2.9,i*.7]),
 ...[-19,-9.5,0,18.6].map(u=>['winch',u,-55,2.4,1,1.7,0]),
 // Seven of them stayed to listen. They kneel between the buttresses, and the
 // last one watches the door instead of the bell.
 ...Array.from({length:7},(_,i)=>{const a=(i+1)*Math.PI/4;return ['weeper',12+19.6*Math.sin(a),-88+19.6*Math.cos(a),1.6,1.6,1.9,i===6?.66:a/(Math.PI/2)+2]}),
 ...Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return ['buttress',12+20.6*Math.sin(a),-88+20.6*Math.cos(a),1.9,1.9,20,a/(Math.PI/2)]})
].map(([kind,u,v,w,d,h,turn])=>({kind,u,v,w,d,h,turn,...below(u,v)}))

// Cracks in the vaulting. The night above falls in at a slant and lies on the
// floor a few steps further on. [hall,u,v,radius]
export const slant=[-.28/.93,.24/.93]
export const openings=[['nave',-1.9,66.4,.95],['nave',-1.6,51.6,1.1],['garth',-53.5,-42.6,2.1],['silence',9,-85.4,1.7]].map(([id,u,v,r])=>{
 const s=halls.find(h=>h.id===id),high=s.top
 return {hall:id,u,v,r,top:s.h+high,floor:s.h,foot:[u-slant[0]*high,v-slant[1]*high]}
})

// Where a party arrives, and where the fallen rise again.
export const arrival={...below(0,98.4),angle:Math.PI}
export const exit={...below(0,102.2),r:1.9}

// Who waits below. A pack answers for all of its members.
const pack=(id,at,rows)=>rows.map(([type,u,v])=>({type,pack:id,...below(at[0]+u,at[1]+v)}))
export const watch=[
 ...pack('names',[0,69],[['mourner',-1.7,0],['mourner',1.7,.4],['wick',-.6,2],['wick',1.2,2.4]]),
 ...pack('hymn',[0,49],[['mourner',-2,1.6],['acolyte',0,-1.4],['tollhound',2.2,1.2]]),
 ...pack('forge',[-36,4],[['verger',0,0],['wick',-1.8,1.7],['wick',1.7,1.8],['wick',0,2.7]]),
 ...pack('cortege',[-54,-7.4],[['bearer',0,0],['tollhound',-2.4,1.2],['tollhound',2.4,1.2]]),
 ...pack('ropes',[-13,-47],[['bearer',0,0],['acolyte',-1.6,-2.3],['acolyte',-1.6,2.4]]),
 ...pack('peal',[6,-48],[['verger',-1.6,-1.8],['verger',-1.6,1.9],['acolyte',1.4,0],['tollhound',.4,-3.4]])
]
// The pallbearer still walks his round with the hounds behind him. The path
// is a loop on the Casting Floor, and the places are steps beside and ahead
// of whoever leads.
export const processions={
 cortege:{beat:[[-54,-7.4],[-60,-1],[-52,7.2],[-47,-6.4]].map(([u,v])=>below(u,v)),places:[[0,0],[-1.6,-2.4],[1.6,-2.4]]}
}
// What a curious hero can read down here: the quests ask for it.
export const inscriptions=[
 {id:'blanktomb',name:'The tomb without a name',...below(7.1,71),
  clue:'Every lid in the hall carries a name. This one was carved, polished and then wiped smooth again. Whoever paid for it never moved in.'},
 {id:'sevenbells',name:'The founders’ mould',...below(-35.7,-8.6),
  clue:'Seven thumbprints in the clay, one for each voice in the bell. Six of them have soot in the grooves. The seventh has lamp oil.'},
 {id:'lastweeper',name:'The seventh mourner',...below(-.55,-75.4),
  clue:'Six of the kneeling figures face the bell. This one faces the door. On the hem it says “S. Crane, who stayed outside.”'}
]
export const residents=[
 {type:'tallow',...below(0,4)},{type:'sexton',...below(-52,-49)},{type:'unrung',...below(12,-92)}
]
