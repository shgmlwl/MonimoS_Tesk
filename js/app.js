/* =========================================================
   모니모 시니어 — 화면 흐름 · 접근성 · AI 음성 도우미
   화면은 피그마 기본형/고대비형 시안을 그대로 따라요.
   (시안에 없는 것: 처음 나이대 고르기 화면, AI 도우미 버튼)
========================================================= */
(function () {
'use strict';

/* ---------------- 아이콘 ---------------- */
function svg(d, w) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (w || 2.2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>'; }
var I = {
  back: svg('<path d="M15 18l-6-6 6-6"/>', 2.2),
  chev: svg('<path d="M9 18l6-6-6-6"/>', 2.2),
  spk: svg('<path d="M11 5 6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>', 2),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 2.4),
  chk: function (w) { return svg('<path d="M20 6 9 17l-5-5"/>', w || 2.6); },
  arrow: svg('<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>', 2.4),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', 2.4),
  cam: svg('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', 2),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>', 2),
  warn: svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17h.01"/>', 2),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 2),
  chevS: svg('<path d="M9 18l6-6-6-6"/>', 2.2).replace('<svg ', '<svg class="chev" ')
};
function LOGO() { return '<svg viewBox="12 20 96 90" aria-hidden="true" focusable="false"><path d="M22 100V66A18 18 0 0 1 58 66V100M58 100V50A20 20 0 0 1 98 50V100" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* ---------------- 데이터 (모두 예시) ---------------- */
function day0(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
var TODAY = day0(new Date());
function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return day0(x); }
var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
function md(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일'; }
function ymdDot(d) { return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
function diffDays(d) { return Math.round((TODAY - day0(d)) / 86400000); }
function relWord(d) { var n = diffDays(d); return n === 0 ? '오늘' : n === 1 ? '어제' : n === 2 ? '그저께' : WEEK[d.getDay()] + '요일'; }
function ro(w) { var c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return '로'; var j = (c - 0xAC00) % 28; return j && j !== 8 ? '으로' : '로'; }
function josa(w, a, b) { var c = w.charCodeAt(w.length - 1); if (c < 0xAC00 || c > 0xD7A3) return b; return (c - 0xAC00) % 28 ? a : b; }

var RECENT = { id: 'recent', name: '튼튼정형외과', addr: '서울 강남구 영동대로 173', meta: '지난달 방문' };
var HOSPITALS = ['튼튼정형외과', '바른내과의원', '맑은눈안과의원', '하얀이치과의원', '새봄한의원', '고운피부과의원', '튼튼소아청소년과'];
var DEPTS = ['내과', '정형외과', '치과', '안과', '한의원', '피부과', '기타'];
var REASONS = [{ v: '질병', d: '감기, 배탈, 통증 등' }, { v: '사고', d: '넘어짐, 부딪힘 등' }, { v: '검진', d: '건강검진, 정밀검사' }];
var BANK = { name: '신한은행', no: '****-1234', say: '신한은행, 끝자리 1234' };
var AGES = [{ v: 'a1', l: '20~40대', f: 'normal' }, { v: 'a2', l: '50대', f: 'large' }, { v: 'a3', l: '60대', f: 'large' }, { v: 'a4', l: '70대 이상', f: 'xlarge' }];
var FONT = { normal: '보통', large: '크게', xlarge: '아주 크게' };
var THEME = { 'default': '기본', hc: '고대비' };

/* ---------------- 상태 ---------------- */
function freshClaim() { return { consent: false, who: null, reason: null, dept: null, dateKind: null, date: null, hosp: null, photo: false, photoSkip: false, account: null }; }
var S = {
  view: 'age', age: null, font: 'normal', theme: 'default', voice: false, sr: false, curtain: false,
  ai: false, st: 0, cand: null, misses: 0, silent: 0,
  c: freshClaim(), draft: 0, done: null, claimNo: '', settingsBack: 'home', editing: false,
  week: null, shot: null, blurKind: 'blur', blurFrom: 's7', writing: false, listeningHosp: false
};

var device = document.getElementById('device'), scroller = document.getElementById('scroller'), scr = document.getElementById('screen');
var tabBtn = document.getElementById('aitab'), aiTip = document.getElementById('ai-tip'), aiScrim = document.getElementById('ai-scrim'), aiEl = document.getElementById('ai'), aiLog = document.getElementById('ai-log'), aiChips = document.getElementById('ai-chips');
var aiStatus = document.getElementById('ai-status'), micBtn = document.getElementById('mic'), micTxt = document.getElementById('mic-txt'), aiWarn = document.getElementById('ai-warn');
var live = document.getElementById('live'), capEl = document.getElementById('cap');

/* ---------------- 말하기 · 자막 ---------------- */
Voice.onCaption = function (src, text) {
  if (!capEl) return;
  var cls = src === '스크린리더' ? 'src-sr' : src === 'AI 도우미' ? 'src-ai' : src === '내 말' ? 'src-me' : '';
  capEl.innerHTML = '<span class="src ' + cls + '">' + esc(src) + '</span><p class="txt"></p>';
  capEl.querySelector('.txt').textContent = text;
};
function say(text, src, onEnd) { return Voice.speak(text, src, onEnd); }
function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 80); }
var toastT = null;
function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3500); }
/** 화면 밖으로 알려야 할 말 — AI가 켜져 있으면 AI가, 아니면 소리 안내·스크린리더가 */
function tell(msg) { announce(msg); if (S.ai) aiSay(msg); else if (S.voice || S.sr) say(msg, S.sr ? '스크린리더' : '소리 안내'); }

/* ---------------- 공통 조각 ---------------- */
var STEPS = 9;
var PILL = '<button class="pill" data-act="settings">보기·듣기 설정</button>';
function stepTop() { return '<div class="top"><button class="icon-btn" data-act="prev" aria-label="이전 화면">' + I.back + '</button><div class="top-r">' + PILL + '<button class="textbtn" data-act="exit">나가기</button></div></div>'; }
function prog(n) {
  return '<div class="prog"><div class="prog-row"><p class="n" aria-hidden="true"><b>' + n + '</b>/' + STEPS + '단계</p><p class="saved">' + I.chk(2.6) + '자동 저장됨</p></div>' +
    '<div class="bar" role="progressbar" aria-label="진행 단계" aria-valuemin="1" aria-valuemax="' + STEPS + '" aria-valuenow="' + n + '" aria-valuetext="' + STEPS + '단계 중 ' + n + '단계"><span style="width:' + (n / STEPS * 100) + '%"></span></div></div>';
}
function btn(kind, act, label, extra) { return '<button class="btn ' + kind + '" data-act="' + act + '"' + (extra || '') + '>' + label + '</button>'; }
function nav(label) { return '<div class="actions"><div class="row">' + btn('secondary prev', 'prev', '이전') + btn('primary', 'next', label || '다음') + '</div></div>'; }
function radio(name, id, value, label, checked, o) {
  o = o || {};
  var d = o.desc || o.meta;
  return '<label class="opt' + (o.left ? ' left' : '') + (o.cls ? ' ' + o.cls : '') + '" for="' + id + '"><input class="sr-only" type="radio" name="' + name + '" id="' + id + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + (d ? ' aria-describedby="' + id + '-d"' : '') + '>' +
    (o.left ? '' : '<span class="ck" aria-hidden="true">' + I.chk(3.4) + '</span>') +
    (o.lead || '') + '<span class="tx"><span class="t">' + label + '</span>' + (d ? '<span id="' + id + '-d">' + (o.desc ? '<span class="sub">' + o.desc + '</span>' : '') + (o.meta ? '<span class="meta">' + o.meta + '</span>' : '') + '</span>' : '') + '</span>' +
    (o.circle ? '<span class="circle" aria-hidden="true">' + I.chk(3) + '</span>' : '') + '</label>';
}
function fb(text) { return '<p class="fb' + (text ? '' : ' is-empty') + '" id="fb" role="status">' + I.chk(2.8) + '<span id="fb-t">' + (text ? esc(text) : '') + '</span></p>'; }
function setFb(text) { var f = document.getElementById('fb'); if (!f) return; document.getElementById('fb-t').textContent = text || ''; f.classList.toggle('is-empty', !text); }
function title(id, h, lead) { return '<h1 tabindex="-1"' + (id ? ' id="' + id + '"' : '') + '>' + h + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : ''); }

/* ---------------- 표시용 값 ---------------- */
function whoL() { return S.c.who === 'me' ? '나 (홍길동)' : S.c.who === 'family' ? '가족' : '-'; }
function hospL() { return (S.c.hosp ? S.c.hosp.name : '-') + ' · ' + (S.c.date ? md(S.c.date) : '-'); }
function docL() { return S.c.photo ? '영수증 사진 1장' : S.c.photoSkip ? '나중에 낼게요' : '없음'; }
function bankL() { return S.c.account === 'reg' ? BANK.name + ' ' + BANK.no : S.c.account === 'other' ? '다른 계좌' : '-'; }
function dateFb(d) { return md(d) + '(' + relWord(d) + ')'; }
function pickedFb(v) { return '‘' + v + '’' + josa(v, '을', '를') + ' 골랐어요'; }

/* =========================================================
   화면 (피그마 「정리본 v2」 · 9단계)
========================================================= */
var V = {};

/* --- 처음: 나이대 --- */
V.age = { title: '나이대 고르기', actions: true,
  html: function () {
    var a = AGES.filter(function (x) { return x.v === S.age; })[0];
    return '<div class="top"><span></span><div class="top-r">' + PILL + '</div></div>' + title('q-age', '나이대를 알려주세요', '보기 편한 글자 크기로 맞춰 드려요') +
      '<div class="stack"><fieldset aria-labelledby="q-age" id="fs"><div class="opts">' + AGES.map(function (x, i) { return radio('age', 'age-' + i, x.v, x.l, S.age === x.v); }).join('') + '</div></fieldset>' +
      fb(a ? '‘' + a.l + '’로 했어요. 글자는 ‘' + FONT[a.f] + '’예요' : '') + '</div>' +
      '<div class="spacer"></div><div class="actions">' + btn('primary', 'next', '다음') + '</div>';
  },
  say: function () { return '나이대를 알려주세요. 보기 편한 글자 크기로 맞춰 드려요. 20에서 40대, 50대, 60대, 70대 이상 중에 골라 주세요.'; }
};

/* --- 홈 --- */
V.home = { title: '홈', actions: false,
  html: function () {
    return '<div class="home-top"><span class="brand">' + LOGO() + '<span>모니모</span></span><button class="icon-btn" data-act="search" aria-label="검색">' + I.search + '</button></div>' +
      '<h1 class="sr-only" tabindex="-1">모니모 홈, 내 보험</h1>' +
      '<div class="home-panel"><div class="tabs" role="tablist" aria-label="홈 메뉴">' +
      ['홈', '내 보험', '도움받기'].map(function (l, i) { return '<button class="tab" role="tab" id="tab-' + i + '" aria-selected="' + (i === 1) + '" tabindex="' + (i === 1 ? 0 : -1) + '" data-act="tab" data-i="' + i + '">' + l + '</button>'; }).join('') + '</div>' +
      (S.draft ? '<div class="resume"><div><p class="t">작성하던 청구가 있어요</p><p class="d">' + S.draft + '단계까지 저장됨</p></div><button data-act="resume" aria-label="작성하던 청구 이어서 하기, ' + S.draft + '단계까지 저장됨">이어서 하기</button></div>' : '') +
      '<button class="big blue" data-act="claim"><span class="t">보험금<br>청구하기</span><span class="d">병원비를 돌려받아요</span><span class="go" aria-hidden="true">' + I.arrow + '</span></button>' +
      '<button class="big gray" data-act="status"><span class="t">내 청구<br>확인하기</span><span class="d">진행 상황을 봐요</span><span class="go" aria-hidden="true">' + I.arrow + '</span></button>' +
      '<button class="rowbtn" data-act="consult"><span>보험 상담 · 가입 안내</span>' + I.chev + '</button></div>';
  },
  say: function () { return '모니모 홈, 내 보험이에요. ' + (S.draft ? '작성하던 청구가 ' + S.draft + '단계까지 저장돼 있어요. ' : '') + '보험금 청구하기, 내 청구 확인하기, 보험 상담 가입 안내가 있어요.'; }
};

/* --- 청구 안내 --- */
V.intro = { title: '보험금 청구 안내', actions: true,
  html: function () {
    return '<div class="top"><button class="icon-btn" data-act="go-home" aria-label="뒤로">' + I.back + '</button><div class="top-r">' + PILL + '</div></div>' +
      title('', '보험금 청구,<br>이렇게 진행돼요') +
      '<div class="stack"><div class="info">' + I.clock + '<div><p class="t">5분 정도 걸려요</p><p class="d">시간 제한은 없어요. 쉬었다 해도 저장돼요.</p></div></div>' +
      '<h2 class="sec-label" data-rd>미리 준비해주세요</h2>' +
      '<ul class="prep card"><li><strong>병원 영수증</strong><span>진료비 계산서·영수증</span></li><li><strong>진료비 세부내역서</strong><span>n만원이 넘으면 필요해요</span></li><li><strong>보험금 받을 계좌</strong><span>등록된 계좌로 자동 입력돼요</span></li></ul></div>' +
      '<div class="spacer"></div><div class="actions">' +
      '<button class="setting-card voice-card" data-act="ai-start"><span class="badge" aria-hidden="true">' + I.mic + '</span><span class="sc-txt"><span class="sc-t">말로 답하면서 보험금을 청구할 수 있어요</span><span class="sc-d">AI 도우미가 하나씩 여쭤봐요</span></span>' + I.chev + '</button>' +
      btn('primary', 'start', '청구 시작하기') + '</div>';
  },
  say: function () { return '보험금 청구, 이렇게 진행돼요. 9단계이고 5분 정도 걸려요. 시간 제한은 없고, 쉬었다 해도 저장돼요. 미리 준비해 주세요. 병원 영수증, 진료비 세부내역서, 보험금 받을 계좌예요. 계좌는 등록된 계좌로 자동 입력돼요.'; }
};

