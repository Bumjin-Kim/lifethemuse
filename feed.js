/* 코디 구경 피드
   - 회원 코디: 라이프 더 뮤즈 서버에서 읽어요. 로그인 전에는 공개 코디만, 로그인하면 내가 볼 수 있는 코디와 내 좋아요도 받아요.
   - 서버에 쓰는 것은 로그인한 회원의 좋아요뿐이에요. 서버 주소와 로그인은 account.js에 있어요.
   - 예시 사진: 회원 코디 사이와 뒤에 이어지는 스타일 사진이에요. 순서는 날마다 바뀌어요.
*/
(() => {
  const SERVER = window.ACCOUNT, ask = SERVER.ask;
  const SITE = 'https://home.lifethemuse.workers.dev/', EVERY = 60000, PAGE = 12;
  const FIELDS = 'id,author_id,photos,caption,styles,like_count,sponsored,created_at,look_items(kind,color,brand,name,link)';

  const pub = p => `${SERVER.url}/storage/v1/object/public/photos/${p.split('/').map(encodeURIComponent).join('/')}`;
  const plain = p => typeof p === 'string' && p && !p.includes('..') && !/^[a-z][a-z0-9+.-]*:|^\//i.test(p);

  // 공개 코디 받기. before: 이보다 오래된 것, after: 이보다 새것
  async function looks({ style, before, after }) {
    let q = `/rest/v1/looks?select=${FIELDS}&order=created_at.desc&limit=${PAGE}`;
    if (style) q += `&styles=cs.${encodeURIComponent(`{"${style}"}`)}`;
    if (before) q += `&created_at=lt.${encodeURIComponent(before)}`;
    if (SERVER.id()) q += '&archived_at=is.null&hidden_at=is.null'; // 내가 보관했거나 가려진 코디는 빼요
    if (after) q += `&created_at=gt.${encodeURIComponent(after)}`;
    const rows = await ask(q); if (!rows.length) return rows;
    const ids = [...new Set(rows.map(r => r.author_id))].join(',');
    const locked = rows.flatMap(r => r.photos || []).filter(p => plain(p) && p.startsWith('look-photos/')).map(p => p.slice(12));
    const me = SERVER.id();
    const [people, signed, likes] = await Promise.all([
      ask(`/rest/v1/profiles?select=id,nickname,photo_path&id=in.(${ids})`),
      locked.length ? ask('/storage/v1/object/sign/look-photos', { expiresIn: 3600, paths: locked }) : [],
      me ? ask(`/rest/v1/likes?select=look_id&user_id=eq.${me}&look_id=in.(${rows.map(r => r.id).join(',')})`).catch(() => []) : []]);
    const liked = new Set(likes.map(l => l.look_id));
    const who = Object.fromEntries(people.map(p => [p.id, p]));
    const url = Object.fromEntries(signed.filter(s => s.signedURL).map(s => ['look-photos/' + s.path, SERVER.url + '/storage/v1' + s.signedURL]));
    return rows.map(r => ({ ...r, liked: liked.has(r.id), who: who[r.author_id], pics: (r.photos || []).filter(plain).map(p => p.startsWith('look-photos/') ? url[p] : pub(p)).filter(Boolean) }));
  }

  const ago = d => {
    const m = Math.max(0, (Date.now() - new Date(d)) / 60000);
    return m < 1 ? '방금' : m < 60 ? `${m | 0}분 전` : m < 1440 ? `${m / 60 | 0}시간 전` : m < 10080 ? `${m / 1440 | 0}일 전` : new Date(d).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' });
  };
  // 날짜로 정해지는 섞기: 하루 동안은 같은 순서, 다음 날은 다른 순서
  function shuffle(a) {
    const d = new Date(); let x = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    const rnd = () => { x = x + 0x6D2B79F5 | 0; let t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 12H4z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>';

  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.400 4.200 4.200 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/></svg>';
  // 좋아요: 화면을 먼저 바꾸고, 저장하지 못하면 되돌려요
  async function like(b) {
    if (SERVER.need('좋아요는 로그인하면 누를 수 있어요.') || b.dataset.busy) return;
    const id = b.dataset.like, on = b.getAttribute('aria-pressed') !== 'true', n = b.parentElement.querySelector('.likes b');
    const set = v => { b.setAttribute('aria-pressed', v); n.textContent = Math.max(0, +n.textContent + (v ? 1 : -1)); };
    set(on); b.dataset.busy = 1;
    try {
      if (on) await ask('/rest/v1/likes', [{ look_id: id }], { headers: { Prefer: 'return=minimal' } });
      else await ask(`/rest/v1/likes?user_id=eq.${SERVER.id()}&look_id=eq.${encodeURIComponent(id)}`, null, { method: 'DELETE' });
    } catch (e) { if (e.code !== '23505') { set(!on); SERVER.toast(e.message); } } // 23505: 다른 기기에서 이미 눌렀어요
    delete b.dataset.busy;
  }

  window.startFeed = ({ box, style, styles, esc, heart, out, whenNear, find, say, veil }) => {
    let live = true, newest = null, oldest = null, members = [], ended = false, failed = false, turn = 0, fresh = [];
    const seen = new Set();
    const examples = shuffle((style ? [style] : styles).flatMap(s => s.photos.map((p, i) => ({ s, p, i }))));
    const tag = t => `<a ${out} href="${find}${encodeURIComponent(t)}">#${esc(t.replace(/\s/g, ''))}</a>`;

    function example({ s, p, i }) {
      const k = s.id + '/' + p.id, name = `${s.ko} 사진 ${i + 1}`, items = [0, 1, 2].map(n => s.items[(i + n) % s.items.length]);
      return `<article class="post" data-dbl="${k}"><header><a class="who" href="#style/${s.id}"><img src="img/${s.id}-t.webp" alt="" width="36" height="36"><span><b>${s.ko}</b><small>예시 사진</small></span></a></header>
      <div class="shot fx fx-${s.id}" style="aspect-ratio:${Math.min(1.91, Math.max(.8, p.w / p.h)).toFixed(3)}"><img src="img/${p.id}-l.webp" srcset="img/${p.id}-s.webp 560w, img/${p.id}-l.webp 1100w" sizes="(max-width:620px) 100vw, 460px" alt="${s.ko} 스타일 예시 ${i + 1}" loading="lazy">${veil(s)}</div>
      <div class="acts">${heart(k, name)}<a class="ico" href="#style/${s.id}" aria-label="${s.ko} 스타일과 쇼핑몰 보기">${BAG}</a></div>
      <p class="cap"><b>${s.ko}</b> 비슷한 분위기로 찾기 ${items.map(tag).join(' ')}</p>
      <p class="meta">사진 <a ${out} href="${esc(p.page)}">${esc(p.author || p.title)}</a> · <a ${out} href="${esc(p.licurl)}">${esc(p.lic)}</a></p></article>`;
    }
    function member(r) {
      const name = r.who?.nickname || '회원', to = `${SITE}#look/${encodeURIComponent(r.id)}`;
      const face = plain(r.who?.photo_path) ? `<img src="${esc(pub(r.who.photo_path))}" alt="" width="36" height="36">` : `<i aria-hidden="true">${esc([...name][0])}</i>`;
      const items = (r.look_items || []).map(x => { const t = [x.brand, x.name || [x.color, x.kind].filter(Boolean).join(' ')].filter(Boolean).join(' '); return t && `<li><a ${out} href="${/^https?:\/\//i.test(x.link || '') ? esc(x.link) : find + encodeURIComponent(t)}">${esc(t)}</a></li>`; }).filter(Boolean).join('');
      return `<article class="post" data-look="${esc(r.id)}"><header><span class="who">${face}<span><b>${esc(name)}</b><small>${ago(r.created_at)}${r.sponsored ? ' · 협찬·광고 포함' : ''}</small></span></span></header>
      <div class="shot member" ${r.pics.length > 1 ? 'tabindex="0" role="group" aria-label="사진 여러 장, 옆으로 넘겨 보세요"' : ''}>${r.pics.map((u, n) => `<img src="${esc(u)}" alt="${esc(name)}님의 코디 ${n + 1}" loading="lazy">`).join('')}</div>
      <div class="acts"><button class="heart" type="button" data-like="${esc(r.id)}" aria-pressed="${r.liked}" aria-label="${esc(name)}님의 코디 좋아요">${HEART}</button><span class="likes">좋아요 <b>${Number(r.like_count) || 0}</b>개</span></div>
      ${r.pics.length > 1 ? `<p class="count">사진 ${r.pics.length}장 · 옆으로 넘겨 보세요</p>` : ''}
      <p class="cap"><b>${esc(name)}</b> ${esc(r.caption || '')} ${(r.styles || []).map(t => { const s = styles.find(x => x.ko === t); return s ? `<a href="#feed/${s.id}">#${esc(t)}</a>` : `#${esc(t)}`; }).join(' ')}</p>
      ${items ? `<ul class="worn">${items}</ul>` : ''}
      <p class="meta"><a ${out} href="${to}">댓글 보기 ↗</a></p></article>`;
    }
    const keep = rows => rows.filter(r => r.pics.length && !seen.has(r.id) && seen.add(r.id));

    box.innerHTML = '<div class="new" hidden><button type="button"></button></div><p class="feed-note" hidden>회원 코디를 불러오지 못했어요. <button type="button">다시 시도</button></p><div class="posts"></div><div class="more"></div>';
    const list = box.querySelector('.posts'), pill = box.querySelector('.new'), note = box.querySelector('.feed-note');
    // 카드 높이만큼 줄을 차지하게 해서 여러 열로 빈틈없이 쌓기 (줄 하나 = 10px, 카드 사이 = 20px)
    const stack = new ResizeObserver(es => es.forEach(({ target: t }) => { t.style.gridRowEnd = `span ${Math.round((t.offsetHeight + 20) / 10)}`; }));
    const put = (html, where = 'beforeend') => { list.insertAdjacentHTML(where, html); for (const c of list.children) stack.observe(c); };
    // 회원 사진은 크기를 미리 알 수 없어서, 첫 장이 뜨면 그 비율로 맞춰요
    list.addEventListener('load', e => { const m = e.target.parentElement; if (m.matches('.member') && m.firstElementChild === e.target) m.style.aspectRatio = Math.min(1.91, Math.max(.8, e.target.naturalWidth / e.target.naturalHeight)); }, true);

    list.addEventListener('click', e => { const b = e.target.closest('[data-like]'); if (b) like(b); });
    list.addEventListener('dblclick', e => { const b = e.target.closest('.member') && e.target.closest('[data-look]').querySelector('[data-like]'); if (b?.getAttribute('aria-pressed') === 'false') like(b); });

    async function older() {
      try {
        const rows = await looks({ style: style?.ko, before: oldest });
        if (rows.length) { oldest = rows.at(-1).created_at; newest ??= rows[0].created_at; }
        members.push(...keep(rows)); ended = rows.length < PAGE; failed = false;
      } catch { failed = true; }
      if (live) note.hidden = !failed;
    }
    // 회원 코디 두 개마다 예시 사진 하나, 회원 코디가 끝나면 예시 사진만
    async function more() {
      if (!ended && !failed && members.length < 4) await older();
      if (!live) return false;
      let html = '', n = 0;
      while (n < 6 && (members.length || examples.length)) {
        const m = members.length && (turn++ % 3 < 2 || !examples.length);
        html += m ? member(members.shift()) : example(examples.shift()); n++;
      }
      put(html);
      if (members.length || examples.length || !ended && !failed) return true;
      box.querySelector('.more').innerHTML = '<p class="end">모두 봤어요. 새 코디가 올라오면 맨 위에 알려 드릴게요.</p>';
      return false;
    }
    async function check() {
      if (!live || document.hidden) return;
      if (failed) return retry();
      try {
        const got = keep(await looks({ style: style?.ko, after: newest })); if (!live || !got.length) return;
        newest = got[0].created_at; fresh = [...got, ...fresh];
        pill.hidden = false; pill.firstChild.textContent = `새 코디 ${fresh.length}개 보기`; say(`새 코디 ${fresh.length}개가 올라왔어요`);
      } catch { /* 잠깐 끊긴 것은 다음 확인 때 다시 받아요 */ }
    }
    async function retry() { await older(); if (live && !failed) { put(members.splice(0).map(member).join(''), 'afterbegin'); } }
    pill.firstChild.onclick = () => { put(fresh.map(member).join(''), 'afterbegin'); fresh = []; pill.hidden = true; scrollTo(0, 0); };
    note.querySelector('button').onclick = retry;

    const stop = whenNear(box.querySelector('.more'), more), timer = setInterval(check, EVERY);
    document.addEventListener('visibilitychange', check);
    return () => { live = false; stop(); stack.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  };
})();
