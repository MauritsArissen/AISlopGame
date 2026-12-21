import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {basename,join,dirname,resolve} from 'node:path'
import {copyFileSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

// Called from publish.mjs after applying the same source-file checks.
// Save a clean snapshot apart from the playable package and any private data.
export function archive(paths,version){
 const folder='Everchime-source-'+version
 const out=resolve('releases',folder+'.zip')
 assert(!existsSync(out),'This version already has a source archive.')
 mkdirSync('tmp',{recursive:true})
 mkdirSync('releases',{recursive:true})
 const sandbox=mkdtempSync(resolve('tmp/source-'))
 const project=join(sandbox,folder)
 const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
 for(const entry of paths){
  const dst=resolve(project,entry)
  assert(dst.startsWith(project+'\\')||dst.startsWith(project+'/'))
  mkdirSync(dirname(dst),{recursive:true})
  copyFileSync(entry,dst)
 }
 const args=['-a','-cf',out,folder]
 const tool=process.platform==='win32'?'tar.exe':'bsdtar'
 execFileSync(tool,args,{cwd:sandbox,windowsHide:true})
 const extract=join(sandbox,'extract')
 mkdirSync(extract)
 execFileSync(tool,['-xf',out],{cwd:extract,windowsHide:true})
 for(const entry of paths)assert.equal(digest(join(extract,folder,entry)),digest(entry),entry)
 writeFileSync(out+'.sha256',digest(out)+'  '+basename(out)+'\n')
 console.log('Verified',paths.length,'files in',out)
 console.log('Extracted to',join(extract,folder))
}

