// アクセス計測（Google Tag Manager）。公開版のアドレスだけで動き、Artifact版・Mac版・下見では何もしない。
// ID が空のあいだは何も読みこまない。
(() => {
  const ID = ''; // GTM-XXXXXXX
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
})();
