import {build} from 'esbuild';import fs from 'fs';
const D='src/hk/',H=['0_head','a_base','0_view','p_green','b_town','c_world','d_kids','u_chuo','v_mise','y_gakko','e_build','g_net','h_tag','i_games','j_muu','k_ball','l_hub','m_jog','n_bike','w_ride','x_picc','o_bero','r_days','s_nikki','q_pad','t_bgm','f_game'];
fs.writeFileSync(D+'_all.js',fs.readFileSync(D+'0_head.js','utf8')+'\nconst STD='+fs.readFileSync(D+'data/town.json','utf8')+';\nconst STVOX='+fs.readFileSync(D+'data/voice.json','utf8')+';\n'+H.slice(1).map(f=>fs.readFileSync(D+f+'.js','utf8')).join('\n'));
const min=process.argv.includes('--min');
await build({entryPoints:{dev:'src/dev.js',houkago:'src/hk/_all.js',main:'src/main.js'},bundle:true,format:'esm',outdir:'public',minify:min,target:'es2022',logLevel:'warning'});

{const n=new Date(Date.now()+9*36e5).toISOString().slice(0,16).replace('T',' ');fs.writeFileSync('public/houkago.html',fs.readFileSync(D+'shell.html','utf8').replace('@@DATE@@',n));}
