#!/usr/bin/env python3
"""MOTOR WORKS の源さんに合図（▶▶◀◀▶◀▶◀）→ 隠しステージ「放課後」（shintoko.html）へ行く演出を index.html に足す。何度実行してもよい。"""
import pathlib
p = pathlib.Path(__file__).resolve().parents[2] / 'index.html'; s = p.read_text(encoding='utf8')
def once(a, c, mark):
    global s
    if mark in s: return
    assert s.count(a) == 1, (s.count(a), a[:70]); s = s.replace(a, c)
once("const SECRET_SEQ = 'LLRRLRLR';", "const SECRET_SHIN = 'RRLLRLRL';   // 放課後（src/shintoko/）\nconst SECRET_SEQ = 'LLRRLRLR';", 'const SECRET_SHIN')
once("  if (secretKeys !== SECRET_SEQ) return; secretKeys = '';", "  const shin = secretKeys === SECRET_SHIN; if (secretKeys !== SECRET_SEQ && !shin) return; secretKeys = '';", 'const shin = secretKeys')
once("  if (MODELS.includes(SECRET_BIKE)) { SHOP.say('ラレー", "  if (shin) { askTalk = {i: 0, shin: 1}; $('askBox').classList.add('talking'); $('stAsk').classList.add('askTalking'); $('askQ').textContent = '源さん「……」'; askTalkStep(); return; }\n  if (MODELS.includes(SECRET_BIKE)) { SHOP.say('ラレー", 'askTalk = {i: 0, shin: 1}')
once("function askTalkStep() {\n", """const SHIN_TALK = ['……その合図、だれに教わった？', 'そうか、新所沢の子か。あの町なら、よく覚えてるよ', '団地に、パルコに、5時のチャイム……', '車じゃ行けない所でな。ランドセルを背負ってなきゃ、入れないんだ', 'さあ、目をつぶって。兄弟なかよくな。暗くなる前に帰ってこいよ'];
function askTalkStep() {
  if (askTalk.shin) {   // 隠しステージ「放課後」へ
    const k = askTalk.i++; if (k < SHIN_TALK.length) { SHOP.say(SHIN_TALK[k], 0); $('askGo').textContent = k === SHIN_TALK.length - 1 ? '🎒 目をつぶる' : '▶ つづき'; return; }
    if (askTalk.go) return; askTalk.go = 1; addEventListener('pageshow', e => { if (e.persisted) location.reload(); }); const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#f7ecd2;opacity:0;transition:opacity 1.6s ease-in'; document.body.appendChild(d); try { [784, 659, 523, 392].forEach((f, i) => setTimeout(() => audio.beep(f, .7, 'sine', .06), i * 380)); } catch (e) {} requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 1; })); setTimeout(() => { location.href = 'shintoko.html?from=genzo'; }, 1900); return;
  }
""", 'const SHIN_TALK')
p.write_text(s, encoding='utf8'); print('ok')