/* --- 보기·듣기 설정 --- */
V.settings = { title: '보기·듣기 설정', actions: true,
  html: function () {
    var fromStart = S.settingsBack === 'intro' || S.settingsBack === 'home';
    return '<div class="top"><button class="icon-btn" data-act="settings-back" aria-label="뒤로">' + I.back + '</button><div class="top-r"><button class="textbtn" data-act="settings-back">나가기</button></div></div>' +
      title('', '보기·듣기 설정') +
      '<div class="stack"><fieldset><legend class="sec-label" style="margin:0 0 1.2rem">글자 크기</legend><div class="opts three">' +
      radio('font', 'f-n', 'normal', '보통', S.font === 'normal') + radio('font', 'f-l', 'large', '크게', S.font === 'large') + radio('font', 'f-x', 'xlarge', '아주 크게', S.font === 'xlarge') + '</div></fieldset>' +
      '<fieldset><legend class="sec-label" style="margin:1.2rem 0 1.2rem">화면 색</legend><div class="opts">' +
      radio('theme', 't-d', 'default', '기본', S.theme === 'default') + radio('theme', 't-h', 'hc', '고대비', S.theme === 'hc') + '</div></fieldset>' +
      '<fieldset aria-describedby="voice-d"><legend class="sec-label" style="margin:1.2rem 0 1.2rem">소리 안내</legend><div class="opts">' +
      radio('voice', 'v-off', 'off', '끄기', !S.voice) + radio('voice', 'v-on', 'on', '켜기', !!S.voice) + '</div></fieldset>' +
      '<p class="note" id="voice-d">소리 안내를 켜면 화면이 바뀔 때마다 내용을 읽어 드려요.<br>청구 중에도 위쪽 ‘보기·듣기 설정’에서 바꿀 수 있어요.</p></div>' +
      '<div class="spacer"></div><div class="actions">' + btn('primary', 'settings-done', fromStart ? '청구 시작하기' : '다 됐어요') + '</div>';
  },
  say: function () { return '보기 듣기 설정이에요. 글자 크기는 지금 ' + FONT[S.font] + ', 화면 색은 ' + THEME[S.theme] + '이에요. 글자 크기는 보통, 크게, 아주 크게가 있고, 화면 색은 기본과 고대비가 있어요. 고대비는 검정 바탕에 흰 글자로 또렷하게 보여요. 소리 안내는 지금 ' + (S.voice ? '켜져' : '꺼져') + ' 있어요. 켜면 화면이 바뀔 때마다 내용을 읽어 드려요.'; }
};

/* --- 1단계 동의: 동의 버튼이 먼저, 그 아래 체크 목록 --- */
V.s1 = { title: '1단계 동의', step: 1, actions: true,
  html: function () {
    return stepTop() + prog(1) + title('', '청구하려면 아래 내용에<br>동의가 필요해요') +
      '<div class="stack"><label class="consent" for="agree" id="consent"><input class="sr-only" type="checkbox" id="agree"' + (S.c.consent ? ' checked' : '') + '><span class="cbox">' + I.chk(3) + '</span><span>위 내용에 모두 동의합니다.</span></label>' +
      '<ul class="checks card"><li>' + I.chk(2.8) + '병원 기록을 보험금 심사에만 써요</li><li>' + I.chk(2.8) + '입력한 정보는 삼성화재만 봐요</li><li>' + I.chk(2.8) + '심사가 끝나면 안전하게 보관해요</li></ul>' +
      '<button class="link" data-act="details" aria-expanded="false" aria-controls="details">동의 항목 7개 자세히 보기</button>' +
      '<div id="details" class="details" hidden><ol><li>개인정보 수집·이용</li><li>건강 정보 처리</li><li>고유식별정보 처리</li><li>병원 진료 기록 확인</li><li>보험금 심사 목적 이용</li><li>심사 후 보관 기간</li><li>동의 철회 방법</li></ol></div></div>' +
      '<div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 1단계예요. 청구하려면 아래 내용에 동의가 필요해요. 병원 기록을 보험금 심사에만 써요. 입력한 정보는 삼성화재만 봐요. 심사가 끝나면 안전하게 보관해요.'; }
};

/* --- 2단계 누구 --- */
function whoDetail() {
  return S.c.who === 'me' ? '<div class="who-card card"><dl><div class="row-kv"><dt>이름</dt><dd>홍길동</dd></div><div class="row-kv"><dt>생년월일</dt><dd>1962.04.18</dd></div><div class="row-kv"><dt>연락처</dt><dd>010-1234-5678</dd></div></dl></div>' +
    '<p class="fb">' + I.chk(2.8) + '<span>정보가 맞으면 다음을 눌러주세요</span></p>' : '';
}
V.s2 = { title: '2단계 누구의 병원비', step: 2, actions: true,
  html: function () {
    return stepTop() + prog(2) + title('q2', '누구의 병원비인가요?') +
      '<div class="stack"><fieldset aria-labelledby="q2" id="fs"><div class="opts">' + radio('who', 'who-me', 'me', '나 (본인)', S.c.who === 'me') + radio('who', 'who-fam', 'family', '가족', S.c.who === 'family') + '</div></fieldset>' +
      '<div id="who-detail" class="stack" style="margin:0">' + whoDetail() + '</div></div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 2단계예요. 누구의 병원비인가요? 나, 본인과 가족 중에 골라 주세요.' + (S.c.who === 'me' ? ' 이름 홍길동, 생년월일 1962년 4월 18일, 연락처 010 1234 5678이에요. 정보가 맞으면 다음을 눌러주세요.' : ''); }
};

/* --- 3단계 이유 --- */
V.s3 = { title: '3단계 병원에 간 이유', step: 3, actions: true,
  html: function () {
    return stepTop() + prog(3) + title('q3', '왜 병원에 가셨나요?', '하나만 골라주세요') +
      '<div class="stack"><fieldset aria-labelledby="q3" id="fs"><div class="opts one">' + REASONS.map(function (r, i) { return radio('reason', 'rs-' + i, r.v, r.v, S.c.reason === r.v, { left: true, desc: r.d, circle: true }); }).join('') + '</div></fieldset>' +
      fb(S.c.reason ? pickedFb(S.c.reason) : '') + '</div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 3단계예요. 왜 병원에 가셨나요? 하나만 골라주세요. 질병, 감기 배탈 통증 등. 사고, 넘어짐 부딪힘 등. 검진, 건강검진 정밀검사.'; }
};

/* --- 4단계 진료과 --- */
V.s4 = { title: '4단계 진료 과목', step: 4, actions: true,
  html: function () {
    return stepTop() + prog(4) + title('q4', '어떤 진료를 받으셨나요?', '영수증 맨 위에 적혀 있어요') +
      '<div class="stack"><fieldset aria-labelledby="q4" id="fs"><div class="opts">' + DEPTS.map(function (d, i) { return radio('dept', 'dp-' + i, d, d, S.c.dept === d); }).join('') + '</div></fieldset>' +
      fb(S.c.dept ? pickedFb(S.c.dept) : '') + '</div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 4단계예요. 어떤 진료를 받으셨나요? 영수증 맨 위에 적혀 있어요. 내과, 정형외과, 치과, 안과, 한의원, 피부과, 기타 중에 골라 주세요.'; }
};

/* --- 5단계 날짜 --- */
function weekOf(d) { return addDays(d, -d.getDay()); }
function dayBtn(d, i) {
  var sel = S.c.date && +S.c.date === +d;
  return '<button class="day' + (+d === +TODAY ? ' today' : '') + '" id="day-' + i + '" data-act="pick-day" data-t="' + (+d) + '" aria-pressed="' + !!sel + '" aria-label="' + md(d) + ' ' + WEEK[d.getDay()] + '요일' + (+d === +TODAY ? ', 오늘' : '') + '"' + (d > TODAY ? ' disabled' : '') + '>' + d.getDate() + '</button>';
}
/* 달력: 평소엔 한 주, ‘다른 날’을 고르면 한 달 전체. 양옆 화살표로 이전·다음 주(달)로 넘겨요 */
function calHtml() {
  var month = S.calMode === 'month', h = '', label, canNext, prevL, nextL;
  if (month) {
    var m0 = S.month || new Date((S.c.date || TODAY).getFullYear(), (S.c.date || TODAY).getMonth(), 1);
    S.month = m0;
    var days = new Date(m0.getFullYear(), m0.getMonth() + 1, 0).getDate();
    for (var b = 0; b < m0.getDay(); b++) h += '<span class="blank" aria-hidden="true"></span>';
    for (var i = 0; i < days; i++) h += dayBtn(new Date(m0.getFullYear(), m0.getMonth(), i + 1), i);
    label = m0.getFullYear() + '년 ' + (m0.getMonth() + 1) + '월';
    canNext = new Date(m0.getFullYear(), m0.getMonth() + 1, 1) <= TODAY;
    prevL = '이전 달'; nextL = '다음 달';
  } else {
    var ws = S.week || weekOf(S.c.date || TODAY), mid = addDays(ws, 3);
    for (var j = 0; j < 7; j++) h += dayBtn(addDays(ws, j), j);
    label = mid.getFullYear() + '년 ' + (mid.getMonth() + 1) + '월';
    canNext = addDays(ws, 7) <= TODAY;
    prevL = '이전 주'; nextL = '다음 주';
  }
  return '<div class="cal-head"><button class="cal-nav" data-act="cal-prev" aria-label="' + prevL + ' 보기">' + I.back + '</button>' +
    '<p class="cal-m" id="cal-m" aria-live="polite">' + label + '</p>' +
    '<button class="cal-nav" data-act="cal-next" aria-label="' + nextL + ' 보기"' + (canNext ? '' : ' disabled') + '>' + I.chev + '</button></div>' +
    '<div class="cal-grid' + (month ? ' month' : '') + '" id="cal-grid" role="group" aria-labelledby="cal-m" aria-describedby="cal-help">' + WEEK.map(function (w) { return '<span class="dw" aria-hidden="true">' + w + '</span>'; }).join('') + h + '</div>' +
    (month ? '' : '<button class="cal-more" data-act="cal-month">달력 전체 보기</button>') +
    '<span class="sr-only" id="cal-help">양옆 화살표 버튼이나 옆으로 밀기로 ' + (month ? '다른 달' : '다른 주') + '을 볼 수 있어요.</span>';
}
function shiftMonth(n) {
  var m0 = S.month || new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), nm = new Date(m0.getFullYear(), m0.getMonth() + n, 1);
  if (nm > TODAY) return;
  S.month = nm; document.getElementById('cal').innerHTML = calHtml();
  announce(nm.getFullYear() + '년 ' + (nm.getMonth() + 1) + '월 달력이에요');
}
function shiftCal(n) { if (S.calMode === 'month') shiftMonth(n); else shiftWeek(n); }
document.addEventListener('click', function (e) {
  var l = e.target.closest && e.target.closest('label[for=dk-3]');
  if (l && S.view === 's5' && S.c.dateKind === 'other' && S.calMode !== 'month') openMonth();
});
function openMonth(focusSel) {
  S.calMode = 'month'; var base = S.c.date || TODAY; S.month = new Date(base.getFullYear(), base.getMonth(), 1);
  document.getElementById('cal').innerHTML = calHtml();
  var f = document.querySelector(focusSel || '.day[aria-pressed=true]') || document.querySelector('.day.today'); if (f) f.focus({ preventScroll: true });
}
V.s5 = { title: '5단계 진료 날짜', step: 5, actions: true,
  html: function () {
    var k = S.c.dateKind; if (!S.calMode) S.calMode = k === 'other' ? 'month' : 'week';
    return stepTop() + prog(5) + title('q5', '언제 병원에 가셨나요?') +
      '<div class="stack"><fieldset aria-labelledby="q5" id="fs"><div class="opts">' + radio('dk', 'dk-0', 'today', '오늘', k === 'today') + radio('dk', 'dk-1', 'yday', '어제', k === 'yday') + radio('dk', 'dk-2', '2day', '그저께', k === '2day') + radio('dk', 'dk-3', 'other', '다른 날', k === 'other') + '</div></fieldset>' +
      '<div class="cal card" id="cal">' + calHtml() + '</div>' +
      fb(S.c.date ? '‘' + dateFb(S.c.date) + '’로 했어요' : '') + '</div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 5단계예요. 언제 병원에 가셨나요? 오늘, 어제, 그저께, 다른 날 중에 골라 주세요. 다른 날은 아래 달력에서 날짜를 눌러 주세요.'; }
};
function setDate(d, kind) {
  d = day0(d);
  S.c.date = d; S.c.dateKind = kind || (diffDays(d) === 0 ? 'today' : diffDays(d) === 1 ? 'yday' : diffDays(d) === 2 ? '2day' : 'other');
  S.week = weekOf(d); S.month = new Date(d.getFullYear(), d.getMonth(), 1);
  if (S.view === 's5') {
    scr.querySelectorAll('input[name=dk]').forEach(function (r) { r.checked = r.value === S.c.dateKind; });
    document.getElementById('cal').innerHTML = calHtml();
    setFb('‘' + dateFb(d) + '’로 했어요');
  }
}
function shiftWeek(n) {
  var ws = S.week || weekOf(S.c.date || TODAY), nw = addDays(ws, n * 7);
  if (nw > TODAY) return;
  S.week = nw; document.getElementById('cal').innerHTML = calHtml();
  announce(document.getElementById('cal-m').textContent + ', ' + md(nw) + '부터 ' + md(addDays(nw, 6)) + '까지');
}

