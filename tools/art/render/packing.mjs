// Vertices go to disk as whole steps on a fine grid, each as the difference
// from the vertex before it. Neighbours lie close together, so most of those
// bytes are zero. The byte lanes then deflate better than complete vertices.
// The last three lanes hold ids and bone weights and keep their exact bits.
// Indices are local deltas modulo the native index width.
const stride=14
// Nobody can see a sixteenth of a millimetre. Shared corners round alike, so
// seams stay shut. render/mesh/decode.rs divides by the same powers of two.
const grain=[16384,16384,16384,512,512,512,4096,4096,1024,1024,1024]
function planes(source,s){
 const n=source.length/s,d=Buffer.allocUnsafe(source.length)
 for(let i=0;i<n;++i)for(let k=0;k<s;k++)d[k*n+i]=source[i*s+k]
 return d
}
function steps(vertices){
 const v=Float32Array.from(vertices),bits=new Int32Array(v.buffer),out=new Int32Array(v.length)
 for(let k=0;k<stride;k++){
  const g=grain[k]
  let last=0
  for(let i=k;i<v.length;i+=stride){
   const at=g?Math.fround(Math.round(v[i]*g)/g)*g:bits[i]
   if(at!==(at|0))throw Error('Vertex outside the packed range')
   const d=at-last|0
   last=at
   // Small steps back and forth both keep their high bytes at zero.
   out[i]=d<<1^d>>31
  }
 }
 return Buffer.from(out.buffer)
}
export function geometry(v,indices){
 const count=v.length/stride
 if(!Number.isInteger(count)||!count||!indices.length||indices.length%3)throw Error('Incomplete geometry')
 const Index=count<=65536?Uint16Array:Uint32Array
 const delta=new Index(indices.length)
 for(let i=0;i<indices.length;i++){
  const index=indices[i]
  if(!Number.isInteger(index)||index<0||index>=count)throw Error('Invalid triangle index')
  delta[i]=index-(indices[i-1]||0)
 }
 const header=Buffer.alloc(4)
 header.writeUInt32LE(count*stride*4)
 return Buffer.concat([header,planes(steps(v),stride*4),planes(Buffer.from(delta.buffer),Index.BYTES_PER_ELEMENT)])
}
