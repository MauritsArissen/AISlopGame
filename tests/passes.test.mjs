import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './fixture.mjs'
import {crownRadius} from '../shared/world/flora.mjs'
import {trails} from '../tools/art/world/trails.mjs'
import {oak,spruce} from '../tools/art/world/landscape.mjs'
import {bridges,move,walkable,height,limit,roads,solid,trees,pathDistance,start,npcs,landmarks,nodes,spawns,waystones,ground,buildings,dist,maxGrade,steep,scenery,settlements,camps} from '../shared/world.mjs'

test('every crossing has rails, a real drop and no ramp from the river',()=>{
 for(const b of bridges)for(const side of [-1,1]){
  const off=n=>b.alongZ?{x:b.x+n*side,z:b.z}:{x:b.x,z:b.z+n*side}
  const p=off(0),d=off(3.21)
  move(p,d.x-p.x,d.z-p.z)
  assert(dist(p,b)>1.79&&dist(p,b)<2.21)
  move(p,d.x-p.x,d.z-p.z,height(p.x,p.z)+1.4)
  assert(dist(p,d)<.01)
  move(p,b.x-p.x,b.z-p.z,height(p.x,p.z)+1.46)
  assert(dist(p,b)>2.59)
 }
 const {add,place,tick,send}=fixture(),p=add(),b=bridges[0]
 place(p,{x:b.x,z:b.z+1})
 const go=(seq,z,jump=false)=>send(p,'move',{x:0,z,jump,seq,angle:0})
 go(1,1,true);tick(.35)
 assert(p.z>b.z+2.6&&p.lift>3.9)
 go(2,1);tick(.1);go(3,0);tick(.32)
 assert(p.jump>0&&p.lift>2)
 tick(.6)
 assert.equal(p.lift,0)
 go(4,-1);tick(.36);assert(p.z>b.z+2.59)
})

test('steep climbing stops, including on the fast path, and roads work in both directions',()=>{
 let faces=0
 for(let x=-154;x<=-92;x++)for(let z=-49;z<76;z++){
  if(solid(x,z)||solid(x+.24,z)||walkable(x,z,x+.24,z))continue
  const p={x,z};move(p,.24,0);assert.equal(x,p.x);faces++
 }
 assert(faces>100,'Expected actual steep ridges')
 for(const road of roads)for(let i=1;i<road.length;i++)for(const reverse of [0,1]){
  const [a,b]=road[i-1+reverse],[x,z]=road[i-reverse]
  const n=Math.ceil(Math.hypot(x-a,z-b)/.15)
  const p={x:a,z:b}
  for(let j=0;j<n;j++)move(p,(x-a)/n,(z-b)/n)
  assert(Math.hypot(p.x-x,p.z-z)<.02,'Blocked path '+[a,b,x,z,p.x,p.z])
 }
 for(const a of trees){
  assert(pathDistance(a.x,a.z)>2.7+crownRadius(a.s,a.pine,a.variant))
  assert(!steep(a.x,a.z))
  assert(ground(a.x,a.z)<22.11)
 }
 for(const [kind,x,z,q,w,d] of buildings)if(kind!=='ruin'){
  const corners=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([i,j])=>Math.abs(ground(x,z)-ground(x+(q%2?d:w)*i*.38,z+(q%2?w:d)*j*.38)))
  assert(Math.max(...corners)<1.2,'Uneven foundation '+[x,z,...corners])
 }
})

test('climbing limits leave a return route to all scripted encounters and gathering sites',()=>{
 const width=limit*2+1,done=new Uint8Array(width*width)
 const offset=(x,z)=>x+limit+(z+limit)*width
 const pending=[start]
 done[offset(start.x,start.z)]=1
 for(let i=0;i<pending.length;i++){
  const p=pending[i]
  for(const [x,z] of [[p.x-1,p.z],[p.x+1,p.z],[p.x,p.z-1],[p.x,p.z+1]]){
   const k=offset(x,z)
   if(Math.max(Math.abs(x),Math.abs(z))>limit||done[k]||solid(x,z)||Math.abs(height(p.x,p.z)-height(x,z))>maxGrade||steep((p.x+x)*.5,(p.z+z)*.5))continue
   done[k]=1;pending.push({x,z})
  }
 }
 const bad=[...npcs,...landmarks,...nodes,...spawns,...waystones].filter(o=>{
  const x=Math.round(o.x),z=Math.round(o.z)
  return ![0,1,-1].some(dx=>[0,1,-1].some(dz=>done[offset(x+dx,z+dz)]===1))
 })
 assert.equal(bad.length,0,JSON.stringify(bad.slice(0,8)))
})


