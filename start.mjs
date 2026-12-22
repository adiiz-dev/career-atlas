if(Number(process.versions.node.split('.')[0])<24){console.error('Career Atlas needs Node.js 24 or later.');process.exit(1)}
process.umask(0o077)
const {serve}=await import('./dist/server.mjs')
serve()
