// 駐車ゲームの3D：node build_park.mjs → ../touring/park.js（parking.html が読む）
import {build} from 'esbuild';
await build({entryPoints:{park:'src/park/index.js'},bundle:true,format:'iife',outdir:'../touring',minify:!process.argv.includes('--dev'),target:'es2022',logLevel:'warning'});
