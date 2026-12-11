// メニューの開閉、折りたたみ、サイト内検索。本文は JS がなくても読める
(function () {
  const root = document.body.dataset.root;
  const menu = document.querySelector('.menu');
  const nav = document.getElementById('nav');
  menu.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', String(nav.classList.toggle('show')));
  });

  // 下のページがある項目は、矢印で開け閉めする(名前を押すとそのページへ移る)
  nav.querySelectorAll('.toggle').forEach((b) => b.addEventListener('click', () => {
    b.setAttribute('aria-expanded', String(b.parentElement.classList.toggle('open')));
  }));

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
  // 全角・半角、大文字・小文字、ひらがな・カタカナ、ヴとバ行、記号の違いを無視してくらべる
  const VU = { ぁ: 'ば', ぃ: 'び', ぇ: 'べ', ぉ: 'ぼ' };
  const norm = (s) => s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヴ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/ゔ([ぁぃぇぉ])?/g, (_, c) => VU[c] || 'ぶ')
    .replace(/[^\p{L}\p{N}]/gu, '');
  // 2024年9月1日、2024/9/1 を 2024-09-01 と同じにする
  const dates = (s) => s.normalize('NFKC').replace(/(\d{4})[年/.-](\d{1,2})(?:[月/.-](\d{1,2})?日?)?(?!\d)/g,
    (_, y, m, d) => y + m.padStart(2, '0') + (d ? d.padStart(2, '0') : ''));
  let index = null;
  let loading = null;
  function load() {
    loading = loading || new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = root + 'static/search.js';
      s.onload = () => {
        index = window.SEARCH.map(([title, path, kind, words]) => ({
          title, path, kind, words, title_key: norm(title), exact: words.split(' ').map(norm), key: norm(title) + '|' + words.split(' ').map(norm).join('|'),
        }));
        done();
      };
      s.onerror = fail;
      document.head.append(s);
    });
    return loading;
  }
  async function search() {
    const text = input.value;
    const terms = dates(text).split(/\s+/).map(norm).filter(Boolean);
    if (!terms.length) { list.hidden = true; return; }
    await load();
    if (text !== input.value) return;
    const q = terms.join('');
    const hits = index.filter((x) => terms.every((t) => x.key.includes(t)) || x.key.includes(q));
    // 題や読みが一致するものを先に出す
    const rank = (x) => (x.title_key === q || x.exact.includes(q) ? 0 : x.title_key.startsWith(q) ? 1 : x.title_key.includes(q) ? 2 : 3);
    hits.sort((a, b) => rank(a) - rank(b));
    const items = hits.map((x) => {
      const a = document.createElement('a');
      a.href = root + x.path;
      a.textContent = x.title;
      const small = document.createElement('small');
      small.textContent = x.kind + (x.kind === 'イベント' ? ' ' + x.words.slice(0, 14) : '');
      a.append(small);
      return a;
    });
    if (!hits.length) {
      const p = document.createElement('p');
      p.textContent = '見つかりませんでした';
      items.push(p);
    }
    list.replaceChildren(...items.map((x) => {
      const li = document.createElement('li');
      li.append(x);
      return li;
    }));
    list.scrollTop = 0;
    list.hidden = false;
  }
  const form = document.querySelector('.search');
  input.addEventListener('input', search);
  input.addEventListener('focus', search);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await search();
    const first = list.querySelector('a');
    if (first && !list.hidden) first.click();
  });
  // 結果を選んだとき、外を押したとき、Esc で閉じる
  list.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    list.hidden = true;
    nav.classList.remove('show');
    menu.setAttribute('aria-expanded', 'false');
  });
  document.addEventListener('click', (e) => { if (!form.contains(e.target)) list.hidden = true; });
  form.addEventListener('keydown', (e) => { if (e.key === 'Escape') list.hidden = true; });
}());
