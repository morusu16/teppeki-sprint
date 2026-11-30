// Loaded only by the hosted app. Copied single-file HTML stays standalone.
(() => {
  'use strict';
  if (!['https:', 'http:'].includes(location.protocol) || window.top !== window.self) return;
  const get = id => document.getElementById(id);
  const host = document.querySelector('#home aside'), settings = document.querySelector('#settings .grid > .stack:last-child');
  if (!host || !settings) return;
  const mode = matchMedia('(display-mode: standalone)');
  const launched = () => mode.matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /android/i.test(navigator.userAgent);
  let offer = null, installed = launched(), ready = false;
  window.addEventListener('beforeinstallprompt', e => {e.preventDefault(); offer = e; refresh()});
  window.addEventListener('appinstalled', () => {installed = true; offer = null; refresh()});
  mode.addEventListener?.('change', () => {installed = launched(); refresh()});
  const card = document.createElement('section'); card.className = 'panel'; card.innerHTML = '<span class="ey">POCKET EDITION</span><h2>ホーム画面で使う</h2><p class="note">登録済みの単語を、通信のない場所でも周回。</p><button type="button" class="block" id="installHelpHome">アプリを追加</button>';
  host.append(card);
  const panel = document.createElement('section');panel.className = 'panel';panel.innerHTML = '<span class="ey">APP</span><h2>アプリとオフライン</h2><p class="note" id="offlineStatus" role="status">オフライン起動を準備中…</p><button type="button" id="installHelpSettings" class="block">インストール方法</button>'; settings.prepend(panel);
  const dialog = document.createElement('dialog'); dialog.setAttribute('aria-labelledby','installTitle');
  dialog.innerHTML = '<span class="ey">TEPPEKI SPRINT</span><h2 id="installTitle" class="topgap">アプリを追加</h2><p class="topgap" id="installGuide"></p><div id="phoneQr" class="topgap" hidden><img src="./icons/open-on-phone.png" width="130" height="130" alt="スマホで鉄壁 Sprint の公開URLを開くQRコード"><p class="note">スマホで読み取ると同じアプリが開きます。</p></div><p class="note topgap">写真のAI解析には通信が必要です。別の端末へ学習履歴を移すには、設定のJSONバックアップを使ってください。</p><div class="actions topgap"><button class="primary" id="installNow" type="button">インストール</button><button id="closeInstall" type="button">閉じる</button></div>';
  document.body.append(dialog);
  const guide = () => installed || launched() ? 'この端末ではアプリとして追加済みです。' : offer ? '「インストール」を選ぶと、この端末に鉄壁 Sprint を追加できます。' : ios ? 'Safariでこのページを開き、「共有」→「ホーム画面に追加」→「追加」。表示される場合は「ウェブアプリとして開く」をオンにしてください。' : android ? 'Chromeでこのページを開き、メニュー（︙）から「アプリをインストール」または「ホーム画面に追加」を選んでください。' : 'ChromeまたはEdgeで開き、アドレスバーのインストールアイコン、またはブラウザメニューからこのページをアプリとしてインストールしてください。';
  function refresh() {
    if (!get('installGuide')) return;
    get('installHelpHome').textContent = installed || launched() ? 'アプリの利用状況' : 'アプリを追加';
    get('installGuide').textContent = guide();
    get('installNow').hidden = installed || launched() || !offer;
    get('phoneQr').hidden = ios || android || location.origin !== 'https://morusu16.github.io';
    if (ready) get('offlineStatus').textContent = navigator.onLine ? 'オフライン起動の準備ができました。' : 'オフラインです。登録済みの単語を周回できます。';
  }
  for (const id of ['installHelpHome','installHelpSettings']) get(id).onclick = () => {refresh();dialog.showModal()};
  get('closeInstall').onclick = () => dialog.close();
  get('installNow').onclick = async () => {
    const prompt = offer;if (!prompt) return;offer=null;
    try {await prompt.prompt();const c=await prompt.userChoice;if(c.outcome==='accepted')dialog.close()} catch {} finally {refresh()}
  };
  window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
  refresh();
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(async registration => {
        if (!registration.active && registration.installing) {
          const w=registration.installing;w.addEventListener('statechange',()=>{if(w.state==='redundant'&&!ready)get('offlineStatus').textContent='オフライン準備に失敗しました。通信できる状態で開き直してください。'});
        }
        await navigator.serviceWorker.ready;ready=true;refresh();
      }).catch(() => {get('offlineStatus').textContent='この環境ではオフライン起動を準備できません。通常のブラウザで開いてください。'});
  } else get('offlineStatus').textContent='オフライン起動はHTTPS対応ブラウザで利用できます。';
})();
