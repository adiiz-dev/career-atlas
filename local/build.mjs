import {build} from 'esbuild'
import {mkdirSync,cpSync,copyFileSync,rmSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const opts={bundle:true,format:'esm',logLevel:'info',legalComments:'eof',metafile:true}
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist/web',{recursive:true})
cpSync('public','dist/web',{recursive:true})
copyFileSync(require.resolve('pdfjs-dist/build/pdf.worker.min.mjs'),'dist/web/pdf.worker.min.mjs')
copyFileSync('local/index.html','dist/web/index.html')
const browser=await build({...opts,entryPoints:['local/client.jsx'],platform:'browser',external:['/dm.woff2','/flight.svg'],outdir:'dist/web',entryNames:'app',splitting:true,chunkNames:'chunk-[hash]',jsx:'automatic',minify:true,target:['es2022'],define:{'process.env.NODE_ENV':'"production"'}})
await build({...opts,entryPoints:['science/evaluate_ranker.mjs'],platform:'node',target:'node24',outfile:'dist/evaluate_ranker.mjs'})
await build({...opts,entryPoints:['science/bench.mjs'],platform:'node',target:'node24',outfile:'dist/bench.mjs'})
const server=await build({...opts,entryPoints:['local/server.mjs'],platform:'node',target:'node24',outfile:'dist/server.mjs',banner:{js:"import {createRequire as localRequire} from 'node:module';const require=localRequire(import.meta.url);"},plugins:[{name:'local-adapter',setup(b){b.onResolve({filter:/^(?:\.\.\/\.\.\/chatgpt-auth|@\/db)$/},()=>({path:resolve('local/db.mjs')}))}}]})
const packages=new Set(Object.keys({...server.metafile.inputs,...browser.metafile.inputs}).filter(f=>f.includes('node_modules/')).map(f=>f.split('node_modules/').at(-1).split('/')[0]))
const names=[...packages].sort()
let notices='Drizzle ORM is distributed under the Apache License 2.0. The full Apache license text appears with pdfjs-dist below.\n'
for(const name of names){
 for(const file of ['LICENSE','LICENSE.txt','LICENSE.md','LICENSE-MIT','LICENSE.MD']){
 const f=resolve('node_modules',name,file)
 if(existsSync(f)){notices+='\n\n'+name+'\n'+readFileSync(f,'utf8');break}
 }
}
writeFileSync('THIRD-PARTY-NOTICES.txt',notices)
console.log('Bundled modules:',names.join(', '))
