/* 패션 사전의 그림: 옷에 색과 원단 질감 입히기 · 두 핏 겹쳐 비교 · 치수 재는 자리 · 기장 표시 · 원단 견본과 성질 막대
   색이나 원단을 바꾸려면 아래 WEAR(옷 그림)와 CLOTH(원단)의 값만 고치면 돼요 */
(() => {
  const K = window.DICT; let uid = 0;

  /* ---------- 원단 질감: [칸 너비, 칸 높이, 그림(l = 선 색)] ---------- */
  const st = (d, l, w = 1, o = .4) => `<path d="${d}" fill="none" stroke="${l}" stroke-width="${w}" opacity="${o}" stroke-linecap="round"/>`;
  const dots = (a, l, o = .4) => a.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${l}" opacity="${o}"/>`).join('');
  const TEX = {
    plain: l => [4, 4, `<path d="M0 0h2v2H0zM2 2h2v2H2z" fill="${l}" opacity=".1"/>`],
    jersey: l => [5, 5, st('M0 1l2.5 2.500L5 1', l, .7, .28)],
    pique: l => [6, 6, dots([[1.5, 1.5, 1], [4.5, 4.5, 1]], l, .35)],
    waffle: l => [10, 10, `<rect x="1.5" y="1.5" width="7" height="7" rx="1" fill="${l}" opacity=".16"/>` + st('M0 0H10M0 0V10', l, 1, .4)],
    rib: l => [5, 8, `<path d="M0 0h1.800v8H0z" fill="${l}" opacity=".28"/>`],
    terry: l => [9, 8, st('M1 6q0-5 3.5-5T8 6', l, 1.1, .4)],
    fleece: l => [9, 9, st('M1 3l2-2M5 7l2-3M7 2l1 1.500M2 8l1-2', l, .9, .38)],
    knit: l => [8, 7, st('M0 1q2 .5 4 5 2-4.5 4-5', l, 1.5, .32)],
    chunky: l => [16, 13, st('M0 2q4 1 8 9 4-8 8-9', l, 3.6, .3)],
    fuzzy: l => [12, 12, st('M0 3q3-3 6 0t6 0M2 9q3-3 6 0M4 12l1-4M9 7l1-4M1 6l-1-3', l, .7, .42)],
    oxford: l => [8, 8, `<path d="M0 0h4v4H0zM4 4h4v4H4z" fill="${l}" opacity=".3"/><path d="M0 2h4M4 6h4" stroke="#fff" stroke-width=".7" opacity=".6"/>`],
    twill: l => [6, 6, st('M-1 1l2-2M0 6l6-6M5 7l2-2', l, 1, .28)],
    denim: () => [6, 6, st('M-1 1l2-2M0 6l6-6M5 7l2-2', '#fff', 1, .32) + st('M0 3h2M4 5h1', '#0c1c33', .7, .3)],
    herring: l => [14, 10, st('M0 0l7 5 7-5M0 5l7 5 7-5M0 10l7 5 7-5M0-5l7 5 7-5', l, 1.3, .42)],
    tweed: l => [14, 14, dots([[2, 3, 1], [9, 2, .8], [5, 8, 1.1], [12, 10, .9]], l, .55) + dots([[6, 4, .9], [11, 6, .8], [2, 11, 1]], '#fff', .7) + dots([[8, 12, .9], [13, 3, .7]], '#b5533a', .7) + st('M0 7h14M7 0v14', l, .6, .25)],
    plaid: l => [26, 26, `<path d="M0 0h9v26H0zM0 0h26v9H0z" fill="${l}" opacity=".3"/>` + st('M17 0V26M0 17H26', '#fff', 1.2, .6)],
    seer: l => [12, 14, `<path d="M0 0h5v14H0z" fill="${l}" opacity=".45"/>` + st('M7 2q2 2 4 0M7 6q2 2 4 0M7 10q2 2 4 0', '#8a8378', .7, .4)],
    sheen: l => [64, 64, `<path d="M-10 64L30 0h16L6 64z" fill="#fff" opacity=".5"/><path d="M34 64L70 6v30L52 64z" fill="${l}" opacity=".2"/>`],
    sheer: l => [5, 5, st('M0 0H5M0 0V5', l, .5, .35)],
    cord: l => [6, 8, `<path d="M0 0h2v8H0z" fill="${l}" opacity=".4"/><path d="M3.5 0h1v8h-1z" fill="#fff" opacity=".28"/>`],
    leather: l => [20, 18, st('M0 5q5-3 8 1t9-2l3 1M8 6q-2 5 1 8t-2 4M17 4q-1 6 2 9M9 14q5-2 8 1', l, .6, .3)],
    suede: l => [8, 8, dots([[1, 2, .6], [4, 1, .5], [6, 4, .7], [3, 6, .6], [7, 7, .5]], l, .4)],
    boa: l => [12, 11, st('M2 5a3 3 0 1 1 4 2M8 10a2.5 2.5 0 1 1 3-3M1 10q2-2 4 0', l, 1.2, .32)],
    quilt: l => [26, 26, `<path d="M13 2l11 11-11 11L2 13z" fill="#fff" opacity=".2"/>` + st('M0 13L13 0l13 13-13 13z', l, 1.2, .55)],
    ripstop: l => [9, 9, st('M0 0H9M0 0V9', l, .8, .35)],
    mesh: l => [8, 8, dots([[2, 2, 1.6], [6, 6, 1.6]], l, .55)],
    drop: l => [24, 22, `<g fill="#fff" stroke="${l}" stroke-width=".7"><circle cx="6" cy="6" r="3.6" opacity=".85"/><circle cx="17" cy="14" r="5" opacity=".85"/><circle cx="19" cy="3" r="1.8" opacity=".85"/><circle cx="5" cy="17" r="2.2" opacity=".85"/></g>`],
    down: l => [30, 28, `<g fill="#fff" stroke="${l}" stroke-width=".8" opacity=".9"><path d="M5 20Q3 8 15 4q2 11-10 16z"/><path d="M18 27q-1-8 8-12 1 9-8 12z"/></g>` + st('M4 22Q8 12 14 6M17 28q3-7 8-11', l, .8, .6)],
    seam: l => [30, 40, `<path d="M11 0h8v40h-8z" fill="#fff" opacity=".35"/>` + st('M15 0V40', l, .9, .7) + st('M9 2v4M9 12v4M9 22v4M9 32v4M21 2v4M21 12v4M21 22v4M21 32v4', l, .9, .5)],
    wash: () => [96, 96, `<ellipse cx="34" cy="40" rx="22" ry="34" fill="#fff" opacity=".34"/><ellipse cx="74" cy="66" rx="16" ry="26" fill="#fff" opacity=".24"/>` + st('M10 80l12-6M12 88l14-6M58 20l12-5', '#fff', 1.4, .5)],
    layers: l => [96, 24, `<path d="M0 0h96v8H0z" fill="${l}" opacity=".55"/><path d="M0 8h96v6H0z" fill="#fff" opacity=".7"/>` + dots([[12, 11, 1], [30, 11, 1], [48, 11, 1], [66, 11, 1], [84, 11, 1]], l, .8)],
  };
  const dark = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 125; };
  function pattern(type, base, line, k = 1) {
    const id = 'x' + ++uid, l = line || (dark(base) ? '#ffffff' : '#3b342c'), [w, h, d] = TEX[type](l);
    return [id, `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${k})"><rect width="${w}" height="${h}" fill="${base}"/>${d}</pattern>`];
  }

  /* ---------- 옷 그림에 색 입히기 ---------- */
  const WEAR = Object.fromEntries(`티셔츠 jersey #f3eee3|셔츠 plain #c9d9ec|블라우스 plain #f0d9da|폴로 셔츠 pique #3c6b57|럭비 셔츠 jersey #f1e7d0 #7a2a33|오픈 칼라 셔츠 plain #e8cf9f|맨투맨 jersey #b4b8bd|후드티 jersey #73826b|니트 knit #dcbd91|카디건 knit #9a5f62|니트 베스트 knit #4c6486|민소매 rib #f7f4ee
청바지 denim #4a6c99|슬랙스 plain #5b5b60|치노 팬츠 twill #cdb085|카고 팬츠 twill #7f8360|트레이닝 팬츠 jersey #a5a9b0|반바지 plain #dccba6|레깅스 rib #47454d|멜빵바지 denim #6487b3|큘롯 plain #b87650|미니스커트 plaid #b96a62|미디스커트 plain #9daa8b|롱스커트 plain #d3b3aa
트렌치코트 twill #d6be96|발마칸 코트 herring #a3927b|체스터필드 코트 plain #59616f|더플코트 fleece #c4965a|피코트 plain #43526c|핸드메이드 코트 plain #c9ab8c|무스탕 suede #a5714a
블레이저 plain #4a5c80|트러커 재킷 denim #5f82ae|라이더 재킷 leather #4a4546|바시티 재킷 jersey #8f3b44 #f1e7d0|필드 재킷 twill #80845f|코치 재킷 plain #44747d|아노락 ripstop #e09a4b
스니커즈 plain #f2efe8|하이탑 plain #c4564c|로퍼 leather #8c5636|더비 슈즈 leather #54443e|첼시 부츠 suede #b98d61|워커 leather #bf8a4e|메리 제인 leather #6b4a52|플랫 슈즈 plain #e0b3b1|펌프스 leather #a84550|뮬 leather #d0a677|슬링백 leather #e8d6bb|스트랩 샌들 leather #a06d45
토트백 leather #a06d45|숄더백 leather #57504f|호보백 leather #c4875a|바게트백 leather #93505b|크로스백 leather #6b7c63|메신저백 ripstop #66707f|버킷백 leather #d8b68b|웨이스트백 ripstop #50607a|클러치 sheen #c3a468|백팩 ripstop #54718f|보스턴백 leather #85603f|에코백 plain #efe6d2
볼캡 twill #47638b|캠프캡 plain #878d66|버킷햇 twill #dcc69d|비니 rib #c96b50|베레모 fleece #96464d|페도라 fleece #8a7058|발라클라바 knit #75808d`.split(/[|\n]/).map(s => { const m = s.match(/^(.+?) (\w+) (#\w+)(?: (#\w+))?$/); return [m[1], m.slice(2)]; }));
  const GROUP = { pants: ['denim', '#7d9cc4'], tops: ['jersey', '#dcc9a6'], skirts: ['plain', '#d0a9a6'], dresses: ['plain', '#aebb9d'], shoulders: ['jersey', '#e4dccd'], necks: ['jersey', '#d9c7ab'] };
  function paint(svg, [type, base, sub]) {
    const [id, def] = pattern(type, base), g = 'g' + uid, d = dark(base);
    return svg.replace(/<svg([^>]*)>/, `<svg$1 style="--f:url(#${id});--base:${base};--sub:${sub || (d ? '#e9e2d6' : '#8b7f70')};--d:${d ? 'rgba(255,255,255,.85)' : '#2b2723'}"><defs>${def}<linearGradient id="${g}" x1="0" x2="1" y1="0" y2=".5"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1a1816" stop-opacity=".22"/></linearGradient></defs>`)
      .replace(/<path class="fit-cloth" d="([^"]+)"><\/path>|<path class="fit-cloth" d="([^"]+)"\/>/g, (m, a, b) => `${m}<path d="${a || b}" fill="url(#${g})"/>`);
  }
  /* 그림 파일(img/dict)이 있으면 그 그림을, 없으면 선 그림을 써요 */
  const shot = id => `<img class="shot" src="img/dict/${id}.webp" alt="" loading="lazy" decoding="async">`;
  const art = (group, x) => K.pics[`${group}/${x.n}`] || K.pics[`k/${x.n}`] ? shot(K.pics[`${group}/${x.n}`] || K.pics[`k/${x.n}`]) : paint(x.s, WEAR[x.n] && !GROUP[group] ? WEAR[x.n] : GROUP[group] || ['plain', '#ddd5c7']);

  /* 이름으로 그림 찾기: '종류/셔츠' · 'pants/와이드' · '+semi' */
  function pic(key) {
    if (K.pics[key]) return shot(K.pics[key]);
    if (key[0] === '+') return paint(K.extra[key.slice(1)], GROUP[key === '+loose' ? 'tops' : 'pants']);
    const [g, n] = key.split('/'), G = g === 'k' ? K.kinds : K.fits.filter(f => f.id === g);
    for (const x of G) { const i = (x.items || []).find(i => i.n === n); if (i) return art(g, i); }
    return '';
  }

  /* ---------- 헷갈리는 말: 나란히 ---------- */
  const tones = a => `<svg class="tones" viewBox="0 0 120 80" aria-hidden="true">${a.map((c, i) => `<circle cx="${32 + i * 28}" cy="40" r="24" fill="${c}" stroke="#fff" stroke-width="2"/>`).join('')}</svg>`;
  const PAIR = { '와이드|세미와이드': ['pants/와이드', '+semi'], '테이퍼드|슬림': ['pants/테이퍼드', 'pants/슬림'], '부츠컷|플레어': ['pants/부츠컷', '+flare'], '배기|조거': ['pants/배기', 'pants/조거'], '오버핏|루즈핏': ['tops/오버핏', '+loose'], '오버핏|박시핏': ['tops/오버핏', 'tops/박시핏'], '슬랙스|치노': ['k/슬랙스', 'k/치노 팬츠'], '맨투맨|후드티': ['k/맨투맨', 'k/후드티'], '니트|가디건': ['k/니트', 'k/카디건'], 'A라인 스커트|플레어 스커트': ['skirts/A라인', 'skirts/플레어'], '발마칸|체스터필드': ['k/발마칸 코트', 'k/체스터필드 코트'], '피코트|더플코트': ['k/피코트', 'k/더플코트'], '뮬|슬링백': ['k/뮬', 'k/슬링백'], '크로스백|메신저백': ['k/크로스백', 'k/메신저백'], '커브드|배럴 · 벌룬': ['pants/커브드', 'k/배럴 팬츠'], '셔켓|셔츠': ['k/셔켓', 'k/셔츠'], '블루종|봄버 재킷': ['k/블루종', 'k/봄버'], '셋업|수트': ['k/셋업', 'k/수트'], '트렌치코트|바바리': ['k/트렌치코트'], '버킷햇|벙거지': ['k/버킷햇'] };
  function pair(p) {
    const v = p.a === '톤온톤' ? [tones(['#e8d9bd', '#c39c6b', '#7a5233']), tones(['#f1c9cf', '#cfd9f0', '#d5e8cf'])] : (PAIR[`${p.a}|${p.b}`] || []).map(pic);
    const cell = (s, n) => `<figure>${s}<figcaption>${n}</figcaption></figure>`;
    return v.length === 2 ? `<div class="duo">${cell(v[0], p.a)}<i aria-hidden="true">vs</i>${cell(v[1], p.b)}</div>` : v.length ? `<div class="duo one">${cell(v[0], `${p.a} = ${p.b}`)}</div>` : '';
  }

  /* ---------- 용어: 대표 옷 ---------- */
  const WORD = { 롤업: ['k/치노 팬츠'], 핀턱: ['k/슬랙스'], 레이어드: ['k/셔츠', 'k/니트 베스트', 'k/블레이저'], 머슬핏: ['tops/슬림핏'], 실루엣: ['skirts/A라인', 'dresses/시프트', 'dresses/핏앤플레어'], 꾸안꾸: ['k/맨투맨', 'k/슬랙스', 'k/스니커즈'], 놈코어: ['k/티셔츠', 'k/청바지', 'k/스니커즈'], Y2K: ['tops/크롭', 'k/미니스커트', 'k/바게트백'], '올드머니 룩': ['k/니트', 'k/슬랙스', 'k/로퍼'], 시티보이: ['k/셔츠', 'pants/와이드', 'k/캠프캡'], 블록코어: ['k/럭비 셔츠', 'k/트레이닝 팬츠', 'k/스니커즈'], 발레코어: ['k/카디건', 'k/미디스커트', 'k/플랫 슈즈'], 테크웨어: ['k/아노락', 'k/카고 팬츠', 'k/워커'] };
  const CAP = { 실루엣: ['A라인', 'H라인', 'X라인'] };
  const word = x => WORD[x.n] ? `<div class="set">${WORD[x.n].map((k, i) => `<figure>${pic(k)}${CAP[x.n] ? `<figcaption>${CAP[x.n][i]}</figcaption>` : ''}</figure>`).join('')}</div>` : '';

  /* ---------- 치수 재는 자리 ---------- */
  function measure() {
    const L = [['총장', 60, 21, 60, 93], ['어깨너비', 41, 15, 79, 15], ['가슴단면', 43, 46, 77, 46], ['소매길이', 83, 22, 91, 37], ['밑위', 60, 14, 60, 48], ['허벅지 단면', 61, 56, 81, 56], ['밑단 단면', 63, 137, 82, 137]];
    const line = (r, i) => { const [, a, b, c, d] = r, x = (a + c) / 2, y = (b + d) / 2; return `<g class="dim" data-dim="${r[0]}"><path d="M${a} ${b}L${c} ${d}"/><circle cx="${a}" cy="${b}" r="1.5"/><circle cx="${c}" cy="${d}" r="1.5"/><g class="num"><circle cx="${i === 3 ? x + 5 : x}" cy="${i === 3 ? y - 2 : y}" r="5"/><text x="${i === 3 ? x + 5 : x}" y="${(i === 3 ? y - 2 : y) + 2.2}" text-anchor="middle">${i + 1}</text></g></g>`; };
    return `<div class="meas"><img class="m1" src="img/dict/${'m1'}.webp" alt=""><img class="m2" src="img/dict/${'m2'}.webp" alt=""><svg class="measure" viewBox="14 0 200 150" aria-hidden="true"><g transform="translate(-4 20)">${L.slice(0, 4).map((r, i) => line(r, i)).join('')}</g><g transform="translate(98 2)">${L.slice(4).map((r, i) => line(r, i + 4)).join('')}</g></svg></div>`;
  }

  /* ---------- 기장 · 양말: 고른 길이만큼 색칠 ---------- */
  const mark = (svg, id) => {
    const F = [...svg.matchAll(/<path class="fit-figure" d="([^"]+)"/g)].map(m => m[1]), last = svg.lastIndexOf('</path>', svg.indexOf('<text')) + 7, at = Math.max(last, svg.indexOf('</circle>') + 9 > 9 ? svg.indexOf('</circle>') + 9 : 0);
    const clip = 'c' + ++uid;
    return svg.slice(0, at) + `<clipPath id="${clip}a">${F.map(d => `<path d="${d}"/>`).join('')}</clipPath><clipPath id="${clip}b"><path d="${F.at(-1)}"/></clipPath><rect class="fill" data-clip="${clip}" x="0" y="0" width="200" height="0"/>` + svg.slice(at);
  };
  function setMark(box, id, i) {
    const rows = box.querySelectorAll('.pickrow'), svg = box.querySelector('svg'), lines = svg.querySelectorAll('.fit-mark'), labels = svg.querySelectorAll('.fit-label'), r = svg.querySelector('.fill');
    rows.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    if (!lines.length) { svg.querySelectorAll('.dim').forEach((d, n) => d.classList.toggle('on', n === i)); return; }
    lines.forEach((l, n) => l.classList.toggle('on', n === i)); labels.forEach((l, n) => l.classList.toggle('on', n === i));
    const y = +lines[i].getAttribute('y1'), sock = id === 'socks', bottom = !sock && i > 3, from = sock ? y : bottom ? 88 : 34;
    r.setAttribute('y', from); r.setAttribute('height', sock ? 236 - y : y - from); r.setAttribute('clip-path', `url(#${r.dataset.clip}${bottom ? 'b' : 'a'})`);
    r.style.fill = sock ? '#c96b50' : bottom ? '#7d9cc4' : '#d9b98c';
  }

  /* ---------- 두 핏 겹쳐 비교 ---------- */
  const METRIC = { pants: [['허벅지 폭', 'thigh', 0, 32], ['무릎 폭', 'knee', 0, 32], ['밑단 폭', 'hem', 0, 32]], tops: [['어깨 폭', 'shoulder', 0, 32], ['품', 'body', 0, 32], ['기장', 'length', 14, 92], ['소매 길이', 'sleeve', 0, 26]], skirts: [['밑단 폭', 'hem', 0, 46], ['기장', 'hemY', 14, 126]], dresses: [['밑단 폭', 'hem', 0, 40], ['기장', 'hemY', 18, 128]] };
  const START = { pants: [2, 4], tops: [1, 3], skirts: [2, 3], dresses: [0, 1] };
  /* 그림이 있는 고르기 상자: 누르면 그림 목록이 열려요. 방향키 · Home · End · Enter로도 골라요 */
  let menus = 0;
  function menu(cls, label, g) {
    const id = 'menu' + ++menus;
    return `<div class="sel ${cls}"><button class="sel-b" type="button" aria-haspopup="listbox" aria-expanded="false"><span class="sel-p"></span><span class="sel-t"><small>${label}</small><b></b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>
      <div class="sel-l" popover><p>${label} 고르기</p><ul role="listbox" tabindex="-1" aria-label="${label}">${g.items.map((x, i) => `<li role="option" id="${id}-${i}" data-i="${i}">${art(g.id, x)}<span>${x.n}</span></li>`).join('')}</ul></div></div>`;
  }
  function wireMenu(el, g, pick) {
    const btn = el.querySelector('.sel-b'), pop = el.querySelector('.sel-l'), list = pop.querySelector('ul'), opts = [...list.children];
    let at = 0, now = 0;
    const aim = n => { at = n; opts.forEach((o, i) => o.classList.toggle('at', i === at)); list.setAttribute('aria-activedescendant', opts[at].id); opts[at].scrollIntoView({ block: 'nearest' }); };
    const take = i => { pop.hidePopover(); btn.focus(); pick(i); };
    btn.popoverTargetElement = pop;
    pop.addEventListener('toggle', e => {
      const on = e.newState === 'open'; btn.setAttribute('aria-expanded', on); if (!on) return;
      // 넓은 화면은 단추 아래(자리가 없으면 위), 좁은 화면은 style.css가 화면 아래에 붙여요
      if (innerWidth > 620) {
        const r = btn.getBoundingClientRect(), h = pop.offsetHeight, below = r.bottom + 8 + h <= innerHeight || r.top < h + 90;
        pop.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - pop.offsetWidth - 12)) + scrollX + 'px';
        pop.style.top = (below ? r.bottom + 8 : r.top - h - 8) + scrollY + 'px';
      } else pop.style.left = pop.style.top = '';
      list.focus({ preventScroll: true }); aim(now);
    });
    list.onclick = e => { const o = e.target.closest('li'); if (o) take(+o.dataset.i); };
    list.onkeydown = e => {
      const cols = getComputedStyle(list).gridTemplateColumns.split(' ').length, to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + cols, ArrowUp: at - cols, Home: 0, End: opts.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); if (opts[to]) aim(to); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); take(at); } else if (e.key === 'Tab') pop.hidePopover();
    };
    return v => {
      now = v; el.querySelector('.sel-p').innerHTML = art(g.id, g.items[v]); el.querySelector('.sel-t b').textContent = g.items[v].n;
      opts.forEach((o, i) => o.setAttribute('aria-selected', i === v));
    };
  }
  function compare(g) {
    return `<section class="cmp"><div class="cmp-art"></div><div class="cmp-in"><h3>두 핏 겹쳐 보기</h3><div class="cmp-pick">${menu('ca', '첫 번째 핏', g)}${menu('cb', '두 번째 핏', g)}</div><div class="cmp-bars"></div><p class="cmp-say"></p><p class="note">그림으로 잰 비교예요. 실제 옷은 브랜드마다 조금씩 달라요.</p></div></section>`;
  }
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 ? a : b); };
  function wireCompare(box, g) {
    const el = box.querySelector('.cmp'); if (!el) return;
    let [a, b] = START[g.id];
    const [ea, eb] = el.querySelectorAll('.sel'), get = (s, c) => s.match(new RegExp(`class="${c}" d="([^"]+)"`))?.[1] || '';
    const draw = () => {
      const A = g.items[a], B = g.items[b], X = K.shapes[g.id][A.n], Y = K.shapes[g.id][B.n], vb = A.s.match(/viewBox="([^"]+)"/)[1];
      el.querySelector('.cmp-art').innerHTML = `<svg viewBox="${vb}" role="img" aria-label="${A.n}, ${B.n} 겹친 그림"><path class="fit-body" d="${get(A.s, 'fit-body')}"/><path class="pa" d="${get(A.s, 'fit-cloth')}"/><path class="pb" d="${get(B.s, 'fit-cloth')}"/></svg>`;
      let best = ['', 1, true];
      el.querySelector('.cmp-bars').innerHTML = METRIC[g.id].map(([t, k, o, m]) => { const x = X[k] - o, y = Y[k] - o, r = Math.max(x, y) / Math.min(x, y); if (r > best[1]) best = [t, r, x > y]; return `<div class="mb"><span>${t}</span><div><i class="a" style="width:${x / m * 100}%"></i><i class="b" style="width:${y / m * 100}%"></i></div></div>`; }).join('');
      const [t, r, f] = best, W = f ? A : B, Z = f ? B : A, lng = /기장|길이/.test(t);
      el.querySelector('.cmp-say').textContent = r < 1.05 ? '폭과 기장은 거의 같아요. 겹친 선의 모양을 비교해 보세요.' : `가장 다른 곳은 ${josa(t, '이에요', '예요')}. ${josa(W.n, '이', '가')} ${Z.n}보다 ${r.toFixed(1)}배쯤 ${lng ? '길어요' : '넓어요'}.`;
    };
    // 상대편과 같은 핏을 고르면 둘을 맞바꿔요
    const both = () => { setA(a); setB(b); draw(); };
    const setA = wireMenu(ea, g, i => { if (i === b) b = a; a = i; both(); }), setB = wireMenu(eb, g, i => { if (i === a) a = b; b = i; both(); });
    both();
  }

  /* ---------- 원단: [질감, 바탕색, 선 색, 두께, 신축, 보온, 통기] (1~5) ---------- */
  const CLOTH = {}; let grp = '';
  `@top
면 jersey #f1e9d8 - 2 2 2 4|싱글 저지 jersey #cfd8df - 1 4 1 4|코마사 plain #f6f1e6 - 2 2 2 4|피케 pique #7fa38f - 2 3 1 5|와플 waffle #e4d6bd - 3 3 3 4|리브 rib #d9a99a - 2 5 2 3|쭈리 terry #b9bec4 - 3 3 3 3|기모 fleece #a9907c - 4 3 5 2|폴리에스터 mesh #8fb0cf - 1 3 1 4|레이온 sheen #c9b6d6 #6a4f80 1 2 1 4|모달 · 텐셀 sheen #b9d0c6 #3f6b5b 1 3 1 5|스판 rib #9aa3ad - 2 5 2 3|린넨 oxford #ddceb0 #8a7751 2 1 1 5
@shirt
옥스퍼드 oxford #cfdef0 #4f78ab 3 1 2 4|포플린 plain #f4f4f1 - 1 1 1 4|트윌 twill #b8c4d4 - 2 1 2 3|샴브레이 oxford #8fabc9 #35587f 2 1 2 4|플란넬 plaid #b5524a #2d2523 3 1 4 3|시어서커 seer #fbfaf6 #6f93bd 1 1 1 5|새틴 sheen #e6cfc2 #9c6f5d 2 1 2 2|쉬폰 sheer #f3dfe2 #a86f7a 1 1 1 5|실크 sheen #ead9b0 #a5823e 1 1 2 4|면 · 폴리 혼방 plain #dfe5ea - 2 1 2 3
@knit
울 knit #a8876a - 4 3 5 3|메리노 울 knit #8d9aa8 - 2 3 4 4|램스울 fuzzy #c7a98b - 3 3 5 3|캐시미어 fuzzy #dcc7ae - 2 3 5 3|앙고라 fuzzy #f1e6e4 #b89a98 3 3 5 2|모헤어 fuzzy #d7a7b5 #8f5568 3 3 4 3|알파카 fuzzy #b89b7a - 4 2 5 3|면 니트 knit #eee3cf - 3 3 2 4|아크릴 knit #d2736a - 3 3 3 2
@pants
데님 denim #4a6c99 - 4 1 3 2|생지 denim #26395a - 4 1 3 2|워싱 wash #7f9fc6 - 4 1 3 2|셀비지 denim #35507a - 4 1 3 2|치노 twill #cdb085 - 3 1 2 3|코듀로이 cord #a5683f - 4 2 4 2|울 · 울 혼방 plain #6e6b70 - 3 2 4 3|TR plain #8c8a8e - 2 2 2 3|나일론 ripstop #7d8871 - 1 1 1 2|저지 jersey #a5a9b0 - 3 5 3 3|스판 혼방 twill #6f86a3 - 3 4 2 2|린넨 바지 oxford #dfd0b1 #8a7751 2 1 1 5
@coat
울 fleece #8b7b6c - 4 1 5 2|캐시미어 fuzzy #cdb18f - 3 1 5 3|알파카 fuzzy #a98f73 - 4 1 5 3|핸드메이드 suede #c2a283 - 3 1 4 3|멜톤 fleece #4d566a #ffffff 5 1 5 1|트위드 tweed #d9cbb8 #4a4038 4 1 4 3|헤링본 herring #b5a690 - 4 1 4 2|개버딘 twill #d2ba90 - 3 1 2 2|폴리에스터 혼방 plain #9aa0a8 - 3 1 3 2|무스탕 suede #a5714a - 5 1 5 1|스웨이드 suede #b98d61 - 3 1 3 2|레더 leather #4a4546 - 3 1 3 1|보아 boa #ece0cb - 5 2 5 2|안감 sheen #8f3f4a #3d141b 1 1 1 2
@padding
구스다운 down #dfe8ee #7d92a3 5 1 5 3|덕다운 down #e9dfcf #9b8562 5 1 5 3|합성 충전재 boa #dde3e6 #7f8d96 4 1 4 2|다운프루프 plain #8395ad - 1 1 2 2|겉감 ripstop #51637f - 1 1 2 2|퀼팅 quilt #7f8c70 - 3 1 4 2|경량 패딩 quilt #c98a5c - 2 1 3 2
@wind
나일론 ripstop #e09a4b - 1 1 1 2|립스탑 ripstop #6f8f87 - 1 1 1 2|발수 drop #7d9cc4 #3f5f8a|방수 drop #3f5f8a #1d3454|고어텍스 layers #7a8fa8 #33485f 3 1 2 4|하드쉘 drop #c4564c #7a2a24 3 1 2 3|소프트쉘 jersey #596478 - 3 4 3 4|심실링 seam #54718f #1f3348|플리스 boa #e3d3b7 - 4 3 5 4|메쉬 안감 mesh #cdd5da - 1 3 1 5`.split(/[|\n]/).forEach(s => {
    if (s[0] === '@') { grp = s.slice(1); return; }
    const m = s.match(/^(.+?) ([a-z]+) (#\w+) ?(#\w+|-)? ?([\d ]*)$/); CLOTH[grp + '/' + m[1]] = [m[2], m[3], m[4] === '-' ? '' : m[4], m[5] ? m[5].split(' ').map(Number) : null];
  });
  // 숫자로 고르는 말: [모양, [이름, 크기(0~1), 풀이] …]
  const SCALE = { 'top/수': ['line', ['20수', 1, '도톰'], ['30수', .6, '보통'], ['40수', .35, '얇음']], 'knit/게이지': ['line', ['3게이지', 1, '굵고 두툼'], ['7게이지', .55, '보통'], ['12게이지', .28, '얇고 촘촘']], 'pants/데님 두께': ['bar', ['10온스', .5, '가벼움'], ['12~14온스', .72, '사계절'], ['16온스', 1, '빳빳함']], 'padding/필파워': ['puff', ['600', .62, '보통'], ['700', .8, '좋음'], ['800', 1, '아주 좋음']], 'padding/충전량': ['puff', ['적음', .5, '초겨울'], ['보통', .75, '겨울'], ['많음', 1, '한파']], 'wind/내수압': ['bar', ['5,000mm', .35, '약한 비'], ['10,000mm', .6, '보통 비'], ['20,000mm', 1, '센 비']], 'wind/투습': ['rise', ['낮음', .35, '쉽게 꿉꿉'], ['보통', .65, '가벼운 활동'], ['높음', 1, '땀 나는 운동']], 'padding/솜털 · 깃털': ['ratio', ['솜털', .8, '따뜻함'], ['깃털', .2, '모양']] };
  const LV = ['두께', '신축', '보온', '통기'];
  function cloth(group, x) {
    const key = group + '/' + x.n, s = SCALE[key];
    if (s) {
      const [k, ...L] = s;
      if (k === 'ratio') return `<div class="ratio">${L.map(([n, v, t]) => `<div style="flex:${v * 10}"><b>${n} ${v * 100}%</b><span>${t}</span></div>`).join('')}</div>`;
      const shape = v => k === 'line' ? `<path d="M6 30q9-14 18 0t18 0 18 0" fill="none" stroke="#a8834a" stroke-width="${v * 11}" stroke-linecap="round"/>` : k === 'puff' ? `<circle cx="33" cy="30" r="${v * 26}" fill="#e8dcc6" stroke="#a8834a"/>${[0, 60, 120, 180, 240, 300].map(a => `<path d="M33 30l${Math.cos(a * Math.PI / 180) * v * 20} ${Math.sin(a * Math.PI / 180) * v * 20}" stroke="#a8834a" stroke-width="1.2" stroke-linecap="round"/>`).join('')}` : k === 'rise' ? [15, 33, 51].map(c => `<path d="M${c} 56q-6-${v * 12} 0-${v * 24}t0-${v * 24}" fill="none" stroke="#7d9cc4" stroke-width="${1 + v * 3}" stroke-linecap="round"/>`).join('') : `<rect x="18" y="4" width="30" height="54" rx="2" fill="#efebe4"/><rect x="18" y="${58 - v * 54}" width="30" height="${v * 54}" rx="2" fill="#7d9cc4"/>`;
      return `<div class="scale3">${L.map(([n, v, t]) => `<div><svg viewBox="0 0 66 60" aria-hidden="true">${shape(v)}</svg><b>${n}</b><span>${t}</span></div>`).join('')}</div>`;
    }
    const c = CLOTH[key]; if (!c) return '';
    const [id, def] = pattern(c[0], c[1], c[2], 1.3), g = 'g' + uid;
    const P = K.pics['f/' + key];
    return `<div class="cloth">${P ? shot(P) : `<svg viewBox="0 0 96 96" aria-hidden="true"><defs>${def}<linearGradient id="${g}" x1="0" x2="1" y1="0" y2=".25"><stop offset="0" stop-color="#1a1816" stop-opacity=".16"/><stop offset=".22" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#1a1816" stop-opacity=".1"/><stop offset=".7" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#1a1816" stop-opacity=".2"/></linearGradient></defs><path d="M3 3H93V88q-8 7-15 2t-15 1-15-1-15 1-15-1-15-2z" fill="url(#${id})"/><path d="M3 3H93V88q-8 7-15 2t-15 1-15-1-15 1-15-1-15-2z" fill="url(#${g})"/></svg>`}${c[3] ? `<ul class="lv">${LV.map((n, i) => `<li><span>${n}</span><i role="img" aria-label="5점 중 ${c[3][i]}점" style="--v:${c[3][i]}"></i></li>`).join('')}</ul>` : ''}</div>`;
  }
  window.INFO = { art, pic, shot, pair, word, measure, mark, setMark, compare, wireCompare, cloth };
})();
