// The old ferry landing. Coordinates on the builder's plan start at
// the open fishing edge. +X points up the bank and -Z towards the boat.
// Binary fractions keep both ends of a gangway identical in f32 and f64.
export const quay={x:-35,z:-5,level:.125}
export const pontoon=[
 [0,-5.625,2.625,1.75],[-5,-5.125,0,-2.5]
]
export const ramp=[2.625,-1.375,3.75,1.375]
export const gangway=[-3.875,-5.6875,-2.375,-5.125]
export const hull={x:-2.875,z:-6.8125,half:2.875,beam:1.125}
export const planking=[
 [-1.375,-1.125,1.375,1.125],
 [-2.25,-.75,-1.375,.75],[1.375,-.75,2.25,.75]
].map(([a,b,c,d])=>[a+hull.x,b+hull.z,c+hull.x,d+hull.z])

function deck([x0,z0,x1,z1],stairs=false){
 const run=x1-x0,t={id:'ferry',base:0,rise:quay.level,run,ax:quay.x+x1,az:quay.z,dx:-1,dz:0}
 return {t,x:quay.x+(x0+x1)/2,z:quay.z+(z0+z1)/2,w:run,d:z1-z0,stairs}
}
export const landing=[...pontoon,...planking,gangway].map(r=>deck(r))
landing.push(deck(ramp,true))

export const posts=[
 [.18,1.55,'lantern'],[2.421,1.55],[.191,-2.287],[2.421,-5.369,'lantern'],
 [-4.797,-2.694,'lantern'],[-4.797,-4.923],[-1.88,-4.923],[.264,-4.923]
]
export const mast={x:-1.946,z:hull.z}
export const cleats=[
 [-4.94,hull.z,'stern'],[-.79,hull.z,'stem']
]
export const fixtures=[
 ...posts.map(([x,z,lamp])=>[x,z,.334,.334,lamp?2.54:.913]),
 [mast.x,mast.z,.273,.273,7.14],
 ...cleats.map(([x,z])=>[x,z,.332,1.13,.69]),
 [1.435,-5.069,1.347,.811,1.09], // creel and bait
 [-1.094,-2.817,1.734,.373,1.782], // net and floats
 [1.31,1.563,2.024,.15,.77]
]
// The punt is tied in place. Leave a break in the starboard gunwale for
// the board. The angle of each run also sets its collision footprint.
export const sheer=[]
for(const side of [-1,1]){
 const points=[[-2.2,.37],[-1.37,1.014],[-1.002,1.032],[.495,1.078],[1.37,1.014],[2.2,.37]]
 for(let i=1;i<points.length;i++){
  if(side===1&&i===3)continue
  const [u,v]=points[i-1],[x,z]=points[i]
  const a=[hull.x+u,hull.z+side*v],b=[hull.x+x,hull.z+side*z]
  sheer.push({a,b})
  fixtures.push([(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(x-u,z-v),.121,.248,
   Math.atan2(side*(v-z),x-u)*2/Math.PI])
 }
}

export function aboard(x,z){
 const u=x-quay.x,v=z-quay.z
 return planking.some(([a,b,c,d])=>u>=a&&u<=c&&v>=b&&v<=d)
}
