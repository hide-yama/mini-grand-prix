import {build} from 'esbuild';import fs from 'fs';
const min=process.argv.includes('--min');
await build({entryPoints:['src/dev.js',...(fs.existsSync('src/main.js')?['src/main.js']:[])],bundle:true,format:'esm',outdir:'public',minify:min,target:'es2022',logLevel:'warning'});
