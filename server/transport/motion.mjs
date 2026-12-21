// Mirrors crates/wire/src/motion.rs. Game commands and authoritative
// simulation stay transport-independent. Binary datagrams are 23–47 bytes
// inbound and exactly 40 bytes outbound, independent of character names.
export function readMotion(buffer){
 const count=buffer[0]
 if(!count||count>5||buffer.length!==17+6*count)return
 const seq=buffer.readUInt32BE(1),warp=buffer.readUInt32BE(5)
 const x=buffer.readInt16BE(9)/32767,z=buffer.readInt16BE(11)/32767,angle=buffer.readFloatBE(13)
 if(seq<count||!Number.isFinite(angle))return
 const steps=[]
 for(let i=0;i<count;i++){
  const at=17+i*6,bits=buffer.readUInt16BE(at)
  steps.push([seq-count+i+1,(bits&32767)/100000,buffer.readInt16BE(at+2)/32767,
   buffer.readInt16BE(at+4)/32767,!!(bits&32768)])
 }
 return {t:'move',seq,warp,x,z,angle,steps}
}

export function writeMotion(m){
 const b=Buffer.allocUnsafe(40)
 b.writeUInt32BE(Math.round(m.time*20)>>>0,0)
 b.writeUInt32BE(m.seq>>>0,4)
 b.writeUInt32BE(m.warp>>>0,8)
 b.writeFloatBE(m.x,12);b.writeFloatBE(m.z,16);b.writeFloatBE(m.angle,20)
 b.writeFloatBE(m.lift,24);b.writeFloatBE(m.vy,28);b.writeFloatBE(m.jump,32)
 b.writeInt16BE(Math.round(m.dx*32767),36)
 b.writeInt16BE(Math.round(m.dz*32767),38)
 return b
}