test('encampments belong to their habitat and stand clear of trails and other activities',()=>{
 const represented=new Set(scenery.map(prop=>prop.site))
 for(const site of [...settlements.filter(s=>s.id!=='haven'), ...npcs.filter(n=>['dell','tess','gull'].includes(n.id))]) {
  assert(represented.has(site.id),site.id)
 }
 for(const {type} of camps)assert(represented.has(type),type)
 for(const kind of ['rub','earth','bower','hatch','molt','holt'])assert(scenery.some(s=>s.kind===kind),kind)
 for(const prop of scenery){
  const {kind,x,z,w}=prop,r=w*.59
  assert(!steep(x,z)&&ground(x,z)>.05,kind)
  assert(pathDistance(x,z)>r+2.98,kind)
  for(const other of [...npcs,...landmarks,...waystones,...nodes,...spawns])assert(dist(other,prop)>r+2.64,kind)
  for(const tree of trees)assert(dist(tree,prop)>r+tree.s*(tree.pine?1.69:2.54),kind)
  const corners=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([i,j])=>Math.abs(ground(x,z)-ground(x+i*w*.44,z+j*w*.44)))
  assert(Math.max(...corners)<.431,kind)
 }
})


test('landings on steep triangles cannot be chained into extra jumps',()=>{
 const {tick,add,place,send}=fixture(),p=add()
 let cliff
 for(let x=-131;x<-90&&!cliff;x+=.5)for(let z=-49;z<76;z+=.5){
  if(steep(x,z)&&!solid(x,z)&&height(x,z)>6){cliff={x,z};break}
 }
 assert(cliff)
 place(p,cliff)
 send(p,'move',{seq:1,x:0,z:0,jump:true,angle:0})
 tick(.2)
 assert.equal(p.jump,0)
 assert.equal(p.lift,0)
})


test('road clearance encloses the actual painted tree meshes, including both detail levels and wind',()=>{
 for(const pine of [false,true])for(const far of [false,true])for(let i=0;i<(pine?4:5);i++){
  const {v}=(pine?spruce:oak)(i,far)
  const radius=crownRadius(1,pine,i)
  for(let j=0;j<v.length;j+=14){
   const wind=1.4*Math.hypot(.083,.037)*Math.abs(v[j+13])
   assert(Math.hypot(v[j],v[j+2])+wind<radius)
  }
 }
 for(const {x,z,s} of trees){
  for(let i=0;i<8;i++) {
   const a=i*Math.PI/4
   assert(Math.abs(ground(x+s*.88*Math.sin(a),z+s*.88*Math.cos(a))-ground(x,z))<=s*.551)
  }
 }
})

test('the travel chart contains no one-way shortcuts and accepts real walking inputs',()=>{
 const grid=trails(),width=limit*2+1
 const steps=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]]
 let links=0
 const full=process.env.EVERCHIME_WALK_ALL==='1'
 for(let i=0;i<grid.length/2;i++){
  const mask=grid[i*2]
  if(!mask)continue
  const x=i%width-limit,z=Math.floor(i/width)-limit
  for(let j=0;j<steps.length;j++){
   if(!(mask&(1<<j)))continue
   const [dx,dz]=steps[j],next=i+dx+dz*width
   assert(grid[next*2]&(1<<(j^2)))
   links++
   if(!full&&links%53)continue
   const p={x,z};move(p,dx,dz)
   assert(Math.hypot(p.x-x-dx,p.z-z-dz)<.001,'Blocked trail near '+x+', '+z)
  }
 }
 assert(links>2000000)
})
