# 源さん（MOTOR WORKS の職人）の作り方
1. 人体データ：`pip download anny==0.6.2 --no-deps` の wheel を展開し、中の MakeHuman データ（CC0）の場所を環境変数 `MHDATA` に入れる
2. `python3 cloth1.py 1`（つなぎの布の計算 → cloth1.npz、約1分）
3. `python3 head.py`（顔のしわ・しみ・血色 → skin_c.png / skin_n.png / low.npz、約1分）
4. `python3 assemble.py`（組み立て → keeper_game.json、出力先は環境変数 `OUT`）
5. ゲームへは `python3 src/shop/inject.py`（何度実行してもよい。動きは src/shop/genzo.js）

- 必要なもの：bpy 5.1.2 / numpy / scipy / pillow
- 体つき・表情の数字は cfg.py（mouthSmile を上げると笑顔が強くなる）
- cloth1.npz などの中間物があれば 4 だけで作り直せる
