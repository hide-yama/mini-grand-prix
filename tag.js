// アクセス計測（Google Tag Manager）。公開版のアドレスだけで動き、Artifact版・Mac版・下見では何もしない。
(() => {
  const ID = 'GTM-TNFHCXMZ';
  if (!ID || location.hostname !== 'mini-grand-prix.vercel.app' || top !== self) return;
  const d = window.dataLayer = window.dataLayer || [];
  // コースを選ぶたびにページを読み直す作りなので、同じタブでは1ページにつき1回だけ page_open を送る
  const k = 'mgp_open:' + location.pathname.replace(/index\.html$/, '');
  let first = true;
  try { first = !sessionStorage.getItem(k); sessionStorage.setItem(k, '1'); } catch (e) {}
  d.push({'gtm.start': Date.now(), event: 'gtm.js'});
  if (first) d.push({event: 'page_open'});
  const s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + ID;
  document.head.appendChild(s);
  // 計測のお知らせ：開いたときだけ、画面の下に8秒出す（タップのじゃまはしない）
  if (!first) return;
  const note = () => {
    const n = document.createElement('div');
    n.textContent = 'アクセス計測に Google アナリティクスを使っています';
    n.style.cssText = 'position:fixed;left:50%;bottom:calc(4px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99999;pointer-events:none;white-space:nowrap;padding:3px 10px;border-radius:9px;background:rgba(0,0,0,.55);color:#fff;font:11px/1.5 system-ui,sans-serif;transition:opacity .6s';
    document.body.appendChild(n);
    setTimeout(() => { n.style.opacity = 0; setTimeout(() => n.remove(), 700); }, 8000);
  };
  document.body ? note() : addEventListener('DOMContentLoaded', note);
})();