/* --- 6단계 병원 --- */
V.s6 = { title: '6단계 병원', step: 6, actions: true,
  html: function () {
    var h = S.c.hosp, custom = h && h.id !== 'recent';
    var metaOf = { photo: '영수증에서 찾았어요', voice: '말씀하신 병원', write: '직접 쓴 병원' };
    return stepTop() + prog(6) + title('q6', '어느 병원에 가셨나요?', '최근에 간 병원') +
      '<div class="stack"><fieldset aria-labelledby="q6" id="fs"><div class="opts one">' +
      (custom ? radio('hosp', 'hp-c', 'custom', esc(h.name), true, { left: true, desc: h.addr ? esc(h.addr) : '', meta: metaOf[h.src], circle: true }) : '') +
      radio('hosp', 'hp-r', 'recent', RECENT.name, !!h && h.id === 'recent', { left: true, desc: RECENT.addr, meta: RECENT.meta, circle: true }) +
      '</div></fieldset>' +
      '<h2 class="sec-label" data-rd>다른 병원이면 편한 방법을 고르세요</h2>' +
      '<div class="methods"><button class="method" data-act="go-cam">' + I.cam + '<span>영수증 사진 찍기</span>' + I.chevS + '</button>' +
      '<button class="method" id="m-speak" data-act="speak-hosp">' + I.mic + '<span id="m-speak-t">병원 이름 말하기</span>' + I.chevS + '</button>' +
      (S.writing ? '<div class="method">' + I.search + '<label class="sr-only" for="h-in">병원 이름 쓰기</label><input id="h-in" list="h-list" placeholder="병원 이름 쓰기" enterkeyhint="done" autocomplete="off"><button class="go-btn" data-act="write-ok">확인</button></div><datalist id="h-list">' + HOSPITALS.map(function (x) { return '<option value="' + x + '">'; }).join('') + '</datalist>'
        : '<button class="method" data-act="write-hosp">' + I.search + '<span>병원 이름 쓰기</span>' + I.chevS + '</button>') +
      '</div></div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 6단계예요. 어느 병원에 가셨나요? 최근에 간 병원은 튼튼정형외과, 서울 강남구 영동대로 173이에요. 다른 병원이면 영수증 사진 찍기, 병원 이름 말하기, 병원 이름 쓰기 중에 편한 방법을 고르세요.'; }
};
function camBox(withShot) {
  return '<div class="cam-box' + (withShot ? ' has-shot' : '') + '" id="cam-box">' + (withShot ? '<img class="shot" src="' + S.shot + '" alt="찍은 영수증 사진">' : '<video id="cam-video" aria-hidden="true" playsinline muted></video>') +
    '<div class="cam-guide" aria-hidden="true"></div><p class="cam-msg" id="cam-msg" role="status">' + (withShot ? '영수증 사진이 들어갔어요' : '') + '</p></div>';
}
function camActions() {
  return '<div class="actions">' + btn('primary', 'shoot', '사진 찍기', ' id="shoot"') +
    '<div class="row">' + btn('secondary prev', 'prev', '이전') + '<label class="btn outline filebtn" for="album">앨범에서 고르기<input class="sr-only" type="file" id="album" accept="image/*"></label></div></div>';
}
/* 병원을 영수증으로 찾기 (6단계 안의 카메라) */
V.s6cam = { title: '6단계 영수증으로 병원 찾기', step: 6, actions: true, cam: true,
  html: function () {
    return stepTop() + prog(6) + title('', '영수증으로 병원을 찾을게요', '병원 이름이 보이게 영수증을 찍어 주세요') +
      '<div class="stack">' + camBox(false) + '<p class="tip">' + I.warn + '카메라가 안 되면 ‘앨범에서 고르기’를 써 주세요</p></div>' + camActions();
  },
  say: function () { return '영수증으로 병원을 찾을게요. 병원 이름이 보이게, 밝은 곳에서 흔들리지 않게 찍어 주세요.'; }
};

/* --- 7단계 서류: 병원 영수증 찍기 --- */
V.s7 = { title: '7단계 병원 영수증', step: 7, actions: true, cam: true,
  html: function () {
    var has = S.c.photo && S.shot;
    return stepTop() + prog(7) + title('', '병원 영수증을 찍어주세요', has ? '이 사진으로 낼게요. 흐리면 다시 찍어 주세요' : '네모 안에 영수증 전체가 들어오게 찍어 주세요') +
      '<div class="stack">' + camBox(has) +
      (has ? '' : '<p class="tip">' + I.warn + '카메라가 안 되면 ‘앨범에서 고르기’를 써 주세요</p><button class="link" data-act="skip-photo">영수증이 없어요 · 나중에 낼게요</button>') + '</div>' +
      (has ? '<div class="actions">' + btn('outline', 'retake', '다시 찍기') + '<div class="row">' + btn('secondary prev', 'prev', '이전') + btn('primary', 'next', '다음') + '</div></div>' : camActions());
  },
  say: function () { return S.c.photo ? '9단계 중 7단계예요. 영수증 사진이 들어갔어요. 맞으면 다음을, 흐리면 다시 찍기를 눌러 주세요.' : '9단계 중 7단계예요. 병원 영수증을 찍어 주세요. 영수증 전체가 네모 안에 들어오게, 밝은 곳에서 흔들리지 않게 찍어 주세요.'; }
};

/* --- 사진이 흐려요 (6단계 카메라·7단계 서류 공통) --- */
V.blur = { title: '사진이 흐려요', actions: true,
  get step() { return S.blurFrom === 's6cam' ? 6 : 7; },
  html: function () {
    var n = this.step;
    return stepTop() + prog(n) + title('', S.blurKind === 'dark' ? '사진이 너무 어두워요' : '사진이 조금 흐려요') +
      '<div class="stack"><div class="blur-box" aria-hidden="true"><div class="paper">' + (S.shot ? '<img src="' + S.shot + '" alt="">' : '<div class="fake"><i></i><i style="width:80%"></i><i></i><i style="width:60%"></i><i style="width:85%"></i></div>') + '</div></div>' +
      '<p class="fb danger" role="alert">' + I.warn + '<span>글자를 읽을 수 없어요. 지금까지 쓴 내용은 그대로 있어요.</span></p>' +
      '<div><h2 class="tips-t" data-rd>이렇게 다시 찍어보세요</h2><ol class="tips"><li>밝은 곳에 영수증을 놓아요</li><li>휴대폰을 흔들리지 않게 잡아요</li></ol></div></div>' +
      '<div class="spacer"></div><div class="actions">' + btn('primary', 'blur-retake', '다시 찍기') + btn('outline', 'blur-skip', S.blurFrom === 's6cam' ? '병원 이름 직접 쓰기' : '사진 없이 다음으로') + '</div>';
  },
  say: function () { return (S.blurKind === 'dark' ? '사진이 너무 어두워요.' : '사진이 조금 흐려요.') + ' 글자를 읽을 수 없어요. 지금까지 쓴 내용은 그대로 있어요. 밝은 곳에 영수증을 놓고, 휴대폰을 흔들리지 않게 잡고 다시 찍어보세요.'; }
};

/* --- 8단계 계좌 --- */
V.s8 = { title: '8단계 받을 계좌', step: 8, actions: true,
  html: function () {
    var a = S.c.account;
    return stepTop() + prog(8) + title('q8', '보험금을 어디로 받으실까요?') +
      '<div class="stack"><fieldset aria-labelledby="q8" id="fs"><div class="opts one">' +
      radio('acc', 'ac-0', 'reg', BANK.name + ' ' + BANK.no, a === 'reg', { left: true, desc: '지난번에도 이 계좌로 받았어요', circle: true, lead: '<span class="bankic" aria-hidden="true">신</span>' }) +
      radio('acc', 'ac-1', 'other', '다른 계좌로 받기', a === 'other', { left: true, lead: '<span class="plusic" aria-hidden="true">' + I.plus + '</span>', circle: true }) +
      '</div></fieldset>' + fb(a === 'reg' ? '‘' + BANK.name + ' ' + BANK.no + '’로 받아요' : a === 'other' ? '‘다른 계좌’로 받아요' : '') +
      '</div><div class="spacer"></div>' + nav();
  },
  say: function () { return '9단계 중 8단계예요. 보험금을 어디로 받으실까요? 지난번에 받은 ' + BANK.say + ' 계좌와, 다른 계좌로 받기 중에 골라 주세요.'; }
};

/* --- 9단계 확인 --- */
function sumRow(k, v, to) { return '<div class="srow"><div><p class="k">' + k + '</p><p class="v">' + esc(v) + '</p></div><button class="edit" data-act="edit" data-to="' + to + '" aria-label="' + k + ', ' + esc(v) + ', 수정">수정</button></div>'; }
V.s9 = { title: '9단계 확인', step: 9, actions: true,
  html: function () {
    return stepTop() + prog(9) + title('', '이대로 청구할까요?') +
      '<div class="sum">' + sumRow('누구', whoL(), 's2') + sumRow('이유', (S.c.reason || '-') + ' · ' + (S.c.dept || '-'), 's3') + sumRow('병원 · 날짜', hospL(), 's6') + sumRow('서류', docL(), 's7') + sumRow('받을 계좌', bankL(), 's8') + '</div>' +
      '<div class="spacer"></div>' + nav('청구하기');
  },
  say: function () { return '9단계 중 9단계예요. 이대로 청구할까요? 누구, ' + (S.c.who === 'me' ? '나, 홍길동' : '가족') + '. 이유, ' + S.c.reason + ', ' + S.c.dept + '. 병원과 날짜, ' + (S.c.hosp ? S.c.hosp.name : '') + ', ' + (S.c.date ? md(S.c.date) : '') + '. 서류, ' + docL() + '. 받을 계좌, ' + (S.c.account === 'reg' ? BANK.say : '다른 계좌') + '. 맞으면 청구하기를 눌러 주세요.'; }
};

/* --- 접수 완료 --- */
V.done = { title: '접수 완료', actions: true,
  html: function () {
    var d = S.done;
    return '<div class="close-top"><button class="textbtn" data-act="go-home">닫기</button></div>' +
      '<div class="done-hero"><div class="done-ic" aria-hidden="true">' + I.chk(2.8) + '</div><h1 tabindex="-1">청구가 접수됐어요</h1><span class="chipno">접수번호 ' + S.claimNo + '</span>' +
      '<p class="done-desc">지금 더 하실 일은 없어요.<br>서류가 더 필요하면 문자로 알려드려요.</p></div>' +
      '<h2 class="where" data-rd>지금 어디까지 왔나요</h2>' +
      '<ol class="timeline"><li class="done"><span class="tl-dot" aria-hidden="true">' + I.chk(3.2) + '</span><div><p class="tl-t">접수완료<span class="sr-only">, 완료</span></p><p class="tl-d">' + ymdDot(d.at) + '</p></div></li>' +
      '<li><span class="tl-dot" aria-hidden="true">' + I.chk(3.2) + '</span><div><p class="tl-t">서류확인<span class="sr-only">, 다음 단계</span></p><p class="tl-d">2~3일 소요</p></div></li>' +
      '<li><span class="tl-dot" aria-hidden="true">' + I.chk(3.2) + '</span><div><p class="tl-t">보험금 입금<span class="sr-only">, 남음</span></p></div></li></ol>' +
      '<div class="spacer"></div><div class="actions">' + btn('outline', 'sms', '접수 내용 문자로 받기') + btn('primary', 'go-home', '홈으로') + '</div>';
  },
  say: function () { return '청구가 접수됐어요. 접수번호 ' + S.claimNo.replace(/-/g, ', ') + '. 지금 더 하실 일은 없어요. 서류가 더 필요하면 문자로 알려드려요. 지금은 접수완료 단계이고, 다음 서류확인은 2에서 3일 걸려요.'; }
};

/* =========================================================
   이동 · 렌더
========================================================= */
var ORDER = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'];
var PREV = { age: 'age', intro: 'home', s1: 'intro', s2: 's1', s3: 's2', s4: 's3', s5: 's4', s6: 's5', s7: 's6', s8: 's7', s9: 's8', s6cam: 's6', done: 'home' };
function prevOf(v) { return v === 'blur' ? S.blurFrom : PREV[v]; }

function go(v, opt) {
  opt = opt || {};
  if (v === 'settings' && S.view !== 'settings') S.settingsBack = S.view;
  if (v !== 's6') S.writing = false;
  S.view = v; render(opt);
}
/** ‘말로 하기’ 버튼: 청구 1~9단계에서는 처음부터 보이고, AI를 한 번이라도 열었다면 어느 화면에서든 남아 다시 부를 수 있어요. 청구 안내 화면은 같은 기능의 ‘말로 답하면서…’ 버튼이 대신해요 (카메라 화면·AI 창이 열렸을 때도 숨김) */
function syncTab() {
  var v = V[S.view], on = !v.cam && S.view !== 'intro' && (!!v.step || S.aiUsed); device.classList.toggle('has-tab', on); tabBtn.hidden = S.ai || !on; placeTab();
  // 처음 한 번만: 버튼이 가리면 치울 수 있다고 알려줘요
  if (!tabBtn.hidden && !S.tabTucked && !S.tuckHinted) { S.tuckHinted = true; setTimeout(function () { showTip('화면을 가리면 오른쪽 ‘›’를 눌러 옆으로 치울 수 있어요', 3600); }, 700); }
}
/** 기본 자리: 화면 아래쪽 버튼들 바로 위 (아래 버튼이 없는 홈은 맨 아래). 사용자가 끌어서 옮겼다면 그 자리를 지켜요 */
function placeTab() {
  if (tabBtn.hidden) return;
  var d = device.getBoundingClientRect(), a = scr.querySelector('.view .actions'), h = tabBtn.offsetHeight, t;
  if (a) { var r = a.getBoundingClientRect(); t = Math.min(r.top, d.bottom - a.offsetHeight) - d.top - h + 2; }
  else t = device.clientHeight - h - 18;
  device.style.setProperty('--tab-auto', Math.max(60, t) + 'px');
}
window.addEventListener('resize', function () { setTimeout(placeTab, 0); });
function render(opt) {
  opt = opt || {};
  if (!V[S.view].cam) Cam.close();
  if (S.listeningHosp) { Voice.stopListen(true); S.listeningHosp = false; }
  var v = V[S.view];
  scr.innerHTML = '<div class="view ' + S.view + (v.cam ? ' cam' : '') + '">' + v.html() + '</div>';
  device.classList.toggle('no-actions', !v.actions);
  syncTab();
  document.title = v.title + ' — 모니모';
  scroller.scrollTop = 0;
  S.st = 0; S.cand = null; S.misses = 0;
  var f = opt.focus ? scr.querySelector(opt.focus) : scr.querySelector('h1');
  if (f) f.focus({ preventScroll: true });
  if (v.step) announce(STEPS + '단계 중 ' + v.step + '단계');
  if (v.cam && !(S.view === 's7' && S.c.photo)) startCam();
  if (S.view === 's5') bindSwipe();
  if (S.ai) { if (!opt.keepAi) aiIntro(); }
  else if (S.voice && !opt.quiet) say(v.say(), '소리 안내');
}
function ensureVisible(el) {
  if (!el || !scroller.contains(el) || el.closest('.actions')) return;
  var er = el.getBoundingClientRect(), limit = scroller.getBoundingClientRect().bottom;
  var a = scr.querySelector('.view > .actions'); if (a) limit = Math.min(limit, a.getBoundingClientRect().top);
  if (er.bottom > limit - 8) scroller.scrollTop += er.bottom - (limit - 8);
}
scroller.addEventListener('focusin', function (e) { ensureVisible(e.target.closest('label') || e.target); });

