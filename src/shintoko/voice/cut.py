#!/usr/bin/env python3
"""voice/*.flac をセリフごとに切って data/voice.json（名前→mp3 の base64）を作る。ffmpeg が必要。python3 -B voice/cut.py"""
import base64, json, pathlib, re, subprocess
D = pathlib.Path(__file__).parent
CUT = {  # 名前: (ファイル, はじめ, おわり)
    'aisatsu': ('kyoudai_1', 0, 2.10), 'hide_hi': ('kyoudai_1', 2.68, 4.72), 'kuruzo': ('kyoudai_1', 5.30, 7.42), 'puha': ('kyoudai_1', 7.88, 10.60),
    'taka_hi': ('kyoudai_1', 11.11, 12.50), 'uwa': ('kyoudai_1', 13.05, 13.75), 'uso': ('kyoudai_1', 14.23, 15.95), 'muu': ('muu_1', 12.50, 15.30), 'muu2': ('muu_1', 22.21, 24.02)}
out = {}
for n, (f, a, b) in CUT.items():
    base = ['ffmpeg', '-v', 'info', '-y', '-ss', str(a), '-t', f'{b - a:.2f}', '-i', str(D / f'{f}.flac')]
    m = subprocess.run(base + ['-af', 'silenceremove=stop_periods=-1:stop_duration=0.05:stop_threshold=-40dB,volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr
    mean, peak = (float(re.search(k + r'_volume: (-?[\d.]+)', m)[1]) for k in ('mean', 'max')); g = min(-17 - mean, 8 - peak, 14)   # 声の大きさをそろえる（とび出た所は limiter でおさえる）
    r = subprocess.run(base[:2] + ['error'] + base[3:] + ['-af', f'volume={g:.1f}dB,alimiter=limit=0.89:level=0,afade=t=in:d=0.02,afade=t=out:st={b - a - .06:.2f}:d=0.06', '-ac', '1', '-ar', '24000', '-b:a', '48k', '-map_metadata', '-1', '-f', 'mp3', '-'], capture_output=True, check=True).stdout
    out[n] = base64.b64encode(r).decode(); print(f'{n:8} {b - a:.2f}秒 {mean:.1f}dB → {g:+.1f}dB {len(r) // 1024}KB')
(D.parent / 'data/voice.json').write_text(json.dumps(out))
