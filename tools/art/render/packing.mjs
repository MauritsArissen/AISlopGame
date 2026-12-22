// Lossless byte shuffle for the interleaved Float32 attributes. A lane of
// nearby exponents, UV values or joint IDs deflates better than a long
// stream of complete vertices. Keep the four bytes of packed bone weights
// exact. Indices are local deltas modulo the native index width.
const stride=56
function planes(source,s){
 const n=source.length/s,d=Buffer.allocUnsafe(source.length)
 for(let i=0;i<n;++i)for(let k=0;k<s;k++)d[k*n+i]=source[i*s+k]
 return d
}
export function geometry(v,indices){
 const count=v.byteLength/stride
 if(!Number.isInteger(count)||!count||!indices.length||indices.length%3)throw Error('Incomplete geometry')
 const Index=count<=65536?Uint16Array:Uint32Array
 const delta=new Index(indices.length)
 for(let i=0;i<indices.length;i++){
  const index=indices[i]
  if(!Number.isInteger(index)||index<0||index>=count)throw Error('Invalid triangle index')
  delta[i]=index-(indices[i-1]||0)
 }
 const header=Buffer.alloc(4)
 header.writeUInt32LE(v.byteLength)
 return Buffer.concat([header,planes(v,stride),planes(Buffer.from(delta.buffer),Index.BYTES_PER_ELEMENT)])
}