/** 시안에 없는 오류 문구 대신: 해당 칸을 살짝 흔들고, 소리·스크린리더로 알려요 */
function nudge(msg, focusSel) {
  var box = document.getElementById('fs') || document.getElementById('consent');
  if (box) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); }
  var f = focusSel && scr.querySelector(focusSel); if (f) f.focus();
  tell(msg);
  return false;
}
function validate() {
  var v = S.view, c = S.c;
  if (v === 'age' && !S.age) return nudge('나이대를 하나 골라 주세요.', '#age-0');
  if (v === 's1' && !c.consent) return nudge('‘위 내용에 모두 동의합니다’를 먼저 눌러 주세요.', '#agree');
  if (v === 's2' && !c.who) return nudge('본인인지 가족인지 먼저 골라 주세요.', '#who-me');
  if (v === 's3' && !c.reason) return nudge('병원에 간 이유를 하나 골라 주세요.', '#rs-0');
  if (v === 's4' && !c.dept) return nudge('받으신 진료를 골라 주세요.', '#dp-0');
  if (v === 's5' && !c.date) return nudge(c.dateKind === 'other' ? '달력에서 날짜를 눌러 주세요.' : '병원에 간 날을 골라 주세요.', c.dateKind === 'other' ? '.day:not([disabled])' : '#dk-0');
  if (v === 's7' && !c.photo && !c.photoSkip) return nudge('영수증 사진을 찍거나 앨범에서 골라 주세요. 영수증이 없으면 ‘나중에 낼게요’를 눌러 주세요.', '#shoot');
  if (v === 's8' && !c.account) return nudge('보험금 받을 계좌를 골라 주세요.', '#ac-0');
  if (v === 's6' && !c.hosp) return nudge('병원을 골라 주세요. 최근에 간 병원을 누르거나, 사진·말·글자로 찾을 수 있어요.', '#hp-r');
  return true;
}
function next() {
  var v = S.view;
  if (!validate()) return false;
  if (v === 'age') return go('home'), true;
  if (v === 's9') return submit(), true;
  var i = ORDER.indexOf(v);
  if (i > -1) {
    S.draft = Math.max(S.draft, i + 1);
    if (S.editing) { S.editing = false; go('s9'); return true; }
    go(ORDER[i + 1]); return true;
  }
  return false;
}
function submit() {
  var r = function () { return String(Math.floor(1000 + Math.random() * 9000)); };
  S.claimNo = r() + '-' + r() + '-' + r();
  S.done = { at: new Date() }; S.draft = 0; go('done');
}
function setAge(v) {
  S.age = v; var a = AGES.filter(function (x) { return x.v === v; })[0];
  setFont(a.f, true); setFb('‘' + a.l + '’로 했어요. 글자는 ‘' + FONT[a.f] + '’예요');
}
var FONTPX = { normal: 10, large: 11.5, xlarge: 13 };
/** 시안(360×780) 비율 그대로 화면에 맞추기 — 작은 휴대폰에서도 스크롤 없이 다 보이게 */
function fit() {
  var w = device.clientWidth, h = device.clientHeight;
  var k = Math.max(0.75, Math.min(w / 360, h / 780, 1.15));
  document.documentElement.style.fontSize = (10 * k).toFixed(2) + 'px';
}
window.addEventListener('resize', fit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
function setFont(v, quiet) {
  S.font = v; document.documentElement.setAttribute('data-font', v); fit();
  scr.querySelectorAll('input[name=font]').forEach(function (r) { r.checked = r.value === v; });
  setTimeout(placeTab, 0);
  var m = '글자 크기를 ' + FONT[v] + '로 바꿨어요.'; if (!quiet) announce(m); return m;
}
function setTheme(v, quiet) {
  S.theme = v; document.documentElement.setAttribute('data-theme', v);
  var mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.content = v === 'hc' ? '#000000' : '#FFFFFF';
  scr.querySelectorAll('input[name=theme]').forEach(function (r) { r.checked = r.value === v; });
  var m = '화면 색을 ' + THEME[v] + '로 바꿨어요.'; if (!quiet) announce(m); return m;
}
function setVoice(on, quiet) {
  S.voice = !!on; Voice.unlock(); syncEx();
  scr.querySelectorAll('input[name=voice]').forEach(function (r) { r.checked = (r.value === 'on') === S.voice; });
  var m = S.voice ? '소리 안내를 켰어요. 화면이 바뀔 때마다 읽어 드려요.' : '소리 안내를 껐어요.';
  if (!S.voice) Voice.stopSpeak();
  if (!quiet) { announce(m); if (S.voice && !S.ai) say(m, '소리 안내'); }
  return m;
}
function flash(el) { if (!el) return; var lab = el.closest('label') || el; lab.classList.remove('flash'); void lab.offsetWidth; lab.classList.add('flash'); }
function pick(name, val) { var r = scr.querySelector('input[name=' + name + '][value="' + val + '"]'); if (r) { r.checked = true; flash(r); r.dispatchEvent(new Event('change', { bubbles: true })); } }
function reset() {
  Voice.stopSpeak(); Voice.stopListen(true); if (S.ai) aiClose(true); Cam.close();
  S.view = 'age'; S.age = null; S.voice = false; S.aiUsed = false; S.tuckHinted = false; setTucked(false, true); S.c = freshClaim(); S.draft = 0; S.done = null; S.editing = false; S.shot = null;
  setFont('normal', true); setTheme('default', true); syncEx(); render();
}

/* ---------------- 5단계: 달력 밀기 ---------------- */
function bindSwipe() {
  var g = document.getElementById('cal'), x0 = null;
  if (!g) return;
  g.addEventListener('pointerdown', function (e) { x0 = e.clientX; });
  g.addEventListener('pointerup', function (e) { if (x0 === null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) shiftCal(dx > 0 ? -1 : 1); });
}

/* ---------------- 6단계: 병원 ---------------- */
function pickHospital(name, src, addr) {
  var r = name === RECENT.name;
  S.c.hosp = r ? RECENT : { id: 'custom', name: name, addr: addr || '', src: src };
  if (src !== 'photo') S.c.photo = false;
}
function afterHospital(msg) {
  S.writing = false;
  render({ quiet: true, focus: S.c.hosp.id === 'recent' ? '#hp-r' : '#hp-c', keepAi: true });
  tell(msg || '‘' + S.c.hosp.name + '’로 했어요. 맞으면 다음을 눌러 주세요.');
}
function cleanName(t) { return t.replace(/[.,!?]/g, '').replace(/\s*(이에요|예요|입니다|이요|요|에 갔어요|갔어요|다녀왔어요|에서|이야|야)$/g, '').replace(/\s+/g, '').trim(); }
function bestHospital(t) {
  var n = t.replace(/\s/g, '');
  return HOSPITALS.filter(function (h) { var core = h.replace(/(의원|병원)$/, ''); return n.indexOf(core) > -1 || (n.length >= 2 && core.indexOf(n) > -1); })[0] || null;
}
function speakHospital() {
  if (S.ai) { S.st = 'name'; aiSay('병원 이름을 말씀해 주세요.'); renderChips(); return; }
  var btn = document.getElementById('m-speak'), lab = document.getElementById('m-speak-t');
  if (S.listeningHosp) { Voice.stopListen(true); S.listeningHosp = false; btn.classList.remove('listening'); lab.textContent = '병원 이름 말하기'; return; }
  Voice.stopSpeak();
  S.listeningHosp = true; btn.classList.add('listening'); lab.textContent = '듣고 있어요… 말씀하세요'; announce('듣고 있어요. 병원 이름을 말씀해 주세요.');
  Voice.listen({
    onInterim: function (t) { lab.textContent = t + '…'; },
    onFinal: function (t) { S.listeningHosp = false; Voice.onCaption('내 말', t); var n = cleanName(t); var m = bestHospital(n); pickHospital(m || n, 'voice'); afterHospital(); },
    onEnd: function () { S.listeningHosp = false; btn.classList.remove('listening'); lab.textContent = '병원 이름 말하기'; tell('잘 듣지 못했어요. 다시 누르고 말씀해 주세요.'); },
    onError: function (code) { S.listeningHosp = false; btn.classList.remove('listening'); lab.textContent = '병원 이름 말하기'; toast(Voice.errorText(code)); tell(Voice.errorText(code)); }
  });
}
function writeOk() {
  var i = document.getElementById('h-in'), v = i ? i.value.trim() : '';
  if (!v) { if (i) i.focus(); return tell('병원 이름을 써 주세요.'); }
  var m = bestHospital(v); pickHospital(m || v, 'write'); afterHospital();
}

/* ---------------- 6단계: 카메라 ---------------- */
function camMsg(t) { var m = document.getElementById('cam-msg'); if (m) m.textContent = t; }
function startCam() {
  var video = document.getElementById('cam-video'), box = document.getElementById('cam-box');
  if (!video) return;
  var at = S.view;
  Cam.open(video).then(function () {
    if (S.view !== at) return Cam.close();
    box.classList.add('live'); camMsg('');
  }).catch(function (e) {
    if (S.view !== at) return;
    camMsg((e && e.name === 'NotAllowedError') ? '카메라 권한이 꺼져 있어요. ‘앨범에서 고르기’를 써 주세요.' : '카메라를 쓸 수 없어요. ‘앨범에서 고르기’를 써 주세요.');
  });
}
function shoot() {
  var video = document.getElementById('cam-video');
  if (!Cam.stream || !video || !video.videoWidth) { var a = document.getElementById('album'); if (a) a.click(); return; }
  processShot(Cam.grab(video));
}
function processShot(c) {
  var from = S.view === 'blur' ? S.blurFrom : S.view;
  Cam.close();
  S.shot = c.toDataURL('image/jpeg', .82);
  var q = Cam.quality(c);
  if (!q.bright || !q.sharp) { S.blurKind = !q.bright ? 'dark' : 'blur'; S.blurFrom = from === 's6cam' ? 's6cam' : 's7'; return go('blur'); }
  if (from !== 's6cam') {
    S.c.photo = true; S.c.photoSkip = false;
    go('s7', { quiet: true, focus: '[data-act=next]' });
    tell('영수증 사진이 잘 찍혔어요. 맞으면 다음을 눌러 주세요.');
    return;
  }
  if (S.view !== 's6cam') go('s6cam', { quiet: true });
  var box = document.getElementById('cam-box');
  if (box) { box.classList.remove('live'); box.classList.add('reading'); var img = document.createElement('img'); img.className = 'shot'; img.alt = ''; img.src = S.shot; box.insertBefore(img, box.firstChild); }
  camMsg('영수증을 읽고 있어요…'); tell('영수증을 읽고 있어요. 잠시만 기다려 주세요.');
  var btn = document.getElementById('shoot'); if (btn) btn.disabled = true;
  Cam.read(c, function (p) { camMsg('영수증을 읽고 있어요… ' + Math.round(p * 100) + '%'); }, 45000).then(function (o) {
    if (S.view !== 's6cam') return;
    if (!o.hospital) { S.blurKind = 'blur'; S.blurFrom = 's6cam'; return go('blur'); }
    pickHospital(o.hospital, 'photo'); S.c.photo = true;
    if (o.date && +day0(o.date) <= +TODAY) S.c.date = day0(o.date);
    go('s6', { quiet: true, focus: '#hp-c' });
    tell('영수증에서 ‘' + o.hospital + '’' + josa(o.hospital, '을', '를') + ' 찾았어요. 맞으면 다음을 눌러 주세요.');
  }).catch(function () { if (S.view === 's6cam') { S.blurKind = 'blur'; S.blurFrom = 's6cam'; go('blur'); } });
}

/* =========================================================
   스크린리더 체험 (VoiceOver처럼 읽기)
========================================================= */
function txt(el) { return (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim(); }
function describe(el) {
  if (!el || el === document.body) return '';
  var name = el.getAttribute('aria-label') || '';
  if (!name && el.labels && el.labels.length) name = txt(el.labels[0]);
  if (!name) name = txt(el);
  var tag = el.tagName.toLowerCase(), role = el.getAttribute('role'), out = name;
  if (/^h[1-3]$/.test(tag)) out = name + ', 제목';
  else if (tag === 'input' && el.type === 'radio') { var grp = scr.querySelectorAll('input[name="' + el.name + '"]'); out = name + ', ' + (el.checked ? '선택됨, ' : '') + '선택 버튼, ' + grp.length + '개 중 ' + (Array.prototype.indexOf.call(grp, el) + 1) + '번째'; }
  else if (tag === 'input' && el.type === 'checkbox') out = name + ', ' + (el.checked ? '체크됨' : '체크 안 됨') + ', 체크박스';
  else if (tag === 'input' && el.type === 'file') out = name + ', 버튼';
  else if (tag === 'input') out = name + ', 입력창' + (el.value ? ', ' + el.value : '');
  else if (role === 'tab') out = name + ', 탭, ' + (el.getAttribute('aria-selected') === 'true' ? '선택됨, ' : '') + '3개 중 ' + (+el.getAttribute('data-i') + 1) + '번째';
  else if (role === 'progressbar') out = el.getAttribute('aria-valuetext');
  else if (tag === 'button' || tag === 'a') { out = name + ', 버튼'; var ex = el.getAttribute('aria-expanded'); if (ex) out += ', ' + (ex === 'true' ? '펼쳐짐' : '접힘'); if (el.getAttribute('aria-pressed') === 'true') out = name + ', 선택됨, 버튼'; if (el.disabled) out += ', 흐리게 표시됨'; }
  return out;
}
function srItems() {
  var scope = S.ai ? aiEl : scr;
  var sel = 'h1,h2,[data-rd],.lead,.note,.info,.fb,.warn,.checks li,.prep li,.who-card .row,.timeline li,.chipno,.done-desc,.cal-m,[role=progressbar],button,a[href],input,select';
  var list = Array.prototype.filter.call(scope.querySelectorAll(sel), function (el) {
    if (el.closest('[hidden]') || el.closest('[aria-hidden=true]')) return false;
    if (el.matches('input.sr-only')) return true;
    if (el.classList.contains('fb') && !el.textContent.trim()) return false;
    return el.offsetParent !== null || el.classList.contains('sr-only');
  });
  return list.filter(function (el) { return el.matches('button,input') || !list.some(function (o) { return o !== el && el.contains(o); }); });
}
function srMove(dir) {
  var items = srItems(); if (!items.length) return;
  var cur = document.activeElement, i = items.indexOf(cur);
  if (i === -1) { i = dir > 0 ? -1 : items.length; items.forEach(function (el, k) { if (el.contains(cur)) i = k; }); }
  srSelect(items[Math.max(0, Math.min(items.length - 1, i + dir))]);
}
function srSelect(n) {
  if (!n) return;
  if (!n.matches('button,a,input,select,[tabindex]')) n.setAttribute('tabindex', '-1');
  var same = document.activeElement === n;
  n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' });
  if (same || !n.matches('button,a,input,select,h1,h2,[role=tab],[role=progressbar]')) say(n.matches('button,a,input,select,h1,h2,[role=tab],[role=progressbar]') ? describe(n) : txt(n), '스크린리더');
}

/* ---------- 휴대폰에서 스크린리더 체험: VoiceOver·TalkBack과 같은 손동작 ----------
   한 번 누르기 = 읽기 · 두 번 누르기 = 누르기(실행) · 옆으로 밀기 = 다음/이전 항목 */
(function () {
  var x0 = 0, y0 = 0, t0 = 0, touch = false, lastTap = 0, allow = false, moved = false;
  function target(el) {
    var lab = el.closest('label');
    if (lab) { var inp = lab.querySelector('input'); if (inp) return inp; }
    var hit = el.closest('button,a[href],input,select,[role=tab]');
    if (hit) return hit;
    var items = srItems();
    for (var i = 0; i < items.length; i++) if (items[i].contains(el)) return items[i];
    return null;
  }
  function activate() {
    var cur = document.activeElement;
    if (!cur || cur === document.body || !device.contains(cur)) return;
    var el = cur;
    if (!el.matches('button,a,input,select,[role=tab]')) return;
    if (el.matches('input[type=text],input:not([type])')) { el.blur(); el.focus(); return; }
    allow = true; el.click(); allow = false;
  }
  device.addEventListener('pointerdown', function (e) {
    touch = e.pointerType === 'touch'; if (!S.sr || !touch) return;
    x0 = e.clientX; y0 = e.clientY; t0 = Date.now(); moved = false;
  }, true);
  device.addEventListener('pointermove', function (e) { if (S.sr && touch && (Math.abs(e.clientX - x0) > 12 || Math.abs(e.clientY - y0) > 12)) moved = true; }, true);
  device.addEventListener('pointerup', function (e) {
    if (!S.sr || !touch) return;
    Voice.unlock();
    if (!S.srHinted) { S.srHinted = true; say('스크린리더 체험이 켜져 있어요. 한 번 누르면 읽고, 두 번 빠르게 누르면 눌러져요. 옆으로 밀면 다음 항목으로 가요.', '스크린리더'); return; }
    var dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - t0 < 600) { srMove(dx < 0 ? 1 : -1); lastTap = 0; return; }
    if (moved) return;
    var now = Date.now();
    if (now - lastTap < 350) { lastTap = 0; activate(); return; }
    lastTap = now;
    var el = target(e.target);
    if (el && el !== document.activeElement) srSelect(el);
    else if (el) say(describe(el) || txt(el), '스크린리더');
  }, true);
  device.addEventListener('mousedown', function (e) { if (S.sr && touch && !allow) e.preventDefault(); }, true);
  device.addEventListener('click', function (e) {
    if (!S.sr || !touch || allow) return;
    e.preventDefault(); e.stopPropagation();
  }, true);
})();
document.addEventListener('focusin', function (e) {
  if (!S.sr || !device.contains(e.target)) return;
  if (S.ai && aiEl.classList.contains('speaking') && !aiEl.contains(e.target)) return;
  var t = e.target;
  if (t.matches('button,a,input,select,[role=tab],h1,h2,[role=progressbar]')) say(describe(t), '스크린리더');
});

/* =========================================================
   AI 음성 도우미
   - 화면을 보지 않아도 되도록, 고를 수 있는 것을 항상 말로 알려 줘요.
   - "네/아니요/모르겠어요/다시" 같은 대답을 어느 질문에서나 알아들어요.
   - 버튼(칩)은 말하기 어려울 때 누르는 보조 수단이에요.
========================================================= */
function tokensOf(n) { return n.split(/\s+/).filter(Boolean); }
function analyse(raw) {
  var n = (raw || '').replace(/[.,!?~‘’“”'"]/g, ' ').replace(/\s+/g, ' ').trim();
  var t = tokensOf(n), sq = n.replace(/\s/g, '');
  var startsAny = function (arr) { return t.some(function (w) { return arr.some(function (p) { return w.indexOf(p) === 0; }); }); };
  var exactAny = function (arr) { return t.some(function (w) { return arr.indexOf(w) > -1; }); };
  var no = startsAny(['아니', '아뇨', '아냐', '아닌', '틀려', '틀렸', '틀린', '싫어', '말고', '안돼', '안 돼']) || /(잘못|그게아니|그거아니|아닌데|노노)/.test(sq);
  var yes = !no && (exactAny(['네', '넵', '예', '응', '어', '엉', '웅', 'ㅇㅇ', '그래', '그럼']) || startsAny(['맞아', '맞습', '맞어', '맞네', '맞지', '맞아요', '좋아', '좋습', '오케이', '그렇', '그래요', '그러', '부탁', '해줘', '해 줘']) || /^(네|예|응)/.test(sq));
  var unsure = /(모르|몰라|기억\s?안|생각\s?안|잘\s?모|헷갈)/.test(n);
  return { raw: raw, n: n, sq: sq, t: t, yes: yes, no: no, unsure: unsure,
    has: function () { for (var i = 0; i < arguments.length; i++) if (sq.indexOf(arguments[i].replace(/\s/g, '')) > -1) return true; return false; },
    starts: startsAny };
}
function parseDateU(u) {
  if (u.has('그저께', '그제')) return addDays(TODAY, -2);
  if (u.has('어제')) return addDays(TODAY, -1);
  if (u.has('오늘')) return TODAY;
  var m = u.n.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
  if (m) { var d = new Date(TODAY.getFullYear(), +m[1] - 1, +m[2]); if (d > TODAY) d.setFullYear(d.getFullYear() - 1); return day0(d); }
  m = u.n.match(/(\d{1,2})\s*일/);
  if (m) { var d2 = new Date(TODAY.getFullYear(), TODAY.getMonth(), +m[1]); if (d2 > TODAY) d2.setMonth(d2.getMonth() - 1); return day0(d2); }
  for (var i = 0; i < 7; i++) {
    if (u.has(WEEK[i] + '요일')) {
      var back = (TODAY.getDay() - i + 7) % 7; if (back === 0) back = 7;
      if (u.has('지난주', '저번주', '지난 주', '저번 주') && back < TODAY.getDay() + 1) back += 7;
      return addDays(TODAY, -back);
    }
  }
  return null;
}
function deptFrom(u) {
  var map = [['정형', '정형외과'], ['내과', '내과'], ['치과', '치과'], ['이빨', '치과'], ['치아', '치과'], ['안과', '안과'], ['눈', '안과'], ['한의', '한의원'], ['한방', '한의원'], ['침', '한의원'], ['피부', '피부과'], ['기타', '기타'], ['그외', '기타']];
  for (var i = 0; i < map.length; i++) if (u.sq.indexOf(map[i][0]) > -1) return map[i][1];
  return null;
}
function reasonFrom(u) {
  if (u.has('검진', '검사')) return '검진';
  if (u.has('사고', '넘어', '다쳐', '다쳤', '다침', '부딪', '골절', '삐', '접질', '미끄러', '데었')) return '사고';
  if (u.has('질병', '아파', '아팠', '아픈', '감기', '배탈', '통증', '열이', '기침', '병')) return '질병';
  return null;
}
var NEXT = ' 맞으면 ‘다음’이라고 말씀해 주세요.';

/** 화면별 대화. say: 묻는 말 / chips: 대신 누를 수 있는 대답 / on(u): 알아들은 대답 처리 (문장=AI가 말함, true=처리됨, null=못 알아들음) / help: 모를 때 쉬운 설명 */
function aiCfg() {
  var v = S.view, st = S.st, c = S.c;
  switch (v) {
    case 'age': return { say: (S.age ? '‘' + AGES.filter(function (x) { return x.v === S.age; })[0].l + '’로 했어요.' + NEXT : '나이대를 알려 주시면 보기 편한 글자 크기로 맞춰 드려요. 20에서 40대, 50대, 60대, 70대 이상 중에 말씀해 주세요.'), chips: ['60대', '70대 이상'].concat(S.age ? ['다음'] : []),
      on: function (u) {
        var m = u.sq.match(/(\d)0/); var a = null;
        if (u.has('칠십', '팔십', '구십') || (m && +m[1] >= 7)) a = 'a4'; else if (u.has('육십', '환갑') || (m && +m[1] === 6)) a = 'a3'; else if (u.has('오십') || (m && +m[1] === 5)) a = 'a2'; else if (m && +m[1] <= 4) a = 'a1';
        if (a) { pick('age', a); var l = AGES.filter(function (x) { return x.v === a; })[0]; return '‘' + l.l + '’로 했어요. 글자는 ‘' + FONT[l.f] + '’로 맞췄어요.' + NEXT; }
        if (S.age && (u.yes || u.has('다음'))) return next(), true;
        return null; } };
    case 'home': return { say: '안녕하세요, 홍길동 님. 무엇을 도와드릴까요? 병원비를 돌려받으시려면 ‘청구’, 지난 청구를 보시려면 ‘확인’이라고 말씀해 주세요.', chips: ['청구할래', '확인할래'],
      on: function (u) { if (u.has('청구', '병원비', '보험금', '돌려')) return go('intro'), true; if (u.has('확인', '진행', '어디까지')) return ACT.status(), true; if (u.yes) return go('intro'), true; return null; } };
    case 'intro':
      if (st === 0) return { say: 'AI로 보험금 청구를 도와드릴게요. 제가 하나씩 여쭤보고, 대답하시면 대신 눌러 드려요. 도와드릴까요? ‘네’ 또는 ‘아니요’라고 말씀해 주세요.', chips: ['어, 도와줘', '아니, 혼자 할게'],
        on: function (u) {
          if (u.no || u.has('혼자', '괜찮')) { setTimeout(function () { aiClose(true); }, 2600); return '알겠어요. 필요하시면 언제든 아래 ‘말로 답하면서 보험금을 청구할 수 있어요’ 버튼이나, 다음 화면부터 오른쪽 아래 ‘말로 하기’ 버튼을 눌러 주세요.'; }
          if (u.yes || u.has('도와', '해줘', '부탁')) { S.st = 1; return '좋아요. 5분 정도 걸리고, 병원 영수증이 필요해요. 준비되면 ‘다음’이라고 말씀해 주세요.'; }
          return null; } };
      return { say: '병원 영수증을 준비하셨으면 ‘다음’이라고 말씀해 주세요.', chips: ['다음', '영수증이 없어'],
        on: function (u) { if (u.has('없')) return '영수증이 없으면 병원 창구나 병원 앱에서 다시 받을 수 있어요. 영수증 없이도 병원 이름을 말로 알려 주시면 돼요. 시작하시려면 ‘다음’이라고 말씀해 주세요.'; if (u.yes || u.has('다음', '시작', '준비')) return go('s1'), true; return null; } };
    case 's1': return { say: '1단계예요. 청구하려면 동의가 필요해요. 병원 기록은 보험금 심사에만 쓰고, 입력한 정보는 삼성화재만 보고, 심사가 끝나면 안전하게 보관해요. 동의하시면 ‘동의해’, 자세한 내용이 궁금하시면 ‘자세히’라고 말씀해 주세요.', chips: c.consent ? ['다음', '자세히 알려줘'] : ['동의해', '자세히 알려줘'],
      help: '동의하셔야 보험금을 청구할 수 있어요. 동의하시면 ‘동의해’라고 말씀해 주세요.',
      on: function (u) {
        if (u.has('자세', '항목', '뭐에', '무슨')) return '동의 항목은 7개예요. 개인정보 수집과 이용, 건강 정보 처리, 고유식별정보 처리, 병원 진료 기록 확인, 보험금 심사 목적 이용, 심사 후 보관 기간, 동의 철회 방법이에요. 동의하시면 ‘동의해’라고 말씀해 주세요.';
        if (u.no) return '동의하지 않으시면 청구를 진행할 수 없어요. 궁금한 점이 있으면 ‘자세히’라고 말씀해 주세요. 그만하시려면 ‘그만’이라고 해 주세요.';
        if (!c.consent && (u.yes || u.has('동의'))) { var a = document.getElementById('agree'); if (a) { a.checked = true; flash(a); } c.consent = true; return '동의하셨어요.' + NEXT; }
        if (c.consent && (u.yes || u.has('다음'))) return next(), true;
        return null; } };
    case 's2':
      if (st === 'notme') return { say: '본인 정보가 아니라면, 가족분 병원비인가요? 아니면 제 정보가 바뀌었나요? ‘가족’ 또는 ‘정보가 바뀌었어’라고 말씀해 주세요.', chips: ['가족이야', '정보가 바뀌었어', '아니, 본인 맞아'],
        on: function (u) {
          if (u.has('가족', '아내', '남편', '자녀', '아들', '딸', '엄마', '아빠', '어머니', '아버지', '배우자', '부모')) { pick('who', 'family'); S.st = 0; return '가족분 병원비로 할게요.' + NEXT; }
          if (u.has('정보', '바뀌', '바꼈', '달라', '다르', '번호', '주소', '이름', '전화')) { S.st = 'info'; return '정보가 바뀌었다면 상담원이 바로 고쳐 드려요. 상담원과 통화하시려면 ‘상담원’, 이대로 계속하시려면 ‘계속’이라고 말씀해 주세요.'; }
          if (u.has('본인', '나야', '내거', '저예요', '제거') || (u.no && u.has('맞'))) { S.st = 0; return '그럼 본인 병원비로 할게요.' + NEXT; }
          return null; } };
      if (st === 'info') return { say: '상담원과 통화하시려면 ‘상담원’, 이대로 계속하시려면 ‘계속’이라고 말씀해 주세요.', chips: ['상담원', '계속할게'],
        on: function (u) { if (u.has('상담', '사람', '전화', '통화')) return '상담원 연결은 체험이라 생략했어요. 실제 앱에서는 바로 전화가 이어져요. 이대로 계속하시려면 ‘계속’이라고 말씀해 주세요.'; if (u.yes || u.has('계속', '다음', '넘어')) return next(), true; return null; } };
      if (c.who === 'me') return { say: '본인 병원비로 할게요. 홍길동 님, 1962년 4월 18일생, 연락처 010 1234 5678이 맞으세요? 맞으면 ‘맞아’, 아니면 ‘아니야’라고 말씀해 주세요.', chips: ['맞아', '아니야', '가족이야'],
        on: function (u) {
          if (u.has('가족', '아내', '남편', '자녀', '아들', '딸', '엄마', '아빠')) { pick('who', 'family'); return '가족분 병원비로 할게요.' + NEXT; }
          if (u.no) { S.st = 'notme'; return aiCfg().say; }
          if (u.yes || u.has('다음', '넘어')) return next(), true;
          return null; } };
      if (c.who === 'family') return { say: '가족분 병원비로 할게요.' + NEXT + ' 본인 병원비라면 ‘본인’이라고 말씀해 주세요.', chips: ['다음', '본인이야'],
        on: function (u) { if (u.has('본인') || u.starts(['나', '내', '제', '저'])) { pick('who', 'me'); return aiCfg().say; } if (u.no) { pick('who', 'me'); return '그럼 본인 병원비로 할게요. 홍길동 님 정보가 맞으면 ‘맞아’, 아니면 ‘아니야’라고 말씀해 주세요.'; } if (u.yes || u.has('다음')) return next(), true; return null; } };
      return { say: '2단계예요. 누구의 병원비인가요? 본인 병원비면 ‘본인’, 가족 병원비면 ‘가족’이라고 말씀해 주세요.', chips: ['본인이야', '가족이야'],
        help: '병원에 다녀오신 분이 홍길동 님이면 ‘본인’, 배우자나 자녀 같은 가족이면 ‘가족’이라고 말씀해 주세요.',
        on: function (u) {
          if (u.has('가족', '아내', '남편', '자녀', '아들', '딸', '엄마', '아빠', '배우자')) { pick('who', 'family'); return '가족분 병원비로 할게요.' + NEXT; }
          if (u.has('본인') || u.starts(['나', '내', '제', '저'])) { pick('who', 'me'); return aiCfg().say; }
          if (u.no) return '그럼 가족분 병원비인가요? 맞으면 ‘가족’이라고 말씀해 주세요.';
          if (u.yes) { pick('who', 'me'); return aiCfg().say; }
          return null; } };
    case 's3': return { say: (c.reason ? '‘' + c.reason + '’' + josa(c.reason, '을', '를') + ' 골랐어요.' + NEXT : '3단계예요. 왜 병원에 가셨나요? 아파서 가셨으면 ‘질병’, 넘어지거나 다치셨으면 ‘사고’, 건강검진이면 ‘검진’이라고 말씀해 주세요.'), chips: ['질병', '사고', '검진'].concat(c.reason ? ['다음'] : []),
      help: '감기나 배탈, 통증처럼 아파서 가셨으면 ‘질병’, 넘어지거나 부딪혀서 다치셨으면 ‘사고’, 건강검진이나 정밀검사면 ‘검진’이에요. 어떤 쪽인가요?',
      on: function (u) { var r = reasonFrom(u); if (r) { pick('reason', r); return pickedFb(r) + '.' + NEXT; } if (c.reason && (u.yes || u.has('다음'))) return next(), true; if (c.reason && u.no) return '그럼 질병, 사고, 검진 중에 어떤 건가요?'; return null; } };
    case 's4': return { say: (c.dept ? pickedFb(c.dept) + '.' + NEXT : '4단계예요. 어떤 진료를 받으셨나요? 내과, 정형외과, 치과, 안과, 한의원, 피부과, 기타 중에 말씀해 주세요.'), chips: ['정형외과', '내과', '치과', '모르겠어'].concat(c.dept ? ['다음'] : []),
      help: '영수증 맨 위에 진료과가 적혀 있어요. 뼈나 관절이 아프셨으면 보통 정형외과, 감기나 배가 아프셨으면 내과예요. 잘 모르시면 ‘기타’라고 하셔도 돼요.',
      on: function (u) { var d = deptFrom(u); if (d) { pick('dept', d); return pickedFb(d) + '.' + NEXT; } if (c.dept && (u.yes || u.has('다음'))) return next(), true; if (c.dept && u.no) return '그럼 어떤 진료과인가요? 내과, 정형외과, 치과, 안과, 한의원, 피부과, 기타 중에 말씀해 주세요.'; return null; } };
    case 's5': return { say: (c.date ? '‘' + dateFb(c.date) + '’로 했어요.' + NEXT : '5단계예요. 언제 병원에 가셨나요? ‘어제’, ‘그저께’, ‘지난주 금요일’, 또는 ‘11월 14일’처럼 말씀해 주세요.'), chips: ['오늘', '어제', '그저께'].concat(c.date ? ['다음'] : []),
      help: '영수증에 진료 날짜가 적혀 있어요. 정확하지 않아도 ‘지난주 월요일’처럼 기억나는 대로 말씀해 주세요.',
      on: function (u) {
        var d = parseDateU(u);
        if (d) { if (d > TODAY) return '아직 오지 않은 날이에요. 다녀오신 날을 말씀해 주세요.'; setDate(d); return '‘' + dateFb(d) + '’로 했어요.' + NEXT; }
        if (u.has('다른')) { pick('dk', 'other'); return '며칠이었나요? ‘11월 14일’이나 ‘지난주 금요일’처럼 말씀해 주세요.'; }
        if (c.date && (u.yes || u.has('다음'))) return next(), true;
        if (c.date && u.no) return '그럼 언제 가셨나요? 날짜를 말씀해 주세요.';
        return null; } };
    case 's6':
      if (st === 'confirm' && S.cand) return { say: '‘' + S.cand + '’ 맞나요? 맞으면 ‘맞아’, 아니면 ‘아니야’라고 말씀해 주세요.', chips: ['맞아', '아니야'],
        on: function (u) { if (u.no) { S.st = 'name'; S.cand = null; return '다시 말씀해 주세요. 천천히, 병원 이름만 말씀해 주시면 잘 알아들어요.'; } if (u.yes) { pickHospital(S.cand, 'voice'); var nm = S.cand; afterHospital(' '); S.st = 0; return '‘' + nm + '’' + ro(nm) + ' 했어요.' + NEXT; } return null; } };
      if (st === 'name') return { say: '병원 이름을 말씀해 주세요.', chips: ['튼튼정형외과', '모르겠어'],
        help: '병원 이름이 기억나지 않으시면 영수증을 찍으면 돼요. ‘사진’이라고 하시면 카메라를 켤게요.',
        on: function (u) { if (u.has('사진', '찍', '카메라')) return go('s6cam'), true; var nm = cleanName(u.raw); if (nm.length < 2) return null; S.cand = bestHospital(nm) || nm; S.st = 'confirm'; return aiCfg().say; } };
      if (c.hosp) return { say: '‘' + c.hosp.name + '’' + ro(c.hosp.name) + ' 했어요.' + NEXT + ' 다른 병원이면 ‘다른 병원’이라고 말씀해 주세요.', chips: ['다음', '다른 병원'],
        on: function (u) { if (u.has('다른') || u.no) { S.st = 'name'; return '병원 이름을 말씀해 주세요. 영수증을 찍으시려면 ‘사진’이라고 해 주세요.'; } if (u.yes || u.has('다음')) return next(), true; return null; } };
      return { say: '6단계예요. 어느 병원에 가셨나요? 최근에 가신 병원은 서울 강남구 튼튼정형외과예요. 여기가 맞으면 ‘맞아’, 다른 병원이면 병원 이름을 바로 말씀해 주세요. 영수증을 찍으시려면 ‘사진’이라고 해 주세요.', chips: ['맞아, 거기야', '다른 병원', '사진 찍을래'],
        help: '병원 이름이 기억나지 않으시면 ‘사진’이라고 해 주세요. 영수증을 찍으면 제가 병원 이름을 읽어 드려요.',
        on: function (u) {
          if (u.has('사진', '찍', '카메라', '영수증')) return go('s6cam'), true;
          if (u.has('튼튼') || (u.yes && !u.has('다른'))) { pick('hosp', 'recent'); return '‘튼튼정형외과’로 했어요.' + NEXT; }
          if (u.no || u.has('다른')) { S.st = 'name'; return '그럼 병원 이름을 말씀해 주세요. 영수증을 찍으시려면 ‘사진’이라고 해 주세요.'; }
          var nm = cleanName(u.raw); if (nm.length >= 2 && (bestHospital(nm) || /(과|원|병원|의원|클리닉)$/.test(nm))) { S.cand = bestHospital(nm) || nm; S.st = 'confirm'; return aiCfg().say; }
          return null; } };
    case 's6cam': return { say: '영수증으로 병원을 찾을게요. 영수증을 밝은 곳에 놓고, 휴대폰을 그 위에 들어 주세요. 준비되면 ‘찍어’라고 말씀해 주세요. 다른 방법을 쓰시려면 ‘이전’이라고 해 주세요.', chips: ['찍어', '이전'],
      on: function (u) { if (u.has('찍', '촬영', '지금', '됐', '준비') || u.yes) return shoot(), '찍었어요. 사진을 확인할게요.'; return null; } };
    case 'blur': return { say: '사진이 ' + (S.blurKind === 'dark' ? '어두워서' : '흐려서') + ' 글자를 읽을 수 없어요. 지금까지 쓴 내용은 그대로 있어요. 다시 찍으시려면 ‘다시 찍을래’, ' + (S.blurFrom === 's6cam' ? '병원 이름을 말로 알려 주시려면 ‘말로 할게’' : '사진 없이 넘어가시려면 ‘사진 없이’') + '라고 말씀해 주세요.', chips: ['다시 찍을래', S.blurFrom === 's6cam' ? '말로 할게' : '사진 없이'],
      on: function (u) {
        if (u.has('찍', '다시')) return go(S.blurFrom), true;
        if (S.blurFrom === 's6cam' && u.has('말', '이름', '직접', '쓸', '쓰')) { go('s6', { keepAi: true }); S.st = 'name'; aiSay('병원 이름을 말씀해 주세요.'); renderChips(); return true; }
        if (S.blurFrom !== 's6cam' && u.has('없이', '나중', '넘어')) return ACT['blur-skip'](), true;
        return null; } };
    case 's7':
      if (c.photo) return { say: '7단계예요. 영수증 사진이 들어갔어요.' + NEXT + ' 흐리면 ‘다시 찍을래’라고 말씀해 주세요.', chips: ['다음', '다시 찍을래'],
        on: function (u) { if (u.has('다시', '찍')) return ACT.retake(), '다시 찍을게요. 준비되면 ‘찍어’라고 말씀해 주세요.'; if (u.yes || u.has('다음')) return next(), true; return null; } };
      return { say: '7단계예요. 병원 영수증을 찍을게요. 영수증 전체가 네모 안에 들어오게 들어 주세요. 준비되면 ‘찍어’, 영수증이 없으면 ‘나중에 낼게’라고 말씀해 주세요.', chips: ['찍어', '나중에 낼게'],
        help: '병원에서 받은 진료비 영수증이에요. 지금 없으시면 ‘나중에 낼게’라고 하셔도 돼요. 서류가 더 필요하면 문자로 알려드려요.',
        on: function (u) { if (u.has('없', '나중')) return ACT['skip-photo'](), true; if (u.has('찍', '촬영', '준비', '됐') || u.yes) return shoot(), '찍었어요. 사진을 확인할게요.'; return null; } };
    case 's8': return { say: '8단계예요. 보험금을 어디로 받으실까요? 지난번에 받은 ' + BANK.say + ' 계좌로 받으시려면 ‘맞아’, 다른 계좌로 받으시려면 ‘다른 계좌’라고 말씀해 주세요.', chips: ['맞아', '다른 계좌'],
      on: function (u) { if (u.has('다른', '새') || u.no) { pick('acc', 'other'); return '다른 계좌로 받을게요. 새 계좌는 본인 확인 뒤 등록해요. 체험에서는 생략할게요.' + NEXT; } if (u.yes || u.has('신한', '그 계좌', '다음')) { if (!S.c.account || (S.c.account !== 'reg' && !u.has('다음'))) pick('acc', 'reg'); return next(), true; } return null; } };
    case 's9':
      if (st === 'edit') return { say: '어떤 걸 고칠까요? 누구, 이유, 병원, 날짜, 서류, 계좌 중에 말씀해 주세요.', chips: ['누구', '이유', '병원', '날짜', '서류', '계좌'],
        on: function (u) { var to = u.has('누구', '본인', '가족') ? 's2' : u.has('이유', '진료', '과') ? 's3' : u.has('서류', '영수증', '사진') ? 's7' : u.has('병원') ? 's6' : u.has('날짜', '언제', '날') ? 's5' : u.has('계좌', '은행', '통장') ? 's8' : null; if (!to) return null; S.editing = true; go(to); return true; } };
      return { say: '마지막으로 확인할게요. ' + (c.who === 'me' ? '본인' : '가족') + ' 병원비, ' + c.reason + ', ' + c.dept + ', ' + (c.hosp ? c.hosp.name : '') + ', ' + (c.date ? md(c.date) : '') + ', 서류는 ' + docL() + ', 받을 계좌는 ' + (c.account === 'reg' ? BANK.say : '다른 계좌') + '예요. 이대로 청구하시려면 ‘청구해 줘’, 고칠 게 있으면 ‘고칠래’라고 말씀해 주세요.', chips: ['청구해 줘', '고칠래'],
        on: function (u) { if (u.has('고칠', '고쳐', '수정', '바꿀', '바꿔') || u.no) { S.st = 'edit'; return aiCfg().say; } if (u.yes || u.has('청구', '다음', '접수')) return submit(), true; return null; } };
    case 'done': return { say: '청구가 접수됐어요. 지금 더 하실 일은 없어요. 서류가 더 필요하면 문자로 알려드려요. 접수 내용을 문자로 받으시려면 ‘문자’, 처음 화면으로 가시려면 ‘홈’이라고 말씀해 주세요.', chips: ['문자로 보내줘', '홈으로'],
      on: function (u) { if (u.has('문자')) { ACT.sms(); return '010 1234 5678로 접수 내용을 보냈어요. 처음 화면으로 가시려면 ‘홈’이라고 말씀해 주세요.'; } if (u.has('홈', '처음', '닫')) return go('home'), true; if (u.has('고마', '감사')) return '천만에요. 건강하세요, 홍길동 님!'; return null; } };
    case 'settings': return { say: '보기·듣기 설정이에요. 글자를 키우려면 ‘크게’, 검정 바탕의 또렷한 화면은 ‘고대비’, 원래대로는 ‘기본’, 화면을 소리로 들으시려면 ‘소리 켜줘’, 다 되셨으면 ‘다 됐어’라고 말씀해 주세요.', chips: ['크게', '고대비', '소리 켜줘', '다 됐어'],
      on: function (u) {
        if (u.has('아주')) return setFont('xlarge');
        if (u.has('크게', '키워', '크게해')) return setFont(S.font === 'normal' ? 'large' : 'xlarge');
        if (u.has('소리', '읽어')) return setVoice(!u.has('꺼', '끄', '그만'));
        if (u.has('보통', '작게', '줄여')) return setFont('normal');
        if (u.has('고대비', '어둡', '검정', '대비')) return setTheme('hc');
        if (u.has('기본', '원래', '밝게', '하얗')) return setTheme('default');
        if (u.has('됐', '완료', '끝', '다음', '시작')) return ACT['settings-done'](), true;
        return null; } };
  }
  return { say: '무엇을 도와드릴까요?', chips: [], on: function () { return null; } };
}

var revealT = null;
function aiSay(t, noListen) {
  if (!t || !t.trim()) return;
  Voice.stopListen(true); setListening(false);
  var p = document.createElement('p'); p.className = 'b-ai';
  var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = 'AI 도우미: ' + t; p.appendChild(sr);
  var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
  vis.innerHTML = t.split(' ').map(function (w) { return '<span class="w">' + esc(w) + '</span>'; }).join(' ');
  p.appendChild(vis); aiLog.appendChild(p);
  while (aiLog.children.length > 8) aiLog.removeChild(aiLog.firstChild);
  aiLog.scrollTop = aiLog.scrollHeight;
  var ws = vis.querySelectorAll('.w'), i = 0; clearInterval(revealT);
  aiEl.classList.add('speaking'); aiStatus.textContent = '말하는 중…'; setListening(false);
  var per = Math.max(110, Math.min(420, (t.length * 85) / ws.length));
  revealT = setInterval(function () { if (i < ws.length) { ws[i++].classList.add('on'); aiLog.scrollTop = aiLog.scrollHeight; } else clearInterval(revealT); }, per);
  say(t, 'AI 도우미', function () {
    clearInterval(revealT); ws.forEach(function (w) { w.classList.add('on'); });
    aiEl.classList.remove('speaking');
    if (!S.ai) return;
    if (!noListen && !S.micPaused) startListening(); else { setListening(false); aiStatus.textContent = '마이크를 누르고 말씀해 주세요'; }
  });
}
function addMe(t, interim) {
  var last = aiLog.lastElementChild;
  if (last && last.classList.contains('interim')) last.remove();
  var p = document.createElement('p'); p.className = 'b-me' + (interim ? ' interim' : ''); p.textContent = t;
  if (interim) p.setAttribute('aria-hidden', 'true');
  aiLog.appendChild(p); aiLog.scrollTop = aiLog.scrollHeight;
}
function setListening(on) {
  // 자동 듣기: AI 창이 열려 있고 멈추지 않았다면, 듣기를 잠깐 다시 켜는 사이에도 ‘듣고 있어요’로 보여요
  var auto = S.ai && !S.micPaused && Voice.canListen && Voice.secure && !aiWarn.textContent;
  aiEl.classList.toggle('listening', on);
  micBtn.setAttribute('aria-pressed', String(auto || on));
  micBtn.setAttribute('aria-label', auto || on ? '듣기 멈추기' : '다시 듣기 시작');
  micTxt.innerHTML = aiEl.classList.contains('speaking') && auto ? '제 말이 끝나면 바로 들어요<small>버튼 누를 필요 없이 그냥 말씀하세요</small>'
    : on || auto ? '듣고 있어요<small>버튼 누를 필요 없이 그냥 말씀하세요</small>'
    : S.micPaused ? '듣기를 멈췄어요<small>마이크를 누르면 다시 들어요</small>'
    : '눌러서 말하기<small>' + (Voice.canListen ? '마이크를 누르고 말씀하세요' : '이 브라우저는 듣기를 못 해요') + '</small>';
  if (on) aiStatus.textContent = '듣고 있어요 · 말씀하세요';
}
function startListening() {
  if (!S.ai || S.micPaused) return;
  if (!Voice.canListen || !Voice.secure) { aiWarn.textContent = Voice.errorText(!Voice.canListen ? 'unsupported' : 'insecure'); aiStatus.textContent = '대답 버튼을 눌러 주세요'; return; }
  Voice.stopSpeak(); aiEl.classList.remove('speaking'); clearInterval(revealT);
  Voice.listen({
    onStart: function () { S.netErr = 0; setListening(true); aiWarn.textContent = ''; },
    onInterim: function (t) { addMe(t + '…', true); },
    onFinal: function (t, alts) { setListening(false); handleUtter(t, alts, true); },
    onEnd: function () {
      setListening(false);
      var last = aiLog.lastElementChild; if (last && last.classList.contains('interim')) last.remove();
      S.silent++;
      if (!S.ai) return;
      // 조용해도 AI 창이 열려 있는 동안은 계속 들어요 (한 번만 다시 물어봐요)
      if (S.silent === 3) { aiSay('제 말이 잘 들리셨나요? ' + (aiCfg().help || aiCfg().say)); return; }
      setTimeout(function () { if (S.ai && !S.micPaused && !Voice.listening && !aiEl.classList.contains('speaking')) startListening(); }, 250);
    },
    onError: function (code) { if (code === 'network' || code === 'start') { S.netErr = (S.netErr || 0) + 1; if (S.netErr < 3 && S.ai) return setTimeout(startListening, 800); } aiWarn.textContent = Voice.errorText(code); setListening(false); aiStatus.textContent = '마이크를 누르거나 대답 버튼을 눌러 주세요'; if (code === 'not-allowed') say(Voice.errorText(code), 'AI 도우미'); }
  });
}
function renderChips() {
  var cfg = aiCfg();
  aiChips.innerHTML = (cfg.chips || []).map(function (l, i) { return '<button class="chip" data-act="chip" data-i="' + i + '" aria-label="‘' + l + '’라고 대답하기">“' + l + '”</button>'; }).join('') +
    '<button class="chip minor" data-act="chip-repeat" aria-label="‘다시 말해줘’라고 대답하기">“다시 말해줘”</button>';
}
function aiIntro() { S.misses = 0; S.silent = 0; renderChips(); var c = aiCfg(); if (c.say) aiSay(c.say); }
function aiOpen() {
  Voice.unlock(); S.micPaused = false;
  // 누른 순간 마이크 권한을 미리 받아 둬요 → 그다음부터는 버튼 없이 자동으로 들어요
  if (!S.micOk && Voice.canListen && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { S.micOk = true; st.getTracks().forEach(function (t) { t.stop(); }); }).catch(function () {});
  }
  S.ai = true; S.aiUsed = true; aiEl.classList.remove('tucking'); aiEl.hidden = false; aiScrim.hidden = false; tabBtn.hidden = true; aiTip.hidden = true; tabBtn.setAttribute('aria-expanded', 'true');
  aiLog.innerHTML = ''; aiWarn.textContent = ''; setListening(false); aiIntro();
  var b = document.getElementById('mic'); if (b) b.focus({ preventScroll: true });
}
function aiClose(silent) {
  S.ai = false; aiEl.hidden = true; aiScrim.hidden = true; aiEl.classList.remove('tucking'); Voice.stopSpeak(); Voice.stopListen(true); clearInterval(revealT); setListening(false);
  aiEl.classList.remove('speaking');
  syncTab(); tabBtn.setAttribute('aria-expanded', 'false');
  if (!silent && !tabBtn.hidden) tabBtn.focus({ preventScroll: true });
}
/** 접기: 창이 오른쪽 아래 ‘말로 하기’ 버튼으로 줄어들며 들어가고, 버튼이 톡 튀어나와 자리를 알려줘요 */
var tipT = null;
function aiAside() {
  if (!S.ai) return;
  aiEl.classList.add('tucking');
  setTimeout(function () {
    aiClose(true);
    var vc = scr.querySelector('.voice-card');
    if (tabBtn.hidden && vc) {
      // 청구 안내 화면: 아래 ‘말로 답하면서…’ 버튼이 다시 부르는 자리예요
      announce('AI 도우미를 접어 뒀어요. 아래 ‘말로 답하면서 보험금을 청구할 수 있어요’ 버튼을 누르면 다시 열려요.');
      vc.focus({ preventScroll: false }); flash(vc);
      return;
    }
    if (S.tabTucked) { announce('AI 도우미를 접어 뒀어요. 오른쪽 가장자리를 누르면 ‘말로 하기’ 버튼이 다시 나와요.'); tabBtn.focus({ preventScroll: true }); return; }
    showTip('AI 도우미를 여기 접어 뒀어요. 누르면 다시 열려요');
    announce('AI 도우미를 접어 뒀어요. 오른쪽 아래 ‘말로 하기’ 버튼을 누르면 다시 열려요.');
    tabBtn.classList.remove('arrive'); void tabBtn.offsetWidth; tabBtn.classList.add('arrive'); setTimeout(function () { tabBtn.classList.remove('arrive'); }, 800);
    if (!tabBtn.hidden) tabBtn.focus({ preventScroll: true });
  }, 250);
}
/* ‘말로 하기’ 버튼: 누르면 AI가 열리고 · 위아래로 끌면 옮겨지고 · 오른쪽으로 밀면 가장자리에 작게 치워져요.
   치워진 탭을 누르거나 왼쪽으로 끌어내면 다시 ‘말로 하기’ 버튼으로 나와요 */
var TAB_LABEL = '말로 하기. AI 도우미에게 말로 답하면서 진행해요. 가리면 오른쪽으로 밀어 치울 수 있어요';
function setTucked(on, quiet) {
  S.tabTucked = !!on; tabBtn.classList.toggle('tucked', S.tabTucked); aiTip.hidden = true;
  tabBtn.setAttribute('aria-label', S.tabTucked ? '치워 둔 말로 하기 버튼 다시 꺼내기' : TAB_LABEL);
  if (!quiet) announce(S.tabTucked ? '‘말로 하기’ 버튼을 옆으로 치웠어요. 오른쪽 가장자리를 누르면 다시 나와요.' : '‘말로 하기’ 버튼을 다시 꺼냈어요.');
}
function showTip(text, ms) {
  if (tabBtn.hidden) return;
  var r = tabBtn.getBoundingClientRect(), d = device.getBoundingClientRect();
  aiTip.textContent = text; aiTip.style.top = (r.top - d.top + r.height / 2 - 18) + 'px'; aiTip.hidden = false;
  clearTimeout(tipT); tipT = setTimeout(function () { aiTip.hidden = true; }, ms || 3200);
}
/* 버튼 오른쪽 끝 ‘›’: 눌러서 옆으로 치우기 (끌기를 모르는 분도 쓸 수 있게) */
var tabHide = document.getElementById('aitab-hide');
function syncHide() { tabHide.hidden = tabBtn.hidden || S.tabTucked || tabBtn.classList.contains('dragging'); }
new MutationObserver(syncHide).observe(tabBtn, { attributes: true, attributeFilter: ['hidden', 'class'] });
tabHide.addEventListener('click', function () { setTucked(true); tabBtn.focus({ preventScroll: true }); });
/* 트랙패드 두 손가락으로 옆으로 쓸어도 치워지고 꺼내져요 */
tabBtn.addEventListener('wheel', function (e) {
  if (Math.abs(e.deltaX) < 25 || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
  e.preventDefault();
  if (e.deltaX > 0 && !S.tabTucked) setTucked(true); else if (e.deltaX < 0 && S.tabTucked) setTucked(false);
}, { passive: false });
(function () {
  var x0 = 0, y0 = 0, top0 = 0, mode = null, down = false;
  tabBtn.setAttribute('aria-label', TAB_LABEL);
  tabBtn.addEventListener('pointerdown', function (e) { down = true; mode = null; x0 = e.clientX; y0 = e.clientY; top0 = tabBtn.offsetTop; tabBtn.setPointerCapture(e.pointerId); });
  tabBtn.addEventListener('pointermove', function (e) {
    if (!down) return; var dx = e.clientX - x0, dy = e.clientY - y0;
    if (!mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { mode = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; tabBtn.classList.add('dragging'); aiTip.hidden = true; }
    if (mode === 'y') { var h = device.clientHeight, t = Math.max(60, Math.min(h - tabBtn.offsetHeight - 60, top0 + dy)); device.style.setProperty('--tab-y', t + 'px'); }
    if (mode === 'x') tabBtn.style.transform = 'translateX(' + (S.tabTucked ? Math.min(0, dx) : Math.max(0, dx)) + 'px)';
  });
  function end() { down = false; tabBtn.style.transform = ''; setTimeout(function () { tabBtn.classList.remove('dragging'); }, 0); }
  tabBtn.addEventListener('pointerup', function (e) {
    var m = mode, dx = e.clientX - x0; end();
    if (m === 'x') { if (!S.tabTucked && dx > 40) setTucked(true); else if (S.tabTucked && dx < -30) setTucked(false); return; }
    if (m === 'y') return announce('‘말로 하기’ 버튼을 옮겼어요.');
    if (S.tabTucked) return setTucked(false);
    aiOpen();
  });
  tabBtn.addEventListener('pointercancel', end);
  tabBtn.addEventListener('lostpointercapture', function () { if (down) end(); });
  tabBtn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (S.tabTucked) setTucked(false); else aiOpen(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setTucked(true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setTucked(false); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); var t = tabBtn.offsetTop + (e.key === 'ArrowUp' ? -40 : 40); t = Math.max(60, Math.min(device.clientHeight - tabBtn.offsetHeight - 60, t)); device.style.setProperty('--tab-y', t + 'px'); }
  });
})();
/* 창을 아래나 오른쪽으로 밀면 접혀요 · 바깥 어두운 곳을 눌러도 접혀요 */
(function () {
  var x0 = null, y0 = 0;
  aiEl.addEventListener('pointerdown', function (e) { if (e.target.closest('button,input')) return; x0 = e.clientX; y0 = e.clientY; });
  aiEl.addEventListener('pointerup', function (e) { if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if ((dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) || (dy > 70 && dy > Math.abs(dx) * 1.4)) aiAside(); });
  aiScrim.addEventListener('click', function () { aiAside(); });
})();
/** 어떤 대답이든 여기로 — 말(음성 인식), 대답 버튼, 모두 같은 길로 처리해요 */
function handleUtter(raw, alts, spoken) {
  S.silent = 0; addMe(raw);
  if (spoken) Voice.onCaption('내 말', raw);
  var before = S.view, cfg = aiCfg(), cands = [raw].concat(alts || []), out = null, u;
  // 1) 어디서나: 다시 말해 / 그만
  u = analyse(raw);
  if (/(다시\s?말|뭐라고|못\s?들|한\s?번\s?더|한번\s?더|다시\s?한)/.test(u.n)) return aiIntro();
  if (/(그만|종료|닫아|꺼\s?줘|끝낼래)/.test(u.n)) { aiSay('네, 그만할게요. 필요하시면 언제든 ' + (S.view === 'intro' ? '아래 ‘말로 답하면서 보험금을 청구할 수 있어요’ 버튼을' : '오른쪽 아래 ‘말로 하기’ 버튼을') + ' 눌러 주세요.', true); return setTimeout(function () { aiClose(); }, 3200); }
  // 2) 지금 질문에 대한 대답 (인식 후보를 차례로 시도)
  for (var i = 0; i < cands.length && out === null; i++) { u = analyse(cands[i]); out = cfg.on(u); }
  u = analyse(raw);
  // 3) 모르겠다고 할 때
  if (out === null && u.unsure && cfg.help) out = cfg.help;
  // 4) 어디서나 통하는 말
  if (out === null) {
    if (u.has('다음', '넘어가', '넘어 가')) out = (next() ? true : true);
    else if (u.has('이전', '뒤로', '돌아가')) { if (prevOf(S.view)) { go(prevOf(S.view)); out = true; } }
    else if (u.has('처음', '홈으로')) { go('home'); out = true; }
    else if (u.has('아주 크게')) out = setFont('xlarge');
    else if (u.has('크게', '안 보여', '안보여', '키워')) out = setFont(S.font === 'normal' ? 'large' : 'xlarge');
    else if (u.has('고대비', '어둡게', '눈부')) out = setTheme(S.theme === 'hc' ? 'default' : 'hc');
    else if (u.has('소리 안내', '소리 켜', '소리 꺼', '소리 끄', '읽어줘', '읽어 줘')) out = setVoice(!u.has('꺼', '끄'));
    else if (u.has('설정')) { go('settings'); out = true; }
    else if (u.has('상담', '사람 바꿔', '사람이랑')) out = '상담원 연결은 체험이라 생략했어요. 실제 앱에서는 바로 전화가 이어져요. ' + cfg.say;
    else if (u.has('도와', '어떻게', '뭐 해', '뭐해', '뭘 해', '뭘해')) out = cfg.help || cfg.say;
  }
  // 5) 못 알아들었을 때 — 화면을 보지 않아도 되도록 고를 수 있는 것을 다시 말로
  if (out === null) {
    S.misses++;
    out = (S.misses >= 2 ? '죄송해요, 제가 또 못 알아들었어요. 천천히 짧게 말씀해 주세요. ' : '죄송해요, 잘 못 알아들었어요. ') + (cfg.help && S.misses >= 2 ? cfg.help : cfg.say) + (S.misses >= 3 ? ' 어려우시면 ‘상담원’이라고 말씀해 주세요.' : '');
  } else S.misses = 0;
  if (S.view === before && S.ai) { if (typeof out === 'string') aiSay(out); renderChips(); }
}

/* =========================================================
   전시 패널
========================================================= */
function syncEx() {
  document.querySelectorAll('.ex-tg').forEach(function (b) {
    var a = b.getAttribute('data-act'), on = a === 'toggle-sr' ? S.sr : a === 'toggle-curtain' ? S.curtain : S.voice;
    b.setAttribute('aria-checked', String(on)); b.querySelector('.s').textContent = on ? '켜짐' : '꺼짐';
  });
  device.classList.toggle('sr-on', S.sr);
  document.getElementById('curtain').hidden = !S.curtain;
}
function envInfo() {
  var e = document.getElementById('ex-env'); if (!e) return;
  e.innerHTML = '<b>말 알아듣기:</b> ' + (Voice.canListen ? (Voice.secure ? '쓸 수 있어요' : 'https 주소에서만 돼요') : '이 브라우저는 안 돼요 (크롬·사파리 권장)') +
    '<br><b>카메라:</b> ' + (Cam.supported() ? '쓸 수 있어요' : 'https 주소에서만 돼요') + '<br><b>읽어 주기:</b> ' + (Voice.canSpeak ? '쓸 수 있어요' : '안 돼요');
}

/* =========================================================
   이벤트
========================================================= */
var ACT = {
  settings: function () { go('settings'); },
  'settings-back': function () { go(S.settingsBack || 'home'); },
  'settings-done': function () { var b = S.settingsBack || 'home'; if (b === 'intro' || b === 'home') return go('s1'); go(b); },
  'go-home': function () { go('home'); },
  claim: function () { if (!S.draft) { S.c = freshClaim(); S.week = null; S.shot = null; } go('intro'); },
  start: function () { if (!S.draft) { S.c = freshClaim(); S.week = null; } go('s1'); },
  resume: function () { go(ORDER[Math.max(0, S.draft - 1)]); },
  status: function () { if (S.done) go('done'); else tell('진행 중인 청구가 없어요.'), toast('진행 중인 청구가 없어요.'); },
  prev: function () { go(prevOf(S.view) || 'home'); },
  next: next,
  tab: function (b) { if (b.getAttribute('data-i') !== '1') { toast('체험에서는 ‘내 보험’만 볼 수 있어요.'); announce('체험에서는 내 보험만 볼 수 있어요.'); } },
  search: function () { toast('검색은 체험에서 지원하지 않아요.'); },
  consult: function () { toast('상담 · 가입 안내는 체험에서 지원하지 않아요.'); },
  sms: function () { toast('010-1234-5678로 접수 내용을 보냈어요.'); announce('010-1234-5678로 접수 내용을 보냈어요.'); },
  exit: function () { var n = V[S.view].step || 1; S.draft = Math.max(S.draft, n); if (S.ai) aiClose(true); go('home'); tell(n + '단계까지 저장했어요. 이어서 하기를 누르면 다시 시작해요.'); },
  listen: function () { Voice.unlock(); say(V[S.view].say(), '소리 안내'); },
  details: function (b) { var d = document.getElementById('details'), open = d.hidden; d.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (S.sr) say(describe(b), '스크린리더'); },
  'cal-prev': function () { shiftCal(-1); },
  'cal-next': function () { shiftCal(1); },
  'cal-month': function () { openMonth(); announce('달력 전체를 보여 드려요. 양옆 화살표로 다른 달을 볼 수 있어요.'); },
  'pick-day': function (b) { var d = new Date(+b.getAttribute('data-t')); setDate(d); var x = scr.querySelector('.day[aria-pressed=true]'); if (x) x.focus(); if (S.ai) aiSay('‘' + dateFb(d) + '’로 했어요.' + NEXT); else if (S.voice || S.sr) say('‘' + dateFb(d) + '’로 했어요', S.sr ? '스크린리더' : '소리 안내'); },
  'go-cam': function () { go('s6cam'); },
  retake: function () { S.c.photo = false; S.shot = null; render({ quiet: true, focus: '#shoot', keepAi: true }); },
  'skip-photo': function () { S.c.photo = false; S.c.photoSkip = true; S.draft = Math.max(S.draft, 7); if (S.editing) { S.editing = false; return go('s9'); } go('s8'); tell('영수증은 나중에 내도 돼요. 서류가 더 필요하면 문자로 알려드려요.'); },
  'blur-retake': function () { go(S.blurFrom || 's7'); },
  'blur-skip': function () { if (S.blurFrom === 's6cam') { S.writing = true; go('s6', { focus: '#h-in' }); } else ACT['skip-photo'](); },
  'ai-aside': function () { aiAside(); },
  'write-hosp': function () { S.writing = true; render({ quiet: true, focus: '#h-in', keepAi: true }); },
  'write-ok': function () { writeOk(); },
  shoot: function () { shoot(); },
  'speak-hosp': function () { Voice.unlock(); speakHospital(); },
  edit: function (b) { S.editing = true; go(b.getAttribute('data-to')); },
  'toggle-voice-ex': function () { setVoice(!S.voice, true); if (S.voice) say(V[S.view].say(), '소리 안내'); },
  'toggle-sr': function () { S.sr = !S.sr; syncEx(); Voice.unlock(); if (S.sr) say('스크린리더 체험을 켰어요. 탭 키나 오른쪽 화살표로 다음 항목을, 왼쪽 화살표로 이전 항목을 들을 수 있어요. 엔터로 누르세요.', '스크린리더'); else Voice.stopSpeak(); },
  'toggle-curtain': function () { S.curtain = !S.curtain; Voice.unlock(); if (S.curtain && !S.sr) { S.sr = true; say('화면을 가렸어요. 이제 소리만 듣고 청구해 보세요. 탭 키나 오른쪽 화살표로 이동하고, 엔터로 누르세요.', '스크린리더'); } syncEx(); },
  'ai-open': function () { aiOpen(); },
  'ai-start': function () { aiOpen(); },
  'ai-close': function () { aiClose(); },
  mic: function () { Voice.unlock(); if (!S.micPaused && !aiWarn.textContent) { S.micPaused = true; Voice.stopListen(true); setListening(false); aiStatus.textContent = '듣기를 멈췄어요'; } else { S.micPaused = false; aiWarn.textContent = ''; S.silent = 0; startListening(); } },
  chip: function (b) { var l = (aiCfg().chips || [])[+b.getAttribute('data-i')]; if (!l) return; Voice.stopListen(true); setListening(false); handleUtter(l); },
  'chip-repeat': function () { Voice.stopListen(true); handleUtter('다시 말해줘'); },
  'demo-ai': function () { if (S.view === 'age') { S.age = 'a3'; setFont('large', true); } S.c = freshClaim(); S.done = null; S.draft = 0; if (S.ai) aiClose(true); S.view = 'intro'; render({ quiet: true }); aiOpen(); },
  'demo-reset': function () { reset(); }
};
document.addEventListener('click', function (e) {
  Voice.unlock();
  var b = e.target.closest('[data-act]'); if (!b) return;
  var f = ACT[b.getAttribute('data-act')]; if (f) f(b, e);
});
document.addEventListener('change', function (e) {
  var t = e.target, c = S.c;
  if (!device.contains(t)) return;
  if (t.name === 'age') setAge(t.value);
  if (t.name === 'font') { S.fontTouched = true; setFont(t.value); }
  if (t.name === 'theme') setTheme(t.value);
  if (t.name === 'voice') setVoice(t.value === 'on');
  if (t.id === 'agree') c.consent = t.checked;
  if (t.name === 'who') { c.who = t.value; document.getElementById('who-detail').innerHTML = whoDetail(); }
  if (t.name === 'reason') { c.reason = t.value; setFb(pickedFb(t.value)); }
  if (t.name === 'dept') { c.dept = t.value; setFb(pickedFb(t.value)); }
  if (t.name === 'dk') {
    var k = t.value;
    if (k === 'today') setDate(TODAY, k); else if (k === 'yday') setDate(addDays(TODAY, -1), k); else if (k === '2day') setDate(addDays(TODAY, -2), k);
    else { c.dateKind = 'other'; c.date = null; openMonth('.day.today'); setFb(''); announce('이번 달 달력이에요. 병원에 간 날을 눌러 주세요. 양옆 화살표로 다른 달을 볼 수 있어요.'); }
    if (k !== 'other' && S.calMode === 'month') { S.calMode = 'week'; document.getElementById('cal').innerHTML = calHtml(); }
  }
  if (t.name === 'hosp' && t.value === 'recent') pickHospital(RECENT.name, 'recent');
  if (t.name === 'acc') { c.account = t.value; setFb(t.value === 'reg' ? '‘' + BANK.name + ' ' + BANK.no + '’로 받아요' : '‘다른 계좌’로 받아요'); }
  if (t.id === 'album' && t.files && t.files[0]) Cam.fromFile(t.files[0]).then(processShot).catch(function () { tell('사진을 열 수 없어요. 다른 사진을 골라 주세요.'); });
  if (S.sr && (t.type === 'radio' || t.type === 'checkbox')) say(describe(t), '스크린리더');
  if (S.ai) renderChips();
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && S.ai) { aiClose(); return; }
  if (e.target.id === 'h-in' && e.key === 'Enter') { e.preventDefault(); writeOk(); return; }
  // 달력: 화살표로 날짜 이동, 주 넘어가기
  if (!S.sr && e.target.classList && e.target.classList.contains('day') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    var i = +e.target.id.split('-')[1] + (e.key === 'ArrowRight' ? 1 : -1), last = scr.querySelectorAll('.day').length - 1;
    if (i < 0) { shiftCal(-1); i = scr.querySelectorAll('.day').length - 1; } else if (i > last) { shiftCal(1); i = 0; }
    var nb = document.getElementById('day-' + i); if (nb && !nb.disabled) nb.focus(); e.preventDefault(); return;
  }
  if (S.sr && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    var tg = e.target; if (tg.matches && tg.matches('input[type=text],input:not([type])')) return;
    if (!device.contains(tg) && tg !== document.body) return;
    e.preventDefault(); srMove(e.key === 'ArrowRight' ? 1 : -1);
  }
});
document.addEventListener('visibilitychange', function () { if (document.hidden) { Cam.close(); Voice.stopListen(true); } else if (V[S.view].cam && !(S.view === 's7' && S.c.photo)) startCam(); });

/* ---------------- 눌림 표시: 빠르게 눌러도 최소 0.16초는 눌린 모양이 보여요 ---------------- */
(function () {
  var SEL = '.btn,.opt,.method,.chip,.tab,.big,.rowbtn,.setting-card,.consent,.day,.edit,.mic,.pill,.icon-btn,.textbtn,.link,.resume button,.ai-aside,.ai-x,.cal-nav,.cal-more';
  var cur = null, t0 = 0;
  function release() { var el = cur; if (!el) return; cur = null; var wait = Math.max(0, 160 - (Date.now() - t0)); setTimeout(function () { el.classList.remove('is-pressed'); }, wait); }
  document.addEventListener('pointerdown', function (e) { var el = e.target.closest(SEL); if (!el || el.disabled) return; release(); cur = el; t0 = Date.now(); el.classList.add('is-pressed'); }, true);
  ['pointerup', 'pointercancel', 'dragstart'].forEach(function (ev) { document.addEventListener(ev, release, true); });
  document.addEventListener('pointermove', function (e) { if (cur && !cur.contains(document.elementFromPoint(e.clientX, e.clientY))) release(); }, true);
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches(SEL + ',input')) { var el = e.target.closest('label') || e.target; el.classList.add('is-pressed'); setTimeout(function () { el.classList.remove('is-pressed'); }, 160); } }, true);
})();

/* ---------------- 시작 ---------------- */
// 주소 끝 #home: 나이대 화면 건너뛰기 · #hc: 고대비로 시작 (발표·전시용)
if (/home/.test(location.hash)) S.view = 'home';
// 주소 끝 #sr: 스크린리더 체험을 켠 채로 시작 (휴대폰용 — 한 번 누르면 읽고, 두 번 누르면 실행)
if (/sr/.test(location.hash) || /[?&]sr\b/.test(location.search)) { S.sr = true; }
if (/hc/.test(location.hash)) setTheme('hc', true);
envInfo(); fit(); syncEx(); render({ quiet: true });

window.__monimo = { S: S, go: go, handleUtter: handleUtter, aiOpen: aiOpen, aiAside: aiAside, setFont: setFont, setTheme: setTheme, render: render };
})();
