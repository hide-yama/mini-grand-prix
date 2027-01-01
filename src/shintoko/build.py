#!/usr/bin/env python3
"""src/shintoko/*.js と data/town.json を1つにまとめて shintoko.html を作る。"""
import datetime, pathlib
D = pathlib.Path(__file__).parent; ROOT = D.parent.parent
js = 'const STD = ' + (D/'data/town.json').read_text() + ';\nconst STVOX = ' + ((D/'data/voice.json').read_text() if (D/'data/voice.json').exists() else '{}') + ';\n' + '\n'.join((D/f).read_text() for f in ('a_base.js', 'b_town.js', 'c_world.js', 'd_kids.js', 'u_chuo.js', 'v_mise.js', 'y_gakko.js', 'e_build.js', 'g_net.js', 'h_tag.js', 'i_games.js', 'j_muu.js', 'k_ball.js', 'l_hub.js', 'm_jog.js', 'n_bike.js', 'w_ride.js', 'o_bero.js', 'f_game.js'))
now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
out = (D/'shell.html').read_text().replace('@@DATE@@', f'{now.year}/{now.month}/{now.day} {now:%H:%M}').replace('@@CODE@@', js)
(ROOT/'shintoko.html').write_text(out); print('shintoko.html', len(out)//1024, 'KB')
