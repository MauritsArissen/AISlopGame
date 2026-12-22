import test from 'node:test'
import assert from 'node:assert/strict'
import {terraces,overlooks,platforms,stairPoint,height,move,dist,ground,solid,lineOfSight,pathDistance} from '../shared/world.mjs'
import {fixture} from './fixture.mjs'

test('all five stair flights reach the landmark and return by walking',()=>{
 assert.equal(terraces.length,5)
 for(const [i,t] of terraces.entries()){
  const entry=stairPoint(t,-1),p={...entry},top=stairPoint(t,t.run+2)
  const mark=overlooks[i]
  for(const end of [top,mark,top,entry]){
   move(p,end.x-p.x,end.z-p.z)
   assert(dist(p,end)<1e-4,t.id+' route')
  }
  for(const a of platforms.filter(a=>a.t===t))for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=a.x+a.w*i*.5,z=a.z+a.d*j*.5
   assert(Math.abs(ground(x,z)-t.base)<1e-4,t.id+' grade')
   assert(pathDistance(x,z)>3.4,t.id+' road')
  }
  assert(!solid(mark.x,mark.z),t.id)
  assert(lineOfSight(mark,top),t.id)
  for(let n=0;n<=100;n++){
   const {x,z}=stairPoint(t,t.run*n/100)
   assert(Math.abs(height(x,z)-t.base-t.rise*n/100)<.00001,t.id+' pitch')
  }
 }
})

test('jumping against a gallery cannot pull a player onto it or see through it',()=>{
 for(const t of terraces){
  const middle=stairPoint(t,t.run*.68),side=t.span/2+1.15
  const p=stairPoint(t,t.run*.68,side),opposite=stairPoint(t,t.run*.68,-side)
  assert(!lineOfSight(p,opposite),t.id+' sight')
  move(p,middle.x-p.x,middle.z-p.z,t.base+1.46)
  assert(dist(middle,p)>t.span/2,t.id+' jump')
 }
})

test('reaching an overlook requires its own elevation',()=>{
 const {add,place,send}=fixture(),p=add()
 p.active.peals=[0,0]
 const bell=overlooks[0]
 place(p,{x:bell.x,z:-411.3})
 send(p,'visit',{id:bell.id})
 assert.deepEqual(p.active.peals,[0,0])
 place(p,bell)
 send(p,'visit',{id:bell.id})
 assert.deepEqual(p.active.peals,[1,0])
})
