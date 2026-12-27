(() => {
  const D = window.MUSE, K = window.DICT, I = window.INFO, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), viewer = $('#viewer');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = Object.fromEntries(D.styles.map(s => [s.id, s]));
  const photo = Object.fromEntries(D.styles.flatMap(s => s.photos.map((p, i) => [s.id + '/' + p.id, { ...p, s, i }])));
  const byId = Object.fromEntries(Object.entries(photo).map(([k, p]) => [p.id, k]));
  const allShops = {};
  D.styles.forEach(s => s.shops.forEach(x => (allShops[x.u] ??= { ...x, styles: [] }).styles.push(s.id)));

  // 검색어를 넣어 바로 여는 쇼핑 플랫폼
  const FIND = [
    ['무신사', 'https://www.musinsa.com/search/goods?keyword='],
    ['29CM', 'https://www.29cm.co.kr/store/search?keyword='],
    ['W컨셉', 'https://www.wconcept.co.kr/Search?kwd='],
    ['지그재그', 'https://zigzag.kr/search?keyword=']];
  const out = 'target="_blank" rel="noopener"';
  const chip = (t, pre = '') => `<a class="chip" ${out} href="${FIND[0][1]}${encodeURIComponent(pre + t)}" title="무신사에서 ‘${esc(pre + t)}’ 찾기">${esc(t)}</a>`;
  const findLinks = q => FIND.map(([n, u]) => `<a class="btn" ${out} href="${u}${encodeURIComponent(q)}">${n}</a>`).join('');

  // 담은 것 (이 기기에만 저장)
  let saved;
  try { saved = new Set(JSON.parse(localStorage.getItem('muse-saved') || '[]')); } catch { saved = new Set(); }
  const countSaved = () => { $('#saved-n').textContent = [...saved].filter(k => photo[k] || allShops[k]).length; };
  const heart = (k, name) => `<button class="heart" type="button" data-save="${esc(k)}" aria-pressed="${saved.has(k)}" aria-label="${esc(name)} 담기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z"/></svg></button>`;
  function toggle(k) {
    saved.has(k) ? saved.delete(k) : saved.add(k);
    try { localStorage.setItem('muse-saved', JSON.stringify([...saved])); } catch { /* 저장이 막힌 브라우저에서는 이번 방문에만 유지 */ }
    $$('[data-save]').forEach(b => b.dataset.save === k && b.setAttribute('aria-pressed', saved.has(k)));
    countSaved(); $('#live').textContent = saved.has(k) ? '담았어요' : '뺐어요';
  }

  // 사진에 커서를 올리면 그 스타일의 색과 분위기가 겹쳐져요 (효과는 style.css의 '사진 효과')
  const veil = s => `<span class="veil" aria-hidden="true"><b>${s.en}</b><span>${s.colors.map(c => `<i style="background:${c[1]}"></i>`).join('')}</span></span>`;
  const photoItem = k => { const p = photo[k]; return `<li class="ph"><button class="fx fx-${p.s.id}" type="button" data-view="${k}" aria-label="${p.s.ko} 사진 ${p.i + 1} 크게 보기"><img src="img/${p.id}-s.webp" width="${p.w}" height="${p.h}" alt="${p.s.ko} 스타일 예시 ${p.i + 1}" loading="lazy">${veil(p.s)}</button>${heart(k, p.s.ko + ' 사진 ' + (p.i + 1))}</li>`; };
  const shopItem = x => `<li class="shop"><a ${out} href="${esc(x.u)}"><b>${esc(x.n)}</b>${x.g === '공용' ? '' : `<small>${x.g}</small>`}<p>${esc(x.d)}</p></a>${heart(x.u, x.n)}</li>`;
  // 국내·해외로 나눠 보여 주기
  const shopGroups = L => [['국내', true], ['해외', false]].map(([t, kr]) => { const G = L.filter(x => x.kr === kr); return G.length ? `<h3 class="grp">${t} <span>${G.length}</span></h3><ul class="shops">${G.map(shopItem).join('')}</ul>` : ''; }).join('');
  const chipBtn = (k, v, t, on) => `<button class="f" type="button" data-f="${k}" data-v="${v}" aria-pressed="${on}">${t}</button>`;

  // 끝에 가까워질 때마다 more()를 부르기. 돌려준 함수를 부르면 멈춰요
  function whenNear(el, more) {
    const io = new IntersectionObserver(async e => { if (e[0].isIntersecting && await more()) { io.unobserve(el); io.observe(el); } }, { rootMargin: '1400px 0px' });
    io.observe(el); return () => io.disconnect();
  }
  let leave = null; // 화면을 떠날 때 정리할 일

  const PAGES = {
    style(id) {
      const s = S[id] || D.styles[0];
      main.innerHTML = `<h1>스타일</h1><p class="lead">사진으로 분위기를 보고, 입는 법을 익히고, 어울리는 쇼핑몰로 바로 가요. 두세 가지를 섞어 입어도 좋아요.</p>
      <div class="picker" role="navigation" aria-label="스타일 고르기">${D.styles.map(x => `<a class="pick" href="#style/${x.id}" ${x === s ? 'aria-current="true"' : ''}><img src="img/${x.id}-t.webp" alt="" width="56" height="70"><span><b>${x.ko}</b><small>${x.en}</small></span></a>`).join('')}</div>
      <article class="card"><button class="hero fx fx-${s.id}" type="button" data-view="${s.id}/${s.photos[0].id}" aria-label="${s.ko} 대표 사진 크게 보기"><img src="img/${s.id}-h.webp" alt="${s.ko} 스타일 대표 사진">${veil(s)}</button>
      <div><p class="en">${s.en}</p><h2>${s.ko}</h2><p class="desc">${s.desc}</p>
      <h3>이런 옷부터 찾아봐요</h3><div class="chips">${s.items.map(t => chip(t)).join('')}</div>
      <h3>자주 쓰는 색</h3><ul class="swatches">${s.colors.map(c => `<li><i style="background:${c[1]}"></i>${c[0]}</li>`).join('')}</ul>
      <h3>이렇게 입으면 쉬워요</h3><ol class="steps">${s.tips.map((t, i) => `<li><span>${i + 1}</span>${t}</li>`).join('')}</ol>
      <p class="differ"><b>헷갈린다면</b>${s.differ}</p>
      <p class="jump"><button class="btn" type="button" data-to="style-photos">사진 ${s.photos.length}장</button><button class="btn" type="button" data-to="style-shops">쇼핑몰 ${s.shops.length}곳</button></p></div></article>
      <section class="sec" id="style-photos"><div class="sec-h"><h2>${s.ko} 사진</h2><span class="n">${s.photos.length}</span></div><ul class="photos">${s.photos.map(p => photoItem(s.id + '/' + p.id)).join('')}</ul></section>
      <section class="sec" id="style-shops"><div class="sec-h"><h2>${s.ko} 쇼핑몰</h2><span class="n">${s.shops.length}</span></div>
      <div class="find"><span>한꺼번에 찾기</span>${findLinks(s.id === 'amekaji' ? '아메카지' : s.ko)}</div>${shopGroups(s.shops)}</section>
      <nav class="turn" aria-label="다른 스타일">${[[-1, '이전'], [1, '다음']].map(([n, w]) => { const x = D.styles[(D.styles.indexOf(s) + n + D.styles.length) % D.styles.length]; return `<a href="#style/${x.id}"><img src="img/${x.id}-t.webp" alt="" width="56" height="70"><span><small>${w} 스타일</small><b>${x.ko}</b></span></a>`; }).join('')}</nav>`;
      const cur = $('.pick[aria-current]'), box = $('.picker');
      box.scrollLeft = cur.offsetLeft - box.offsetLeft - box.clientWidth / 2 + cur.clientWidth / 2;
      return s.ko;
    },
    wear(id) {
      const month = new Date().getMonth(), start = [0, 2, 9, 15, 20, 24, 28, 29, 24, 17, 10, 2][month];
      main.innerHTML = `<h1>오늘 옷차림</h1><p class="lead">기온에 맞춰 고르고, 가는 곳에 맞춰 골라 보세요. 옷 이름을 누르면 상품을 바로 볼 수 있어요.</p>
      <section class="temp"><output id="t" for="deg"></output><span class="when" id="when"></span><input id="deg" type="range" min="-10" max="35" value="${start}" aria-label="기온"><div class="scale" aria-hidden="true"><span>-10°</span><span>35°</span></div><div class="chips" id="wear-items"></div><p id="wear-tip"></p></section>
      <section class="sec"><div class="sec-h"><h2>이 기온에 입은 모습</h2></div><ul class="photos looks" id="wear-photos"></ul></section>
      <section class="sec" id="scenes"><div class="sec-h"><h2>상황별 코디</h2></div><div class="filters">${K.scenes.map((x, i) => chipBtn('c', x.id, x.ko, id ? x.id === id : !i)).join('')}</div><div id="scene"></div></section>`;
      const scene = v => { const x = K.scenes.find(c => c.id === v) || K.scenes[0]; $('#scene').innerHTML = `<div class="chips">${x.items.map(t => chip(t)).join('')}</div><p class="tip">${x.tip}</p><ul class="photos looks">${x.photos.map(k => photoItem(byId[k])).join('')}</ul>`; };
      wireFilters((k, v) => scene(v)); scene(id);
      let band;
      const r = $('#deg'), draw = () => {
        const v = +r.value, w = D.wear.find(x => v >= x[0] && v <= x[1]);
        $('#t').textContent = v + '°'; $('#when').textContent = w[3]; r.setAttribute('aria-valuetext', `${v}도, ${w[3]}`);
        $('#wear-items').innerHTML = w[4].map(t => chip(t)).join(''); $('#wear-tip').textContent = w[5];
        if (band !== w) { band = w; $('#wear-photos').innerHTML = w[6].map(photoItem).join(''); }
      };
      r.oninput = draw; draw(); return '오늘 옷차림';
    },
    dict(sec, sub) {
      const T = [['kinds', '종류'], ['fits', '핏'], ['pairs', '헷갈리는 말'], ['words', '용어'], ['fabrics', '원단'], ['photos', '스타일 사진']];
      if (!T.some(t => t[0] === sec)) sec = 'kinds';
      main.innerHTML = `<h1>패션 사전</h1><p class="lead">상품 설명에서 처음 보는 말이 나오면 여기서 찾아보세요. 그림과 사진으로 쉽게 풀었어요.</p>
      <input class="search" type="search" placeholder="예: 커브드, 발마칸, 기모" aria-label="패션 사전에서 찾기">
      <nav class="tabs" aria-label="사전 차례">${T.map(([k, t]) => `<a href="#dict/${k}" ${k === sec ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</nav><p class="sr" id="cnt" role="status"></p><div id="dict-body"></div><p class="note end-note">옷과 원단 그림은 설명을 위해 AI로 만든 이미지예요. 실제 상품과 다를 수 있어요.</p>`;
      const body = $('#dict-body'), G = K[sec], more = { pants: ' 팬츠', tops: ' 티셔츠', skirts: ' 스커트', dresses: ' 원피스' };
      const name = x => `<b>${x.n}${x.a ? ` <small>${x.a}</small>` : ''}${x.z ? ` <em>${x.z}</em>` : ''}</b>`;
      const cardOf = (g, x) => { const m = more[g.id], word = m ? (x.n.includes(m.trim()) ? x.n : x.n + m) : x.n; return `<li class="dc"><div class="art">${I.art(g.id, x)}</div>${name(x)}<p>${x.t}</p>${m || K.kinds.includes(g) ? `<a ${out} href="${FIND[0][1]}${encodeURIComponent(word)}" aria-label="무신사에서 ${word} 보기">상품 보기 ↗</a>` : ''}</li>`; };
      const rowOf = (x, g) => `<li>${g && K.words.includes(g) ? I.word(x) : ''}${name(x)}<p>${x.t}</p></li>`, pairOf = x => `<li>${I.pair(x)}<b>${x.a} <i>vs</i> ${x.b}</b><p>${x.t}</p></li>`;
      const clothOf = (g, x) => `<li class="dc fab">${I.cloth(g.id, x)}${name(x)}<p>${x.t}</p></li>`;
      // 그림에서 자리를 짚어 주는 말: 누르면 그림의 그 자리에 색이 들어와요
      const pickOf = (x, i, n) => `<li><button class="pickrow" type="button" aria-pressed="false" data-i="${i}">${n ? `<span class="no">${i + 1}</span>` : ''}<span>${name(x)}<span class="px">${x.t}</span></span></button></li>`;
      const chart = (svg, g, n) => `<div class="chart"><div class="art">${svg}</div><ul class="rows">${g.rows.map((x, i) => pickOf(x, i, n)).join('')}</ul></div>`;
      const groupOf = g => `<div class="sec-h"><h2>${g.ko}</h2><span class="n">${(g.items || g.rows).length}</span></div><p class="note">${g.note}</p>
        ${g.items ? `${K.shapes[g.id] ? I.compare(g) : ''}<ul class="dcs">${g.items.map(x => cardOf(g, x)).join('')}</ul>` : g.svg ? chart(I.mark(g.svg), g) : g.id === 'size' ? chart(I.measure(), g, true) : K.fabrics.includes(g) ? `<ul class="dcs">${g.rows.map(x => clothOf(g, x)).join('')}</ul><p class="note end-note">막대는 원단의 일반적인 성질을 5단계로 비교한 거예요. 짜임과 두께에 따라 달라져요.</p>` : `<ul class="rows">${g.rows.map(x => rowOf(x, g)).join('')}</ul>`}
        ${g.photos ? `<section class="sec"><div class="sec-h"><h2>사진으로 보는 ${g.ko}</h2></div><ul class="photos">${g.photos.map(id => photoItem(byId[id])).join('')}</ul></section>` : ''}`;
      const draw = () => {
        leave?.(); leave = null;
        if (sec === 'photos') return wall(body, sub);
        if (sec === 'pairs') { body.innerHTML = `<p class="note">이름이 비슷하거나 섞어 쓰는 말을 짝으로 모았어요.</p><ul class="rows wide">${G.map(pairOf).join('')}</ul>`; return; }
        body.innerHTML = `<div class="filters">${G.map((g, i) => chipBtn('g', g.id, g.ko, sub ? g.id === sub : !i)).join('')}</div><div id="group"></div>`;
        const pick = v => {
          sub = v; const g = G.find(g => g.id === v) || G[0], el = $('#group'); el.innerHTML = groupOf(g); lay(); I.wireCompare(el, g);
          const ch = $('.chart', el); if (!ch) return;
          $$('.pickrow', ch).forEach(b => b.onclick = () => I.setMark(ch, g.id, +b.dataset.i)); I.setMark(ch, g.id, 0);
        };
        wireFilters((k, v) => pick(v)); pick(sub);
      };
      const flat = s => s.toLowerCase().replace(/[\s·‘’]/g, '');
      $('.search').oninput = e => {
        const q = flat(e.target.value); if (!q) { $('#cnt').textContent = ''; return draw(); }
        leave?.(); leave = null;
        const hit = x => flat([x.n, x.a, x.b, x.t].filter(Boolean).join(' ')).includes(q), first = (x, y) => flat(y.n + y.a).includes(q) - flat(x.n + x.a).includes(q);
        const F = K.fabrics.flatMap(g => g.rows.filter(hit).map(x => [g, x])).sort((x, y) => first(x[1], y[1]));
        const C = [...K.kinds, ...K.fits].flatMap(g => (g.items || []).filter(hit).map(x => [g, x])).sort((x, y) => first(x[1], y[1]));
        const R = [...K.fits, ...K.words].flatMap(g => (g.rows || []).filter(hit).map(x => [x, g])).sort((x, y) => first(x[0], y[0])), P = K.pairs.filter(hit), n = C.length + F.length + R.length + P.length;
        $('#cnt').textContent = `${n}개 찾았어요`;
        body.innerHTML = n ? `<p class="note">‘${esc(e.target.value.trim())}’ ${n}개</p>${C.length + F.length ? `<ul class="dcs">${C.map(c => cardOf(...c)).join('')}${F.map(c => clothOf(...c)).join('')}</ul>` : ''}${R.length + P.length ? `<ul class="rows">${R.map(r => rowOf(...r)).join('')}${P.map(pairOf).join('')}</ul>` : ''}` : '<p class="empty">아직 없는 말이에요. 다른 이름으로도 찾아보세요.</p>';
      };
      draw(); return '패션 사전';
    },
    feed(id) {
      const s = S[id];
      main.innerHTML = `<h1 class="sr">코디 구경</h1><div class="feed-page"><div>
      <nav class="rings" aria-label="스타일별로 보기"><a class="add" ${out} href="https://home.lifethemuse.workers.dev/"><span class="ring all">+</span>올리기</a><a href="#feed" ${s ? '' : 'aria-current="true"'}><span class="ring all">전체</span>전체</a>${D.styles.map(x => `<a href="#feed/${x.id}" ${x === s ? 'aria-current="true"' : ''}><span class="ring"><img src="img/${x.id}-t.webp" alt="" width="56" height="56"></span>${x.ko}</a>`).join('')}</nav>
      <div id="feed-box"></div></div>
      <aside class="feed-side"><h2>내 코디도 올려 보세요</h2><p>라이프 더 뮤즈에 올린 공개 코디는 이 피드에 바로 나타나요.</p><a class="btn" ${out} href="https://home.lifethemuse.workers.dev/">코디 올리러 가기</a>
      <h2>스타일 알아보기</h2><ul>${D.styles.map(x => `<li><a href="#style/${x.id}">${x.ko}<small>${x.en}</small></a></li>`).join('')}</ul></aside></div>`;
      const cur = $('.rings [aria-current]'), box = $('.rings'); box.scrollLeft = cur.offsetLeft - box.offsetLeft - box.clientWidth / 2 + cur.clientWidth / 2;
      leave = window.startFeed({ box: $('#feed-box'), style: s, styles: D.styles, esc, heart, out, whenNear, find: FIND[0][1], say: m => { $('#live').textContent = m; }, veil });
      return s ? `${s.ko} 코디 구경` : '코디 구경';
    },
    shops() {
      const f = { s: '', r: '' }; let q = '';
      const list = Object.values(allShops);
      main.innerHTML = `<h1>쇼핑몰</h1><p class="lead">스타일에 맞는 쇼핑몰 ${list.length}곳을 모았어요. 누르면 그 쇼핑몰이 새 창으로 열려요.</p><input class="search" type="search" placeholder="쇼핑몰 이름, 옷 종류" aria-label="쇼핑몰 찾기">
      <div class="filters">${chipBtn('s', '', '전체', true)}${D.styles.map(x => chipBtn('s', x.id, x.ko, false)).join('')}</div>
      <div class="filters" style="margin-top:0">${chipBtn('r', '', '국내·해외', true)}${chipBtn('r', 'kr', '국내', false)}${chipBtn('r', 'gl', '해외', false)}</div><p class="sr" id="cnt" role="status"></p><div id="list"></div>`;
      const draw = () => {
        const L = list.filter(x => (!f.s || x.styles.includes(f.s)) && (!f.r || (f.r === 'kr') === x.kr) && (!q || (x.n + x.d).toLowerCase().replace(/\s/g, '').includes(q)));
        $('#cnt').textContent = `${L.length}곳`;
        $('#list').innerHTML = L.length ? shopGroups(L) : '<p class="empty">맞는 쇼핑몰이 없어요. 필터를 풀어 보세요.</p>';
      };
      wireFilters((k, v) => { f[k] = v; draw(); }); $('.search').oninput = e => { q = e.target.value.toLowerCase().replace(/\s/g, ''); draw(); }; draw(); return '쇼핑몰';
    },
    saved() {
      const P = [...saved].filter(k => photo[k]), H = [...saved].filter(k => allShops[k]);
      main.innerHTML = `<h1>담은 것</h1><p class="lead">하트를 누른 사진과 쇼핑몰이에요. 이 기기에만 저장돼요.</p>` + (P.length + H.length ? '' : '<p class="empty">아직 담은 것이 없어요.<br>마음에 드는 사진이나 쇼핑몰에서 하트를 눌러 보세요.<br><a class="btn" href="#style">스타일 보러 가기</a></p>')
        + (P.length ? `<section class="sec"><div class="sec-h"><h2>사진</h2><span class="n">${P.length}</span></div><ul class="photos">${P.map(photoItem).join('')}</ul></section>` : '')
        + (H.length ? `<section class="sec"><div class="sec-h"><h2>쇼핑몰</h2><span class="n">${H.length}</span></div>${shopGroups(H.map(k => allShops[k]))}</section>` : '');
      return '담은 것';
    },
    credits() {
      main.innerHTML = `<h1>사진 출처</h1><p class="lead">모든 사진은 상업적으로도 쓸 수 있는 라이선스예요. 화면 크기에 맞춰 줄이고 일부는 잘라서 보여 줘요. 사진 속 인물과 브랜드는 이 사이트와 관계가 없어요. 패션 사전의 옷·원단 그림은 AI로 만든 이미지라 아래 목록에 없어요.</p>
      <ul class="credits">${[...new Map(Object.values(photo).map(p => [p.id, p])).values()].map(p => `<li><a ${out} href="${esc(p.page)}">${esc(p.title)}</a> · ${esc(p.author || '작가 표기 없음')} · <a ${out} href="${esc(p.licurl)}">${esc(p.lic)}</a></li>`).join('')}</ul>`;
      return '사진 출처';
    }
  };
  // 패션 사전 > 스타일 사진: 스타일이 골고루 섞이게 한 장씩 번갈아 놓고, 내릴수록 이어 붙이기
  function wall(box, id) {
    let L = [], n = 0;
    const mixed = [], most = Math.max(...D.styles.map(s => s.photos.length)), now = S[id] ? id : '';
    for (let i = 0; i < most; i++) D.styles.forEach(s => s.photos[i] && mixed.push(s.id + '/' + s.photos[i].id));
    box.innerHTML = `<div class="filters">${chipBtn('p', '', '전체', !now)}${D.styles.map(x => chipBtn('p', x.id, x.ko, x.id === now)).join('')}</div><p class="note">사진 ${mixed.length}장이에요. 누르면 크게 보고 비슷한 옷을 찾을 수 있어요.</p><ul class="photos" id="wall"></ul><div class="more" id="more"></div>`;
    const add = () => { $('#wall').insertAdjacentHTML('beforeend', L.slice(n, n += 32).map(photoItem).join('')); lay(); };
    const start = v => { L = v ? mixed.filter(k => k.startsWith(v + '/')) : mixed; n = 0; $('#wall').innerHTML = ''; add(); $('#cnt').textContent = `${L.length}장`; };
    wireFilters((k, v) => start(v)); start(now);
    leave = whenNear($('#more'), () => n < L.length && (add(), true));
  }
  function wireFilters(cb) {
    $$('.f').forEach(b => b.onclick = () => { $$(`.f[data-f="${b.dataset.f}"]`).forEach(x => x.setAttribute('aria-pressed', x === b)); cb(b.dataset.f, b.dataset.v); });
  }

  // 사진 크게 보기
  let seq = [], at = 0;
  function show(n) {
    at = (n + seq.length) % seq.length; const k = seq[at], p = photo[k];
    viewer.innerHTML = `<div class="vw"><div class="pic"><img src="img/${p.id}-l.webp" alt="${p.s.ko} 스타일 예시 ${p.i + 1}"></div><div class="side"><p>${at + 1} / ${seq.length}</p><h2>${p.s.ko}</h2>
      <p>비슷한 옷 찾기</p><div class="chips">${p.s.items.slice(0, 4).map(t => chip(t)).join('')}</div>
      <p>사진 <a ${out} href="${esc(p.page)}">${esc(p.author || p.title)}</a> · <a ${out} href="${esc(p.licurl)}">${esc(p.lic)}</a></p>
      <div class="ctl"><button class="btn" type="button" data-go="-1">이전</button><button class="btn" type="button" data-go="1">다음</button><button class="btn" type="button" data-close>닫기</button></div></div></div>`;
  }
  viewer.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { show(at + +g.dataset.go); $(`[data-go="${g.dataset.go}"]`, viewer).focus(); }
    else if (e.target === viewer || e.target.closest('[data-close]')) viewer.close();
  });
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); if (e.key.startsWith('Arrow')) $('[data-close]', viewer).focus(); });
  main.addEventListener('dblclick', e => { const k = e.target.closest('[data-dbl]')?.dataset.dbl; if (k && !saved.has(k)) toggle(k); });
  main.addEventListener('click', e => {
    const h = e.target.closest('[data-save]'); if (h) return toggle(h.dataset.save);
    const to = e.target.closest('[data-to]'); if (to) return $('#' + to.dataset.to).scrollIntoView();
    const v = e.target.closest('[data-view]'); if (!v) return;
    seq = $$('.photos [data-view]').map(b => b.dataset.view); show(Math.max(0, seq.indexOf(v.dataset.view))); viewer.showModal();
  });

  // 사진 비율대로 칸 높이를 잡아 왼쪽부터 순서대로 채우기
  const lay = () => $$('.photos:not(.looks)').forEach(u => {
    const gap = parseFloat(getComputedStyle(u).columnGap), w = u.firstElementChild?.clientWidth;
    [...u.children].forEach(li => { const i = $('img', li); li.style.gridRowEnd = `span ${Math.round(w * i.getAttribute('height') / i.getAttribute('width') + gap)}`; });
  });
  let width = 0;
  new ResizeObserver(() => { if (width !== main.clientWidth) { width = main.clientWidth; lay(); } }).observe(main);

  let lastPage = null;
  function route() {
    const raw = location.hash.slice(1); if (raw === 'main') return;
    let [p, a, b] = raw.split('/');
    if (p === 'photos') [p, a, b] = ['dict', 'photos', a]; // 예전 주소
    if (p === 'words') [p, a] = ['dict', 'words'];
    const page = Object.hasOwn(PAGES, p) ? p : 'feed';
    leave?.(); leave = null;
    if (viewer.open) viewer.close();
    document.title = PAGES[page](a, b) + ' · 라이프 더 뮤즈'; lay();
    $$('#nav a, .saved-link').forEach(x => x.getAttribute('href') === '#' + page ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'));
    if (lastPage !== null) { scrollTo({ top: 0, behavior: 'instant' }); main.focus({ preventScroll: true }); }
    lastPage = page;
  }
  document.addEventListener('account', () => { if (lastPage === 'feed') route(); }); // 로그인·로그아웃하면 피드를 다시 받아요
  addEventListener('hashchange', route); countSaved(); route();
})();
