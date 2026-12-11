// メニューの開閉、折りたたみ、サイト内検索。本文は JS がなくても読める
(function () {
  const root = document.body.dataset.root;
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('nav');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(nav.classList.toggle('show')));
  });

  // 履歴などから来たとき、その公演の折りたたみを開く
  function openTarget() {
    const el = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === 'DETAILS') {
      el.open = true;
      el.scrollIntoView();
    }
  }
  addEventListener('hashchange', openTarget);
  openTarget();

  const input = document.querySelector('.search input');
  const list = document.querySelector('.results');
  const norm = (s) => s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/\s+/g, '');
  let index = null;
  let loading = null;
  function load() {
    loading = loading || new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = root + 'static/search.js';
      s.onload = () => {
        index = window.SEARCH.map(([title, path, kind, words]) => ({ title, path, kind, words, title_key: norm(title), key: norm(title + words) }));
        done();
      };
      s.onerror = fail;
      document.head.append(s);
    });
    return loading;
  }
  async function search() {
    const q = norm(input.value);
    if (!q) { list.hidden = true; return; }
    await load();
    if (q !== norm(input.value)) return;
    const hits = index.filter((x) => x.key.includes(q));
    // 題が一致するものを先に出す
    const rank = (x) => (x.title_key === q ? 0 : x.title_key.startsWith(q) ? 1 : x.title_key.includes(q) ? 2 : 3);
    hits.sort((a, b) => rank(a) - rank(b));
    list.replaceChildren(...hits.slice(0, 20).map((x) => {
      const a = document.createElement('a');
      a.href = root + x.path;
      a.textContent = x.title;
      const small = document.createElement('small');
      small.textContent = x.kind + (x.kind === 'イベント' ? ' ' + x.words.slice(0, 14) : '');
      a.append(small);
      const li = document.createElement('li');
      li.append(a);
      return li;
    }));
    const p = document.createElement('p');
    p.textContent = hits.length ? (hits.length > 20 ? `${hits.length}件のうち20件` : '') : '見つかりませんでした';
    if (p.textContent) { const li = document.createElement('li'); li.append(p); list.append(li); }
    list.hidden = false;
  }
  input.addEventListener('input', search);
  document.querySelector('.search').addEventListener('submit', (e) => {
    e.preventDefault();
    const first = list.querySelector('a');
    if (first && !list.hidden) first.click();
  });
}());
