/* 로그인
   - 라이프 더 뮤즈 회원 계정(같은 서버)으로 로그인해요. 로그인 기록의 이름과 모양이 기존 사이트와 같아서, 같은 주소에 올리면 로그인이 이어져요.
   - 회원가입은 약관 동의가 필요해서 기존 사이트에서 해요. 비밀번호는 어디에도 저장하지 않아요.
   - key는 브라우저에 넣도록 만들어진 공개 키(publishable)예요. 서버를 바꾸면 url과 key를 같이 바꿔요. */
(() => {
  const SERVER = { url: 'https://xmtgnabcsdsjsrehhttt.supabase.co', key: 'sb_publishable_TXqmIxoIOQ5BchiD-Vj6Rg_rUYECdRx' };
  const SITE = 'https://home.lifethemuse.workers.dev/', TERMS = '2026-11-27'; // 기존 사이트의 이용약관 시행일. 약관을 고치면 같이 바꿔요
  const KEY = 'museon-session', TRIP = 'museon-oauth', SOCIAL = { kakao: ['카카오 로그인', 'kakao'], naver: ['네이버 로그인', 'custom:naver'], google: ['Google 계정으로 로그인', 'google'] };
  const $ = (s, r = document) => r.querySelector(s), box = $('#account'), button = $('#me');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const out = 'target="_blank" rel="noopener"', web = /^https?:$/.test(location.protocol);

  /* ---------- 로그인 기록 ---------- */
  const store = {
    get: (kind, k) => { try { return JSON.parse(window[kind].getItem(k)); } catch { return null; } },
    set: (kind, k, v) => { try { v === null ? window[kind].removeItem(k) : window[kind].setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 브라우저: 이번 화면에서만 기억해요 */ } }
  };
  const read = () => [store.get('localStorage', KEY), store.get('sessionStorage', KEY)].find(s => s?.server?.userId && s.server.refreshToken) || null;
  let now = read(), profile = null, settings = null, busy = null;
  const write = () => { store.set(now.keep ? 'localStorage' : 'sessionStorage', KEY, now); store.set(now.keep ? 'sessionStorage' : 'localStorage', KEY, null); };
  const tokens = s => ({ accessToken: s.access_token, refreshToken: s.refresh_token, expiresAt: s.expires_at || (Date.now() / 1000 | 0) + (s.expires_in || 3600), userId: s.user.id });
  function forget() { now = profile = null; for (const k of [KEY, TRIP, 'museon-signed-photos']) { store.set('localStorage', k, null); store.set('sessionStorage', k, null); } }

  /* ---------- 서버에 묻기 ---------- */
  const SAY = {
    invalid_credentials: '이메일 또는 비밀번호가 맞지 않아요.', invalid_grant: '이메일 또는 비밀번호가 맞지 않아요.',
    otp_expired: '인증번호가 맞지 않거나 시간이 지났어요. 다시 확인하거나 새로 받아 주세요.', same_password: '예전 비밀번호와 같아요. 다른 비밀번호로 정해 주세요.',
    weak_password: '비밀번호가 너무 쉬워요. 다른 비밀번호로 정해 주세요.', email_address_invalid: '이메일 주소가 맞는지 확인해 주세요.',
    insufficient_aal: '2단계 인증을 켠 계정이에요. 비밀번호는 기존 사이트에서 바꿔 주세요.', user_banned: '이용할 수 없는 계정이에요.',
    over_email_send_rate_limit: '메일은 1분에 한 번 보낼 수 있어요. 잠시 뒤에 다시 해 주세요.', 42501: '지금은 할 수 없어요. 이용이 제한된 계정이거나 볼 수 없는 코디예요.', 23503: '이미 지워진 코디예요.'
  };
  const fail = (code, status, text) => Object.assign(new Error(text), { code, status });
  async function send(path, { method, body, token, headers } = {}) {
    let r, d = null;
    try {
      r = await fetch(SERVER.url + path, { method: method || (body ? 'POST' : 'GET'), signal: AbortSignal.timeout(15000), body: body && JSON.stringify(body),
        headers: { apikey: SERVER.key, ...(token && { Authorization: 'Bearer ' + token }), ...(body && { 'Content-Type': 'application/json' }), ...headers } });
      const t = await r.text(); try { d = t ? JSON.parse(t) : null; } catch { /* JSON이 아닌 안내 글 */ }
    } catch { throw fail('network', 0, '서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.'); }
    if (r.ok) return d;
    const code = String(d?.error_code || d?.code || d?.error || r.status), text = d?.msg || d?.message || '';
    throw fail(code, r.status, /[가-힣]/.test(text) ? text : SAY[code] || (r.status === 429 ? '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.' : '처리하지 못했어요. 잠시 뒤에 다시 해 주세요.'));
  }
  // 새 토큰 받기 (1시간마다). 여러 요청과 여러 탭이 동시에 받지 않게 한 번만
  const refresh = () => busy ??= (async () => {
    const work = async () => {
      const s = read(); // 다른 탭이 먼저 받았으면 그걸 써요
      if (s?.server.userId === now.server.userId && s.server.expiresAt > now.server.expiresAt) { now = s; return; }
      const me = now, got = await send('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: me.server.refreshToken } });
      if (now === me) { now.server = tokens(got); write(); }
    };
    try { await (navigator.locks ? navigator.locks.request('muse-token', work) : work()); }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { forget(); paint(); toast('로그인이 끝났어요. 다시 로그인해 주세요.'); changed(); } throw e; }
  })().finally(() => { busy = null; });
  // 로그인했으면 내 토큰으로, 아니면 누구나 볼 수 있는 것만
  async function ask(path, body, more = {}) {
    if (!now) return send(path, { body, ...more });
    if (now.server.expiresAt - 60 < Date.now() / 1000) await refresh();
    if (!now) throw fail('expired', 401, '로그인이 끝났어요. 다시 로그인해 주세요.');
    try { return await send(path, { body, ...more, token: now.server.accessToken }); }
    catch (e) { if (e.status !== 401 || !now) throw e; await refresh(); return send(path, { body, ...more, token: now?.server.accessToken }); }
  }

  /* ---------- 알림 줄과 머리 버튼 ---------- */
  let hide;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => el.classList.remove('on'), 4200); }
  const changed = () => document.dispatchEvent(new Event('account'));
  const face = () => profile?.photo_path && !/^[a-z][a-z0-9+.-]*:|^\/|\.\./i.test(profile.photo_path) ? `<img src="${esc(`${SERVER.url}/storage/v1/object/public/photos/${profile.photo_path.split('/').map(encodeURIComponent).join('/')}`)}" alt="" width="28" height="28">` : `<i aria-hidden="true">${esc([...(profile?.nickname || '나')][0])}</i>`;
  const person = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.700-6 7.500-6s6.700 2 7.500 6"/></svg>';
  function paint() {
    button.innerHTML = now ? `${face()}<span>${esc(profile?.nickname || '내 계정')}</span>` : `${person}<span>로그인</span>`;
    button.classList.toggle('in', !!now); button.setAttribute('aria-label', now ? `내 계정 ${profile?.nickname || ''}` : '로그인');
  }

  /* ---------- 창 ---------- */
  const field = (name, label, attr) => `<label class="fd"><span>${label}</span><input name="${name}" ${attr} required></label>`;
  const newPass = 'type="password" autocomplete="new-password" minlength="8" maxlength="64"';
  const form = (title, sub, inner, go) => `<form novalidate><h2 tabindex="-1">${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${inner}<p class="err" role="alert"></p><button class="btn full" type="submit">${go}</button></form>`;
  function show(html, submit) {
    box.innerHTML = `<button class="x" type="button" data-close aria-label="닫기">✕</button>${html}`;
    if (!box.open) box.showModal();
    const f = $('form', box); if (!f) return;
    ($('input', f) || $('h2', f)).focus();
    f.oninput = () => { $('.err', f).textContent = ''; $('[aria-invalid]', f)?.removeAttribute('aria-invalid'); };
    f.onsubmit = async e => {
      e.preventDefault(); if (f.dataset.busy) return;
      const v = Object.fromEntries(new FormData(f)), b = $('[type=submit]', f);
      const bad = (t, name) => { $('.err', f).textContent = t; const i = name && f.elements[name]; if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } };
      f.dataset.busy = 1; b.disabled = true;
      try { await submit(v, bad, f); } catch (x) { bad(x.message); } finally { delete f.dataset.busy; b.disabled = false; }
    };
  }
  const isMail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
  const back = '<p class="alt"><button type="button" data-view="login">로그인으로 돌아가기</button></p>';

  function login(note = '') {
    if (window.PREVIEW) return show(`<h2>로그인</h2><p class="sub">이 미리보기 주소에서는 회원 서버에 연결할 수 없어 로그인할 수 없어요. 내 컴퓨터에 받은 사이트에서 로그인해 주세요.</p><a class="btn full" ${out} href="${SITE}">기존 사이트에서 로그인 ↗</a>`);
    show(form('로그인', esc(note) || '라이프 더 뮤즈 계정으로 들어와요.',
      field('email', '이메일', 'type="email" autocomplete="username" inputmode="email"') + field('password', '비밀번호', 'type="password" autocomplete="current-password"')
      + '<div class="row"><label class="ck"><input type="checkbox" name="keep"> 로그인 상태 유지</label><button type="button" data-view="find">비밀번호 찾기</button></div>', '로그인')
      + `<div class="social" hidden></div><p class="alt">아직 회원이 아니라면 <a ${out} href="${SITE}">회원가입 ↗</a><small>가입은 약관 동의가 있는 기존 사이트에서 하고, 여기로 돌아와 로그인하면 돼요.</small></p>`,
    async (v, bad, f) => {
      const email = v.email.trim(); if (!isMail(email)) return bad('이메일 주소를 확인해 주세요.', 'email'); if (!v.password) return bad('비밀번호를 적어 주세요.', 'password');
      try { await enter(await send('/auth/v1/token?grant_type=password', { body: { email, password: v.password } }), !!v.keep); }
      catch (e) {
        f.elements.password.value = '';
        if (e.code === 'email_not_confirmed') return code(email, 'signup', !!v.keep);
        bad(e.message, 'password');
      }
    });
    social();
  }
  // 켜 둔 소셜 로그인만. 인터넷 주소로 열었을 때만 다녀올 수 있어요
  async function social() {
    const el = $('.social', box); if (!el) return;
    if (!web) { el.hidden = false; el.innerHTML = '<p class="sub">카카오·네이버·구글 로그인은 사이트를 인터넷 주소에 올린 뒤에 쓸 수 있어요.</p>'; return; }
    const on = (await send('/auth/v1/settings').catch(() => null))?.external; if (!on || !el.isConnected) return;
    el.innerHTML = Object.entries(SOCIAL).filter(([k]) => k === 'naver' || on[k]).map(([k, [t]]) => `<button type="button" class="s-${k}" data-social="${k}">${k === 'google' ? '<img src="img/google.png" alt="" width="18" height="18">' : ''}${t}</button>`).join('');
    el.hidden = false;
  }
  const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function trip(k) {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48))), safe = !!crypto.subtle;
    const challenge = safe ? b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))) : verifier;
    store.set('sessionStorage', TRIP, { verifier, provider: k, intent: 'login', keep: !!$('[name=keep]', box)?.checked, uid: '', at: Date.now() });
    location.assign(`${SERVER.url}/auth/v1/authorize?${new URLSearchParams({ provider: SOCIAL[k][1], redirect_to: location.origin + location.pathname, code_challenge: challenge, code_challenge_method: safe ? 's256' : 'plain' })}`);
  }
  async function comeBack() { // 소셜 로그인에서 돌아왔을 때 (?code=…). 이 탭에서 시작한 것만 받아요
    const q = new URLSearchParams(location.search), saved = store.get('sessionStorage', TRIP); if (!web || !q.has('code') && !q.has('error')) return;
    store.set('sessionStorage', TRIP, null); history.replaceState(null, '', location.pathname + location.hash);
    if (q.has('error')) return login('로그인하지 못했어요. 다시 해 주세요.');
    if (!saved?.verifier || Date.now() - saved.at > 9e5) return login('로그인 시간이 지났어요. 처음부터 다시 해 주세요.');
    try { await enter(await send('/auth/v1/token?grant_type=pkce', { body: { auth_code: q.get('code'), code_verifier: saved.verifier } }), !!saved.keep, saved.provider); } catch { if (!now) login('로그인하지 못했어요. 처음부터 다시 해 주세요.'); }
  }

  // 메일로 받은 인증번호: signup 가입 인증, recovery 비밀번호 찾기
  function code(email, type, keep) {
    show(form('인증번호 입력', type === 'signup' ? `이메일 인증이 남았어요. ${esc(email)}(으)로 받은 6자리 번호를 넣어 주세요.` : `${esc(email)}(으)로 가입했다면 6자리 번호가 가요. 메일함과 스팸함을 확인해 주세요.`,
      field('code', '인증번호 6자리', 'inputmode="numeric" autocomplete="one-time-code" maxlength="8"'), '확인')
      + '<p class="alt"><button type="button" data-again>번호 다시 받기</button></p>' + back,
    async (v, bad) => {
      const token = v.code.replace(/\D/g, ''); if (token.length !== 6) return bad('숫자 6자리를 넣어 주세요.', 'code');
      const s = await send('/auth/v1/verify', { body: { type, email, token } });
      type === 'signup' ? await enter(s, keep) : fresh(s);
    });
    $('[data-again]', box).onclick = async e => {
      const b = e.target, err = $('.err', box); b.disabled = true;
      try { await send(type === 'signup' ? '/auth/v1/resend' : '/auth/v1/recover', { body: type === 'signup' ? { type, email } : { email } }); err.textContent = '번호를 다시 보냈어요.'; } catch (x) { err.textContent = x.message; }
      setTimeout(() => { b.disabled = false; }, 60000); // 메일은 1분에 한 번
    };
  }
  function find() {
    show(form('비밀번호 찾기', '가입한 이메일로 인증번호를 보내 드려요.', field('email', '이메일', 'type="email" autocomplete="username" inputmode="email"'), '인증번호 받기') + back, async (v, bad) => {
      const email = v.email.trim(); if (!isMail(email)) return bad('이메일 주소를 확인해 주세요.', 'email');
      await send('/auth/v1/recover', { body: { email } }); code(email, 'recovery');
    });
  }
  function fresh(s) {
    show(form('새 비밀번호', '8자 이상, 영문과 숫자를 함께 써 주세요.', field('a', '새 비밀번호', newPass) + field('b', '한 번 더', newPass), '비밀번호 바꾸기'), async (v, bad) => {
      if (v.a.length < 8 || v.a.length > 64 || !/[a-z]/i.test(v.a) || !/\d/.test(v.a)) return bad('8자 이상, 영문과 숫자를 함께 써 주세요.', 'a');
      if (v.a !== v.b) return bad('두 비밀번호가 서로 달라요.', 'b');
      await send('/auth/v1/user', { method: 'PUT', body: { password: v.a }, token: s.access_token });
      await enter(s, false, 'email', '비밀번호를 바꾸고 로그인했어요.');
      if (now) send('/auth/v1/logout?scope=others', { method: 'POST', token: now.server.accessToken }).catch(() => {}); // 다른 기기의 로그인은 끊어요
    });
  }

  /* ---------- 들어오기 · 나가기 ---------- */
  async function mine() {
    const id = now.server.userId;
    const [[p], [s]] = await Promise.all([ask(`/rest/v1/profiles?select=id,nickname,photo_path&id=eq.${id}`), ask(`/rest/v1/user_settings?select=terms_version,terms_agreed_at&user_id=eq.${id}`)]);
    profile = p || null; settings = s || null;
  }
  // 가입을 마치지 않았거나 바뀐 약관에 동의하지 않은 계정은 기존 사이트에서 먼저 동의해요
  const agreed = () => settings?.terms_agreed_at && settings.terms_version >= TERMS;
  function needTerms() {
    leave(true);
    show(`<h2>약관 동의가 필요해요</h2><p class="sub">가입을 마치지 않았거나 이용약관이 바뀌었어요. 기존 사이트에서 로그인해 동의한 뒤 다시 로그인해 주세요.</p><a class="btn full" ${out} href="${SITE}">동의하러 가기 ↗</a>${back}`);
  }
  async function enter(s, keep, provider = 'email', hello = '') {
    now = { email: s.user.email || '', provider, keep, since: new Date().toISOString(), server: tokens(s) };
    try { await mine(); } catch (e) { leave(true); throw e; }
    if (!agreed()) return needTerms();
    write(); paint(); box.close(); toast(hello || `${profile?.nickname || '회원'}님, 반가워요.`); changed();
  }
  function leave(quiet) {
    const t = now?.server.accessToken; forget(); paint();
    if (t) send('/auth/v1/logout?scope=local', { method: 'POST', token: t }).catch(() => {});
    if (!quiet) { box.close(); toast('로그아웃했어요.'); changed(); }
  }
  function account() {
    show(`<div class="mine">${face()}<div><h2>${esc(profile?.nickname || '내 계정')}</h2><p>${esc(now.email)}</p></div></div>
    <ul class="menu"><li><a href="#saved">담은 것</a></li><li><a ${out} href="${SITE}#profile">내 프로필 ↗</a></li><li><a ${out} href="${SITE}">코디 올리기 ↗</a></li><li><a ${out} href="${SITE}#settings">계정 설정 ↗</a></li></ul>
    <p class="sub">↗ 표시는 기존 사이트에서 열려요. 그쪽에서도 로그인이 필요할 수 있어요.</p><button class="btn full" type="button" data-out>로그아웃</button>`);
  }

  box.addEventListener('click', e => {
    const v = e.target.closest('[data-view]')?.dataset.view, s = e.target.closest('[data-social]');
    if (e.target === box || e.target.closest('[data-close],.menu a')) box.close();
    else if (v) ({ login, find })[v](); else if (s) trip(s.dataset.social); else if (e.target.closest('[data-out]')) leave();
  });
  box.addEventListener('close', () => { box.innerHTML = ''; }); // 적던 비밀번호를 남기지 않아요
  button.onclick = () => now ? account() : login();
  // 다른 탭에서 로그인·로그아웃하면 맞춰요
  addEventListener('storage', e => { if (e.key !== KEY) return; const s = read(); if (s?.server.userId === now?.server.userId) { if (s) now = s; return; } now = s; profile = null; if (now) mine().then(paint, () => {}); paint(); changed(); });

  window.ACCOUNT = { url: SERVER.url, ask, toast, id: () => now?.server.userId || '', need: note => { if (now) return false; login(note); return true; } };
  paint();
  if (now) mine().then(() => { if (!agreed()) { needTerms(); changed(); } else paint(); }, () => {});
  comeBack();
})();
