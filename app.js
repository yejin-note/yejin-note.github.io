'use strict';

/* ============================================================
   🔮 예진노트 · 2027 신년운세 놀이터 — app.js
   외부 라이브러리 없이 동작 (KakaoTalk 인앱 브라우저 호환)
   ============================================================ */

/* ---------------- 공통 유틸 ---------------- */
const $ = (sel, el) => (el || document).querySelector(sel);
const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickWith(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

const state = { tab: 'fortune', share: {} };

/* ---------------- 탭 & 라우터 ---------------- */
const TABS = ['fortune', 'tarot', 'love', 'rich', 'lucky'];

function setTab(name, opts) {
  opts = opts || {};
  if (TABS.indexOf(name) === -1) name = 'fortune';
  state.tab = name;
  $$('.tab').forEach(function (btn) {
    const on = btn.dataset.tab === name;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  TABS.forEach(function (t) {
    const p = document.getElementById('panel-' + t);
    if (!p) return;
    const on = (t === name);
    p.classList.toggle('is-active', on);
    if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
  });
  if (!opts.silent) {
    if (history.replaceState) history.replaceState(null, '', '#' + name);
    else location.hash = name;
  }
  if (opts.scroll !== false) {
    const activeBtn = document.querySelector('.tab.is-active');
    if (activeBtn && activeBtn.scrollIntoView) {
      try { activeBtn.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' }); } catch (e) {}
    }
    const bar = document.getElementById('tabbar');
    const top = bar ? (bar.getBoundingClientRect().top + window.pageYOffset) : 0;
    try { window.scrollTo({ top: Math.max(0, top - 2), behavior: opts.instant ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, Math.max(0, top - 2)); }
  }
}

/* ---------------- 공유 / 복사 / 토스트 ---------------- */
function pageBase() {
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    return location.origin + location.pathname;
  }
  return location.href.split('?')[0].split('#')[0];
}
function buildShareUrl(params) {
  const usp = new URLSearchParams(params);
  return pageBase() + '?' + usp.toString();
}
function setShare(kind, payload) { state.share[kind] = payload; }

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 2800);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.setAttribute('readonly', '');
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, ta.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
}

async function doShare(kind) {
  const p = state.share[kind];
  if (!p) return;
  if (navigator.share) {
    try {
      await navigator.share({ title: '🔮 2027 신년운세 · 타로 & 연애·갓생 심리테스트', text: p.text, url: p.url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const ok = await copyText(p.text + '\n' + p.url);
  toast(ok ? '복사 완료! 카톡에 붙여넣어 공유해 보세요 💌' : '공유 링크를 복사하지 못했어요. 주소창의 링크를 복사해 주세요');
}
async function doCopy(kind) {
  const p = state.share[kind];
  if (!p) return;
  const ok = await copyText(p.text + '\n' + p.url);
  toast(ok ? '링크가 복사됐어요! 카톡·인스타에 붙여넣어 보세요 💌' : '복사에 실패했어요. 주소창의 링크를 복사해 주세요');
}

/* ---------------- 결과 하단 공통 (공유 + 광고 + 추천) ---------------- */
const MINI_PROMO = {
  fortune: {
    tistory: '2027 공휴일·정부 지원금 총정리 보러 가기',
    gum: { href: 'https://3588827715890.gumroad.com/l/2027-goodnotes-planner-bundle', ico: '📅', name: '2027 굿노트 올인원 플래너 합본', sub: '2027 계획을 예쁘게 정리 · $9.99' }
  },
  tarot: {
    tistory: '오늘의 운세와 함께 보는 2027 꿀팁 글',
    gum: { href: 'https://3588827715890.gumroad.com/l/2027-goodnotes-planner-bundle', ico: '📅', name: '2027 굿노트 올인원 플래너 합본', sub: '2027 계획을 예쁘게 정리 · $9.99' }
  },
  love: {
    tistory: '2027 갓생 루틴·인기 글 보러 가기',
    gum: { href: 'https://3588827715890.gumroad.com/l/2027-study-focus-goodnotes-planner', ico: '📚', name: '2027 스터디·시험 포커스 플래너', sub: '새해 목표 세우기 좋은 시기 · $7.99' }
  },
  rich: {
    tistory: '통장 쪼개기·가계부 꿀팁 보러 가기',
    gum: { href: 'https://3588827715890.gumroad.com/l/2027-budget-savings-goodnotes-planner', ico: '💰', name: '2027 가계부·저축 챌린지 플래너', sub: '통장 쪼개기·예산 관리 · $7.99' }
  },
  lucky: {
    tistory: '오늘의 행운과 함께 보는 2027 꿀팁 글',
    gum: { href: 'https://3588827715890.gumroad.com/l/2027-notion-life-budget-os-bundle', ico: '🗂️', name: '2027 노션 라이프·가계부 OS 번들', sub: '노션 템플릿 2종 세트 · $7.99' }
  }
};

function miniPromo(kind) {
  const m = MINI_PROMO[kind] || MINI_PROMO.fortune;
  return '<div class="mini-promo">' +
    '<p class="mini-promo-title">🎀 예진노트 추천</p>' +
    '<a class="mini-link" href="https://yejin-note.tistory.com" target="_blank" rel="noopener">' +
      '<span>📒</span><div><b>예진의 기록노트 (티스토리)</b><em>' + m.tistory + '</em></div></a>' +
    '<a class="mini-link" href="' + m.gum.href + '" target="_blank" rel="noopener">' +
      '<span>' + m.gum.ico + '</span><div><b>' + m.gum.name + '</b><em>' + m.gum.sub + '</em></div></a>' +
    '</div>';
}

function resultTail(kind, extra) {
  return '<div class="share-row">' +
      '<button class="btn btn-share" type="button" data-share="' + kind + '">💬 카카오톡·공유하기</button>' +
      '<button class="btn btn-ghost" type="button" data-copy="' + kind + '">🔗 링크 복사</button>' +
    '</div>' +
    (extra || '') +
    '<div class="ad-slot ad-result" data-ad-position="result-' + kind + '" role="complementary" aria-label="광고 영역">' +
      '<span class="ad-badge">AD</span><span class="ad-text">광고가 들어갈 자리예요</span>' +
    '</div>' +
    miniPromo(kind);
}

/* ============================================================
   1) 🔮 2027 신년운세
   ============================================================ */
const ANIMALS = [
  { n: '쥐', e: '🐭' }, { n: '소', e: '🐮' }, { n: '호랑이', e: '🐯' }, { n: '토끼', e: '🐰' },
  { n: '용', e: '🐲' }, { n: '뱀', e: '🐍' }, { n: '말', e: '🐴' }, { n: '양', e: '🐑' },
  { n: '원숭이', e: '🐵' }, { n: '닭', e: '🐔' }, { n: '개', e: '🐶' }, { n: '돼지', e: '🐷' }
];
const STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

const SIZIN = [
  { n: '자시', han: '子時', r: '23:00~01:00', d: '고요한 밤의 기운 · 직관과 아이디어가 뛰어난 타입' },
  { n: '축시', han: '丑時', r: '01:00~03:00', d: '느긋한 소의 기운 · 묵묵히 쌓아 올리는 끈기형' },
  { n: '인시', han: '寅時', r: '03:00~05:00', d: '용맹한 호랑이의 기운 · 추진력과 리더십형' },
  { n: '묘시', han: '卯時', r: '05:00~07:00', d: '새벽 토끼의 기운 · 섬세하고 감각적인 타입' },
  { n: '진시', han: '辰時', r: '07:00~09:00', d: '아침 용의 기운 · 스케일이 큰 야망형' },
  { n: '사시', han: '巳時', r: '09:00~11:00', d: '지혜로운 뱀의 기운 · 관찰력과 집중력형' },
  { n: '오시', han: '午時', r: '11:00~13:00', d: '한낮 말의 기운 · 활발하고 표현력 넘치는 타입' },
  { n: '미시', han: '未時', r: '13:00~15:00', d: '오후 양의 기운 · 온화하고 배려심 깊은 타입' },
  { n: '신시', han: '申時', r: '15:00~17:00', d: '재빠른 원숭이의 기운 · 재치와 순발력형' },
  { n: '유시', han: '酉時', r: '17:00~19:00', d: '저녁 닭의 기운 · 부지런하고 꼼꼼한 타입' },
  { n: '술시', han: '戌時', r: '19:00~21:00', d: '초저녁 개의 기운 · 의리와 책임감형' },
  { n: '해시', han: '亥時', r: '21:00~23:00', d: '밤 돼지의 기운 · 복과 여유를 부르는 타입' }
];

const F_BAND = [
  { t: '대운 활짝! 하고 싶은 것 다 해도 되는 해', ico: '🌟' },
  { t: '노력의 결실이 보이는 해', ico: '🍀' },
  { t: '꾸준함이 빛을 발하는 해', ico: '✨' },
  { t: '차분히 정비하며 내실을 다지는 해', ico: '🌱' },
  { t: '쉬어 가며 나를 채우는 해', ico: '🌙' }
];

const F_ADV = {
  love: {
    high: [
      '솜씨 좋은 연애운! 썸이든 연인이든 한 걸음 진전이 잘 풀려요. 먼저 다가가도 OK!',
      '설레는 인연이 가까이 있어요. 모임·약속에 나가면 좋은 사람을 만날 수 있어요.',
      '표현이 잘 통하는 해! 좋아하는 마음을 솔직하게 전해 보세요.'
    ],
    mid: [
      '무난하게 흐르는 한 해. 작은 배려와 자주 표현하기가 관계를 데워요.',
      '급할 것 없어요. 천천히 알아 가는 사이일수록 깊어져요.',
      '연락 한 번, 안부 한마디가 생각보다 큰 힘이 돼요.'
    ],
    low: [
      '설레는 일이 적어도 괜찮아요. 나 자신을 먼저 아껴 줄 때 인연이 와요.',
      '기대를 내려놓고 편하게 지내 보세요. 느긋한 마음이 매력이 돼요.',
      '관계보다 내 마음이 먼저예요. 힘들면 솔직하게 말해도 괜찮아요.'
    ]
  },
  money: {
    high: [
      '금전운 상승! 부수입·아이디어 수익이 따라줘요. 저축하기에도 좋은 해!',
      '뜻밖의 보너스운! 들어온 돈의 일부는 꼭 저축으로 옮겨 두세요.',
      '수익 흐름이 좋아요. 부업·투자 공부를 시작하기에도 좋은 타이밍!'
    ],
    mid: [
      '버는 만큼 지키는 게 포인트. 고정비 점검 한 번이면 충분해요.',
      '큰 지출은 계획적으로! 작은 절약이 쏠쏠히 모여요.',
      '가계부 한 줄이 2027년의 목돈을 만들어요. 기록해 보세요.'
    ],
    low: [
      '지출 리스크가 조금 있어요. 충동구매를 끊고 비상금부터 챙겨요.',
      '큰돈이 나갈 일이 있으면 미리 확인! 계약·구독료를 점검해 보세요.',
      '투자보다 현금 확보가 우선! 지갑을 열기 전에 하루 묵혀 두세요.'
    ]
  },
  work: {
    high: [
      '목표 달성·합격운! 도전장을 내밀면 좋은 결과가 따라와요.',
      '집중력이 최고조! 공부·업무 성과가 쑥쑥 올라요.',
      '새로운 시작에 좋은 해. 이직·자격증·부업 도전해 보세요!'
    ],
    mid: [
      '한 계단씩 성장하는 해. 작은 루틴을 지키면 큰 변화가 돼요.',
      '꾸준함이 답! 매일 10분만 투자해 보세요.',
      '주변의 좋은 조언을 귀담아듣고 하나만 더 깊게 파 보세요.'
    ],
    low: [
      '욕심만 앞서면 지치기 쉬워요. 한 가지 목표만 골라 집중!',
      '잠시 쉬어 가는 것도 전략이에요. 번아웃 전에 쉬세요.',
      '계획을 작게 쪼개서 하나씩 끝내는 경험을 쌓아 봐요.'
    ]
  },
  health: {
    high: [
      '활력 넘치는 한 해! 컨디션이 좋으니 무리만 하지 않으면 만점.',
      '체력이 좋아요! 새로운 운동을 시작하기에도 딱 좋아요.',
      '몸도 마음도 가벼운 해. 규칙적인 생활이 이 흐름을 지켜 줘요.'
    ],
    mid: [
      '평타 이상! 수면·물 마시기 같은 기본을 챙기면 굿.',
      '컨디션 기복은 조금 있어요. 무리한 다이어트·밤샘은 피하세요.',
      '스트레칭·산책만으로도 컨디션이 챙겨져요.'
    ],
    low: [
      '체력 관리가 최우선! 밤샘·폭식은 줄이고 규칙적으로 지내요.',
      '피로가 쌓이기 쉬워요. 정기 검진·영양제로 미리 챙기세요.',
      '마음의 휴식이 필요! 좋아하는 일로 스트레스를 풀어 보세요.'
    ]
  }
};

const F_KEYWORDS = ['도약', '균형', '정리', '설렘', '재도전', '수확', '휴식', '확장', '연결', '집중', '호기심', '자신감'];
const F_COLORS = [
  { n: '라벤더', c: '#C8B6FF' }, { n: '버터 옐로', c: '#FFE08A' }, { n: '코랄 핑크', c: '#FF9FB2' },
  { n: '민트', c: '#A8EFD9' }, { n: '스카이 블루', c: '#A9D4FF' }, { n: '크림 화이트', c: '#FFF3E0' },
  { n: '체리 레드', c: '#FF6B81' }, { n: '피치', c: '#FFD3B6' }
];
const F_ITEMS = ['🧸 곰인형 키링', '🍋 레몬에이드', '🕯️ 캔들', '📒 작은 메모장', '🎧 좋아하는 노래', '🧦 새 양말', '☕ 따뜻한 라떼', '🌷 꽃 한 송이', '🎀 리본 핀', '📚 책 한 권', '🍫 초콜릿 한 조각', '💰 동전 지갑'];
const F_DIRS = ['동쪽', '서쪽', '남쪽', '북쪽', '남동쪽', '북서쪽', '남서쪽', '북동쪽'];
const F_QUOTES = [
  '2027년, 당신의 속도대로 가도 괜찮아요. 흐름은 이미 당신 편이에요. 🌟',
  '작은 루틴 하나가 2027년을 바꿔요. 오늘부터 5분만! ⏰',
  '올해 놓치지 말아야 할 건, 나를 아껴 주는 시간이에요. 💗',
  '도전은 크게, 욕심은 가볍게. 2027년은 그게 답이에요! ✨',
  '누군가의 속도가 아니라, 내 달력대로 가는 한 해. 응원할게요! 🍀',
  '2027년의 행운은 준비된 사람에게 인사해요. 한 걸음씩! 👟',
  '쉬어 가는 날도 계획의 일부! 2027년은 페이스 조절이 비밀 무기예요. 🌈',
  '좋아하는 걸 꾸준히 해내는 사람에게 2027년은 선물을 줘요. 🎁'
];

function bandOf(score) { return score >= 80 ? 'high' : (score >= 65 ? 'mid' : 'low'); }
function fmtTime(h, mi) {
  if (h === null) return '';
  const ampm = h < 12 ? '오전' : '오후';
  const h12 = (h % 12 === 0) ? 12 : (h % 12);
  return ampm + ' ' + h12 + '시' + (mi !== null ? ' ' + mi + '분' : '');
}
function initFortuneSelects() {
  let html = '<option value="">연도 선택</option>';
  for (let y = 2025; y >= 1950; y--) html += '<option value="' + y + '">' + y + '년</option>';
  $('#fYear').innerHTML = html;

  html = '<option value="">월 선택</option>';
  for (let m = 1; m <= 12; m++) html += '<option value="' + m + '">' + m + '월</option>';
  $('#fMonth').innerHTML = html;

  html = '<option value="">모름</option>';
  for (let h = 0; h < 24; h++) {
    const label = h < 12 ? '오전' : '오후';
    const h12 = (h % 12 === 0) ? 12 : (h % 12);
    html += '<option value="' + h + '">' + String(h).padStart(2, '0') + '시 (' + label + ' ' + h12 + '시)</option>';
  }
  $('#fHour').innerHTML = html;

  html = '<option value="">모름</option>';
  for (let mm = 0; mm < 60; mm++) html += '<option value="' + mm + '">' + String(mm).padStart(2, '0') + '분</option>';
  $('#fMinute').innerHTML = html;

  fillDays();
  $('#fYear').addEventListener('change', fillDays);
  $('#fMonth').addEventListener('change', fillDays);
}
function fillDays() {
  const y = parseInt($('#fYear').value, 10) || 2024;
  const m = parseInt($('#fMonth').value, 10) || 1;
  const days = new Date(y, m, 0).getDate();
  const cur = parseInt($('#fDay').value, 10) || 0;
  let html = '<option value="">일 선택</option>';
  for (let d = 1; d <= days; d++) html += '<option value="' + d + '">' + d + '일</option>';
  $('#fDay').innerHTML = html;
  if (cur && cur <= days) $('#fDay').value = String(cur);
}

function onFortuneSubmit(ev) {
  ev.preventDefault();
  const y = $('#fYear').value;
  const m = $('#fMonth').value;
  const d = $('#fDay').value;
  if (!y || !m || !d) { toast('생년월일을 먼저 선택해 주세요! 🗓️'); return; }
  const hRaw = $('#fHour').value;
  const miRaw = $('#fMinute').value;
  const h = hRaw === '' ? null : parseInt(hRaw, 10);
  const mi = (h === null || miRaw === '') ? null : parseInt(miRaw, 10);
  renderFortune(parseInt(y, 10), parseInt(m, 10), parseInt(d, 10), h, mi);
}

function renderFortune(y, m, d, h, mi) {
  const seedStr = 'yejin2027|' + y + '-' + m + '-' + d + '|' + (h === null ? 'x' : h) + '|' + (mi === null ? 'x' : mi);
  const rnd = mulberry32(hashStr(seedStr));

  const total = 62 + Math.floor(rnd() * 37); // 62 ~ 98
  function adj() { return clamp(total + Math.floor(rnd() * 27) - 13, 52, 99); }
  const money = adj();
  const love = adj();
  const work = adj();
  const health = adj();

  let band;
  if (total >= 90) band = 0;
  else if (total >= 82) band = 1;
  else if (total >= 74) band = 2;
  else if (total >= 66) band = 3;
  else band = 4;

  const animalIdx = ((y - 1900) % 12 + 12) % 12;
  const stemIdx = ((y - 4) % 10 + 10) % 10;
  const branchIdx = ((y - 4) % 12 + 12) % 12;
  const animal = ANIMALS[animalIdx];
  const birthGanji = STEMS[stemIdx] + BRANCHES[branchIdx] + '년';
  const sizin = (h === null) ? null : SIZIN[Math.floor(((h + 1) % 24) / 2)];

  const keyword = pickWith(rnd, F_KEYWORDS);
  const color = pickWith(rnd, F_COLORS);
  const luckyNum = 1 + Math.floor(rnd() * 9);
  const luckyBonus = 10 + Math.floor(rnd() * 90);
  const item = pickWith(rnd, F_ITEMS);
  const dir = pickWith(rnd, F_DIRS);
  const quote = pickWith(rnd, F_QUOTES);

  const bestMonth = 1 + Math.floor(rnd() * 12);
  let careMonth = 1 + Math.floor(rnd() * 12);
  let guard = 0;
  while (careMonth === bestMonth && guard < 50) { careMonth = 1 + Math.floor(rnd() * 12); guard++; }
  if (careMonth === bestMonth) careMonth = (bestMonth % 12) + 1;

  const advMoney = pickWith(rnd, F_ADV.money[bandOf(money)]);
  const advLove = pickWith(rnd, F_ADV.love[bandOf(love)]);
  const advWork = pickWith(rnd, F_ADV.work[bandOf(work)]);
  const advHealth = pickWith(rnd, F_ADV.health[bandOf(health)]);

  let matchShort, matchLine;
  if (animalIdx === 7) {
    matchShort = '🐑 같은 양띠!';
    matchLine = '2027년은 당신의 해! 자신감을 갖고 도전해 보세요. 기운이 두 배로 커지는 한 해예요.';
  } else if (animalIdx === 3 || animalIdx === 11 || animalIdx === 6) {
    matchShort = '🐑 양띠와 찰떡';
    matchLine = '2027 양띠와 찰떡! 삼합·육합의 기운으로 서로를 살려 주는 한 해예요.';
  } else {
    matchShort = '🐑 양띠와 무난';
    matchLine = '2027 양띠와 무난하게 잘 지내요. 서로 다른 점이 오히려 배울 점이 된답니다!';
  }

  const summary = animal.n + '띠의 2027년은 ‘' + keyword + '’이(가) 열쇠예요. ' + F_BAND[band].t + '.';
  const sizinLine = sizin
    ? '<span class="sizin-line">🕰️ 태어난 시간 ' + fmtTime(h, mi) + ' · ' + sizin.n + '(' + sizin.han + ') — ' + sizin.d + '</span>'
    : '<span class="sizin-line">🕰️ 태어난 시간을 몰라 생일의 기운만으로 풀이했어요</span>';

  function barRow(label, score) {
    return '<div class="bar-row"><div class="bar-top"><span>' + label + '</span><b>' + score + '점</b></div>' +
      '<div class="bar"><i style="width:' + score + '%"></i></div></div>';
  }

  const el = $('#fortuneResult');
  el.innerHTML =
    '<div class="res">' +
      '<div class="fortune-top">' +
        '<div class="score-ring" style="--p:' + total + '">' +
          '<div class="score-in"><b>' + total + '</b><small>점</small><span class="score-cap">2027 총운</span></div>' +
        '</div>' +
        '<div class="fortune-info">' +
          '<p class="res-kicker">2027 정미년(丁未) · 🐑 붉은 양의 해</p>' +
          '<h3 class="res-title">' + animal.e + ' ' + y + '년생 ' + animal.n + '띠의 2027</h3>' +
          '<p class="res-sub">' + F_BAND[band].ico + ' ' + F_BAND[band].t + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="fortune-summary">' + birthGanji + '생 · ' + summary + '</p>' +
      sizinLine +
      '<div class="bars">' +
        barRow('💰 재물운', money) +
        barRow('💘 연애운', love) +
        barRow('📚 갓생·커리어운', work) +
        barRow('💪 건강운', health) +
      '</div>' +
      '<div class="facts">' +
        '<div class="fact"><span>올해의 키워드</span><b>#' + keyword + '</b></div>' +
        '<div class="fact"><span>행운의 색</span><b><i class="swatch" style="background:' + color.c + '"></i>' + color.n + '</b></div>' +
        '<div class="fact"><span>행운의 숫자</span><b>' + luckyNum + ' · ' + luckyBonus + '</b></div>' +
        '<div class="fact"><span>행운의 아이템</span><b>' + item + '</b></div>' +
        '<div class="fact"><span>행운의 방향</span><b>🧭 ' + dir + '</b></div>' +
        '<div class="fact"><span>2027 찰떡 띠</span><b>' + matchShort + '</b></div>' +
      '</div>' +
      '<div class="month-strip">' +
        '<div class="month good"><span>💖 행운이 몰려오는 달</span><b>' + bestMonth + '월</b></div>' +
        '<div class="month caution"><span>🌙 조심조심, 쉬어 가는 달</span><b>' + careMonth + '월</b></div>' +
      '</div>' +
      '<ul class="adv-list">' +
        '<li><span class="adv-ico">💰</span><div><b>재물운</b><p>' + advMoney + '</p></div></li>' +
        '<li><span class="adv-ico">💘</span><div><b>연애운</b><p>' + advLove + '</p></div></li>' +
        '<li><span class="adv-ico">📚</span><div><b>갓생·커리어운</b><p>' + advWork + '</p></div></li>' +
        '<li><span class="adv-ico">💪</span><div><b>건강운</b><p>' + advHealth + '</p></div></li>' +
        '<li><span class="adv-ico">🐑</span><div><b>2027 찰떡 띠</b><p>' + matchLine + '</p></div></li>' +
      '</ul>' +
      '<blockquote class="res-quote">“' + quote + '”</blockquote>' +
      '<p class="res-note">※ 재미로 보는 운세 콘텐츠예요.</p>' +
    '</div>' +
    resultTail('fortune');

  el.hidden = false;

  // 공유 링크 구성
  const b = String(y) + String(m).padStart(2, '0') + String(d).padStart(2, '0');
  const params = { tab: 'fortune', b: b };
  if (h !== null) params.h = String(h).padStart(2, '0') + String(mi === null ? 0 : mi).padStart(2, '0');
  setShare('fortune', {
    text: '🔮 2027 신년운세: ' + y + '년생 ' + animal.n + '띠 총운 ' + total + '점! ' + F_BAND[band].t,
    url: buildShareUrl(params)
  });

  const resEl = el;
  try { resEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
}

/* ============================================================
   2) 🃏 오늘의 타로 카드 (메이저 아르카나 22장)
   ============================================================ */
const TAROT = [
  { emoji: '🃏', name: '0. 바보', en: 'The Fool',
    up: { kw: ['새로운 시작', '순수', '자유'], love: '설레는 첫걸음! 계산 없이 다가가도 좋은 날이에요.', money: '작게라도 새 시도에 투자해 볼 만해요. 욕심은 금물!', life: '미뤄 둔 그 일, 오늘 가볍게 시작해 보세요.' },
    rev: { kw: ['충동', '준비 부족', '망설임'], love: '들뜬 마음만 앞서지 않게, 상대 속도도 살펴 주세요.', money: '즉흥 지출 주의! 장바구니는 하루만 묵혀 두기.', life: '시작이 어렵다면 준비물부터 하나씩 챙겨 보세요.' } },
  { emoji: '🪄', name: 'I. 마법사', en: 'The Magician',
    up: { kw: ['재능', '실행력', '말의 힘'], love: '솔직한 한마디가 관계를 움직여요. 표현해 보세요.', money: '가진 것을 활용하면 수익으로 이어져요.', life: '오늘은 생각만 하던 것을 실행하기 딱 좋은 날!' },
    rev: { kw: ['산만함', '자책', '연기'], love: '말과 행동이 달라 보이지 않게, 진심만 전하세요.', money: '계획 없이 벌인 일은 정리부터. 우선순위를 정해요.', life: '능력이 부족한 게 아니에요. 하나만 골라 집중!' } },
  { emoji: '🌙', name: 'II. 여사제', en: 'The High Priestess',
    up: { kw: ['직관', '비밀', '차분함'], love: '말보다 눈치로 마음을 읽는 날. 조용히 기다려도 좋아요.', money: '충동구매 대신 한 번 더 생각하면 답이 보여요.', life: '혼자만의 조용한 시간이 답을 줘요.' },
    rev: { kw: ['예민함', '오해', '불안'], love: '혼자 추측하지 말고 직접 물어보세요.', money: '불안해서 하는 소비는 잠깐 멈추기.', life: '머릿속을 정리할 메모 한 장이면 충분해요.' } },
  { emoji: '🌷', name: 'III. 여황제', en: 'The Empress',
    up: { kw: ['풍요', '사랑', '감성'], love: '다정함이 매력이 돼요. 먼저 안부 한마디 건네 보세요.', money: '작은 사치가 기분을 좋게 해요. 합리적인 선에서 OK!', life: '몸과 마음에 좋은 걸 챙겨 주는 날. 맛있는 한 끼 어때요?' },
    rev: { kw: ['과보호', '소진', '정체'], love: '과한 간섭은 피하고, 내 마음도 돌봐 주세요.', money: '기분 전환용 소비는 예산 안에서만 살짝.', life: '남을 챙기다 지쳤다면 오늘은 나부터 챙기기!' } },
  { emoji: '👑', name: 'IV. 황제', en: 'The Emperor',
    up: { kw: ['안정', '계획', '리더십'], love: '믿음직한 모습이 통해요. 약속은 꼭 지키기!', money: '예산표·고정비 점검하기 딱 좋은 날이에요.', life: '계획 세우면 물 흐르듯 풀려요. 오늘의 할 일 3개만!' },
    rev: { kw: ['고집', '압박', '융통성'], love: '내 방식만 고집하면 다툼이 생길 수 있어요. 한 발 물러서기.', money: '원칙도 좋지만 상황에 맞게 조금 유연하게.', life: '완벽하게 안 하면 어때요? 70%만 해도 성공!' } },
  { emoji: '📜', name: 'V. 교황', en: 'The Hierophant',
    up: { kw: ['배움', '조언', '전통'], love: '주변의 조언이 도움이 돼요. 어른·선배의 말 한번 들어 보기.', money: '검증된 방법이 최고! 새 테크 말고 익숙한 길로.', life: '배우고 싶던 강의·책 하나 시작해 보세요.' },
    rev: { kw: ['고정관념', '변화', '나만의 길'], love: '남들 시선 말고, 두 사람만의 방식을 찾아보세요.', money: '관습대로만 하지 말고 비교해 보고 결정해요.', life: '나만의 방법을 시도해 볼 때! 틀을 깨도 좋아요.' } },
  { emoji: '💞', name: 'VI. 연인', en: 'The Lovers',
    up: { kw: ['설렘', '선택', '조화'], love: '심장이 두근! 솔직한 마음이 그대로 전해지는 날이에요.', money: '함께하는 지출·공동 계획에 좋은 기운이 들어와요.', life: '선택의 갈림길이라면 끌리는 쪽으로!' },
    rev: { kw: ['우유부단', '불화', '가치관 차이'], love: '오해는 NO! 마음 정리부터 시작해요.', money: '충동적 결정보다 비교 후 구매하기.', life: '결정을 미루다 더 힘들어져요. 하나만 골라요.' } },
  { emoji: '🏇', name: 'VII. 전차', en: 'The Chariot',
    up: { kw: ['돌진', '승리', '의지'], love: '적극 행보가 통하는 날! 먼저 연락해도 좋아요.', money: '목표한 금액이 있다면 달성하기 좋은 기운!', life: '운동·다이어트 시작하기 딱 좋은 날이에요.' },
    rev: { kw: ['조급함', '방향 상실', '과속'], love: '서두르면 역효과! 속도 조금만 줄여요.', money: '급하게 굴면 실수해요. 천천히 확인!', life: '방향이 헷갈리면 5분만 멈춰서 생각해 보세요.' } },
  { emoji: '🦁', name: 'VIII. 힘', en: 'Strength',
    up: { kw: ['용기', '인내', '부드러움'], love: '화내지 않고 다독여 주는 게 최고의 매력이에요.', money: '꾸준히 아낀 돈이 빛을 봐요. 지출 기록해 보기.', life: '어제의 나보다 1%만 더 해내면 이긴 거예요.' },
    rev: { kw: ['자신감 저하', '조급함', '짜증'], love: '감정 조절이 포인트. 화 나면 한 박자 쉬고 말해요.', money: '지갑 열기 전에 숨 한 번! 스트레스 쇼핑 금지.', life: '자신감이 안 느껴질 땐 잘한 일 3개 적어 보세요.' } },
  { emoji: '🕯️', name: 'IX. 은둔자', en: 'The Hermit',
    up: { kw: ['성찰', '휴식', '지혜'], love: '잠깐 혼자만의 시간도 괜찮아요. 마음을 정리해 봐요.', money: '소비 점검·가계부 정리하기 좋은 날.', life: '도서관·카페에서 조용히 공부하거나 독서 삼매경!' },
    rev: { kw: ['고립', '지나친 생각', '외로움'], love: '혼자 고민하지 말고 친구에게라도 수다 떨어 보세요.', money: '생각만 하지 말고 전문가·정보 검색 한 번.', life: '혼자 끙끙대지 말고 누군가에게 물어보세요.' } },
  { emoji: '🎡', name: 'X. 운명의 수레바퀴', en: 'Wheel of Fortune',
    up: { kw: ['행운', '전환점', '기회'], love: '예상치 못한 곳에서 인연이! 약속엔 열린 마음으로.', money: '뜻밖의 횡재운! 행운이 들어올 때 알차게!', life: '흐름이 좋은 날, 놓치지 말고 기회를 잡아요.' },
    rev: { kw: ['정체', '타이밍 미스', '변덕'], love: '흐름이 정체돼도 조급해 말아요. 때가 되면 와요.', money: '행운을 너무 믿지 말고 플랜 B도 준비.', life: '안 풀린다고 포기 금지! 방향만 슬쩍 틀어 보세요.' } },
  { emoji: '⚖️', name: 'XI. 정의', en: 'Justice',
    up: { kw: ['공평', '균형', '책임'], love: '공정한 대화가 관계를 튼튼하게 만들어요.', money: '계산·계약서 꼼꼼히 확인하면 문제없어요.', life: '노력한 만큼 돌아와요. 균형 잡힌 하루 보내기!' },
    rev: { kw: ['편견', '불균형', '회피'], love: '서운함은 미루지 말고 그때그때 표현해요.', money: '영수증·구독료 확인! 새는 돈을 잡아야 해요.', life: '공부·일 편식하지 말고 골고루 나눠서 해요.' } },
  { emoji: '🙃', name: 'XII. 매달린 사람', en: 'The Hanged Man',
    up: { kw: ['새로운 시각', '기다림', '정지'], love: '상대 입장에서 생각해 보면 해결의 실마리가 보여요.', money: '서두르지 말고 조건을 다시 따져 보세요.', life: '잠깐 쉬어 가도 괜찮아요. 쉬는 것도 능력!' },
    rev: { kw: ['미련', '답답함', '시간 낭비'], love: '매달려 있지 말고, 나를 아껴 줄 사람에게 집중하기.', money: '안 되는 투자·낭비엔 미련 두지 말고 정리!', life: '이제 그만 내려놓고 새 계획으로 넘어가요.' } },
  { emoji: '🦋', name: 'XIII. 죽음', en: 'Death',
    up: { kw: ['끝과 시작', '변화', '정리'], love: '묵은 감정 정리하면 새 인연이 들어올 자리가 생겨요.', money: '안 쓰는 구독·물건 정리하면 돈이 새요.', life: '옷장 정리·책상 정리하기 딱 좋은 날! 새 단장!' },
    rev: { kw: ['변화 거부', '미련', '지체'], love: '끝내야 할 건 끝내야 해요. 미련은 이제 놓아요.', money: '바꾸기 무섭다면 작은 것부터 천천히.', life: '변화가 두렵겠지만, 한 걸음만 바꿔 보세요.' } },
  { emoji: '🍵', name: 'XIV. 절제', en: 'Temperance',
    up: { kw: ['균형', '조화', '절제'], love: '서두르지 않고 천천히 알아 가는 관계가 잘 맞는 날.', money: '지출·저축 비율을 황금 비율로! 반반 세이브 추천.', life: '휴식과 일의 밸런스. 일찍 자고 일찍 일어나요!' },
    rev: { kw: ['과함', '불균형', '무절제'], love: '감정이 과열되지 않게 조절! 메시지는 정리 후 보내기.', money: '과소비·충동질러 주의! 필요한 것만 사기.', life: '밤샘·폭식 금지! 오늘은 마음 편히 쉬어요.' } },
  { emoji: '😈', name: 'XV. 악마', en: 'The Devil',
    up: { kw: ['유혹', '집착', '중독'], love: '설레이지만 속이 썩지 않게! 집착은 잠시 내려놔요.', money: '세일 문구에 속지 말고 정말 필요한가 자문하기.', life: '폰 시간·군것질, 오늘만 잠깐 줄여 보기!' },
    rev: { kw: ['해방', '극복', '자유'], love: '묶고 있던 마음의 부담을 훌훌 털어내요.', money: '빚·고정 지출 정리하면 숨통이 트여요.', life: '나쁜 습관 하나 끊으면 일주일이 달라 보여요.' } },
  { emoji: '⚡', name: 'XVI. 탑', en: 'The Tower',
    up: { kw: ['급변', '각성', '재정비'], love: '갑작스러운 일에도 당황 말고 평정심을 유지해요.', money: '예상 밖의 지출 대비! 비상금 확인해 두기.', life: '무너진 자리엔 새 집을 지을 수 있어요. 리셋 기회!' },
    rev: { kw: ['위기 모면', '지연', '내면의 혼란'], love: '터지기 전에 대화로 풀어 보세요. 작은 균열부터.', money: '작은 지출부터 틀어막기. 대사 한 번 해 보세요.', life: '완벽이 아니어도 괜찮아요. 지금 하는 것에 집중!' } },
  { emoji: '⭐', name: 'XVII. 별', en: 'The Star',
    up: { kw: ['희망', '치유', '영감'], love: '순수한 마음이 통하는 날! 설레는 마음을 담아 보내요.', money: '장기 목표·적금 플랜 세우기 좋은 날이에요.', life: '꿈·목표를 적어 보세요. 이룰 수 있다는 확신이 들어요.' },
    rev: { kw: ['기대치', '회의감', '지침'], love: '기대만큼 기대하지 말고, 있는 그대로에게 감사!', money: '꿈만 크니 현실 점검! 작은 금액부터 시작.', life: '지칠 땐 쉬세요. 별은 늘 그 자리에 있어요.' } },
  { emoji: '🌗', name: 'XVIII. 달', en: 'The Moon',
    up: { kw: ['감성', '상상', '불확실'], love: '알쏭달쏭한 마음! 상상은 잠깐 접고 확인하기.', money: '정보가 모호한 투자는 보류! 확실할 때 움직여요.', life: '꿈·감성 계열 창작에 영감이 솟는 날!' },
    rev: { kw: ['진실', '불안 해소', '명확함'], love: '오해가 풀리는 날! 솔직한 대화로 안개 걷기.', money: '숨은 지출을 찾아낼 수 있어요. 가계부 적기!', life: '혼란은 지나가요. 오늘은 마음 편히 쉬어도 OK!' } },
  { emoji: '☀️', name: 'XIX. 태양', en: 'The Sun',
    up: { kw: ['활력', '성공', '즐거움'], love: '웃음이 매력! 밝은 모습에 호감이 쏠려요.', money: '성과·보너스운! 기분 좋게 나눠 쓰고 저축도 챙겨요.', life: '에너지 만땅! 물놀이·산책 등 야외 활동 추천!' },
    rev: { kw: ['지침', '과시', '미룸'], love: '기분이 가라앉아도 괜찮아요. 솔직하게 말해 봐요.', money: '과시 소비는 NO! 자랑보다 알뜰이 이봐요.', life: '에너지가 떨어질 땐 잠깐 낮잠. 그게 갓생!' } },
  { emoji: '📯', name: 'XX. 심판', en: 'Judgement',
    up: { kw: ['부활', '소환', '각성'], love: '오래된 인연이 다시 이어질 수 있어요. 반가운 연락?', money: '밀린 정리·청구서 완납으로 홀가분해져요.', life: '다시 시작하기 좋은 날! 운동·공부 재도전!' },
    rev: { kw: ['후회', '게으름', '망설임'], love: '지난 일 후회 말고 앞으로의 나에 집중해요.', money: '미뤄 둔 서류·정산 하나만 오늘 끝내기.', life: '핑계는 이제 그만! 5분만이라도 실천해요.' } },
  { emoji: '🌍', name: 'XXI. 세계', en: 'The World',
    up: { kw: ['완성', '성취', '여정'], love: '사랑도 한 사이클 완성! 다음 스텝을 생각해요.', money: '목표 금액 달성! 잠깐 쉬며 축하해도 좋아요.', life: '프로젝트 마무리·돗깔이 좋아요. 스스로에게 박수!' },
    rev: { kw: ['마무리 필요', '미완', '다음 단계'], love: '관계 정리·확신이 필요할 때. 마음의 목소리를 말해요.', money: '마무리 안 된 돈 문제 하나만 정리해도 OK.', life: '끝내는 게 다음 시작을 알려 주는 날이에요!' } }
];

let tarotBusy = false;

function renderTarotResult(idx, rev) {
  const c = TAROT[idx];
  const o = rev ? c.rev : c.up;
  const ori = rev ? '역방향' : '정방향';

  const chips = o.kw.map(function (k) { return '<span class="chip">#' + k + '</span>'; }).join('');

  const el = $('#tarotResult');
  el.innerHTML =
    '<div class="res">' +
      '<div class="res-top">' +
        '<div class="res-emoji">' + c.emoji + '</div>' +
        '<div>' +
          '<p class="res-kicker">오늘의 타로 카드 · ' + ori + '</p>' +
          '<h3 class="res-title">' + c.name + '</h3>' +
          '<p class="res-sub">' + c.en + ' · ' + ori + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="chips">' + chips + '</div>' +
      '<ul class="adv-list">' +
        '<li><span class="adv-ico">💘</span><div><b>연애 한 줄</b><p>' + o.love + '</p></div></li>' +
        '<li><span class="adv-ico">💰</span><div><b>금전 한 줄</b><p>' + o.money + '</p></div></li>' +
        '<li><span class="adv-ico">🌱</span><div><b>갓생 한 줄</b><p>' + o.life + '</p></div></li>' +
      '</ul>' +
    '</div>' +
    resultTail('tarot');

  el.hidden = false;

  setShare('tarot', {
    text: '🃏 오늘의 타로 카드: ' + c.name + ' (' + ori + ') — ' + o.kw.join(' · '),
    url: buildShareUrl({ tab: 'tarot', c: String(idx) + (rev ? 'r' : 'u') })
  });
}

function drawTarot() {
  if (tarotBusy) return;
  tarotBusy = true;
  const card = $('#tarotCard');
  const hint = $('#tarotHint');
  const againBtn = $('#tarotAgain');
  const resEl = $('#tarotResult');

  card.classList.remove('is-flipped');
  card.classList.remove('is-rev');
  resEl.hidden = true;
  resEl.innerHTML = '';
  againBtn.hidden = true;
  hint.textContent = '카드를 섞는 중이에요... ✨';

  setTimeout(function () {
    card.classList.add('shuffling');
    setTimeout(function () {
      card.classList.remove('shuffling');
      const idx = Math.floor(Math.random() * TAROT.length);
      const rev = Math.random() < 0.3;
      const c = TAROT[idx];
      $('#tarotEmoji').textContent = c.emoji;
      $('#tarotName').textContent = c.name;
      $('#tarotOri').textContent = rev ? '역방향' : '정방향';
      card.classList.toggle('is-rev', rev);
      card.classList.add('is-flipped');
      renderTarotResult(idx, rev);
      hint.textContent = '오늘의 카드가 나왔어요!';
      againBtn.hidden = false;
      tarotBusy = false;
    }, 580);
  }, 260);
}

function restoreTarotFromQuery(c) {
  const m = /^(\d{1,2})([ur])$/.exec(c || '');
  if (!m) return false;
  const idx = parseInt(m[1], 10);
  const rev = m[2] === 'r';
  if (isNaN(idx) || idx < 0 || idx >= TAROT.length) return false;
  const card = $('#tarotCard');
  const c0 = TAROT[idx];
  $('#tarotEmoji').textContent = c0.emoji;
  $('#tarotName').textContent = c0.name;
  $('#tarotOri').textContent = rev ? '역방향' : '정방향';
  card.classList.toggle('is-rev', rev);
  card.classList.add('is-flipped');
  $('#tarotHint').textContent = '공유된 오늘의 카드예요! 다시 뽑아도 좋아요 😉';
  $('#tarotAgain').hidden = false;
  renderTarotResult(idx, rev);
  return true;
}

/* ============================================================
   3) 💘 2027 연애 스타일 & 이상형 테스트
   ============================================================ */
const LOVE_TYPES = [
  {
    emoji: '🚀', title: '직진 사랑꾼', sub: '좋아하면 못 참는 리얼 불도저',
    desc: '마음이 생기면 눈빛부터 달라지는 타입! 솔직한 표현이 무기예요.',
    style: '좋아하는 사람에게 먼저 다가가는 직진형. 고백도 먼저 하는 편이라 상대는 당신의 솔직함에 끌려요.',
    ideal: '표현이 확실하고, 당신의 속도를 즐겁게 따라와 주는 사람.',
    tip: '2027년엔 꾸준함을 한 스푼! 밀어붙이기만 하지 말고 상대 속도도 맞춰 주면 사랑이 오래가요.',
    matchName: '🌷 감성 무드메이커',
    matchDesc: '당신의 직진을 설렘으로 받아 주는 짝꿍',
    quote: '좋아하면 숨기지 마세요. 2027년의 설렘은 당신 편이에요!'
  },
  {
    emoji: '🎭', title: '밀당 고수', sub: '한 박자 여유의 썸 전략가',
    desc: '밀고 당기는 타이밍이 천재적! 상대가 더 궁금해지게 만드는 타입.',
    style: '답장 텀도 전략적으로 조절하는 밀당형. 다만 지나친 밀당은 상대를 지치게 할 수 있어요.',
    ideal: '당신의 밀당을 여유 있게 받아 치고, 결정적 순간엔 진심을 보여 주는 사람.',
    tip: '2027년엔 딱 한 번, 솔직한 좋아한다는 말을 먼저 해 보세요. 그 한마디가 행운을 부릅니다.',
    matchName: '📋 신뢰 안정형',
    matchDesc: '꾸준한 직진으로 당신의 마음을 열어 줄 짝꿍',
    quote: '밀고 당기다 보면, 어느새 그 사람이 먼저 안아 줄지도 몰라요 😉'
  },
  {
    emoji: '🌷', title: '감성 무드메이커', sub: '설렘 한 방울 얹는 분위기 장인',
    desc: '작은 순간도 특별하게 만드는 감성형! 섬세한 배려가 매력이에요.',
    style: '상대의 취향, 좋아하는 노래 한 곡까지 기억하는 섬세한 연인. 속마음이 쌓이면 혼자 삭히는 경향이 있어요.',
    ideal: '당신의 감성을 알아봐 주고, 마음 표현을 아끼지 않는 다정한 사람.',
    tip: '2027년엔 감정을 혼자 곱씹지 말고 솔직하게 말해 보세요. 표현할수록 관계가 깊어져요.',
    matchName: '🚀 직진 사랑꾼',
    matchDesc: '당신의 설렘을 확실하게 받아 주는 짝꿍',
    quote: '당신의 섬세함은 분명 누군가에게 최고의 선물이 될 거예요 💌'
  },
  {
    emoji: '📋', title: '신뢰 안정형', sub: '천천히 그러나 오래가는 든든 연인',
    desc: '한번 마음 주면 끝까지! 책임감과 약속으로 사랑을 쌓는 타입.',
    style: '천천히 알아 가는 신뢰형. 신중해서 첫 고백이 늦을 수 있지만, 한번 시작하면 가장 오래가는 연애를 해요.',
    ideal: '약속을 잘 지키고, 당신의 안정적인 사랑을 같은 마음으로 답해 주는 사람.',
    tip: '2027년엔 꼭 필요할 땐 먼저 다가가 보세요. 안정 속에 작은 설렘을 더하면 최고!',
    matchName: '🎭 밀당 고수',
    matchDesc: '당신의 꾸준함이 결국 마음을 열게 하는 짝꿍',
    quote: '천천히 가는 사랑이 결국 가장 멀리 가는 법이에요 🏠'
  }
];

const LOVE_QUIZ = [
  { q: '썸 타는 사람에게서 연락이 왔어요. 나의 첫 반응은?', opts: [
    { t: '바로 답장! 나도 보고 싶었어까지 보낸다 💨', k: 0 },
    { t: '30분~1시간 텀을 두고 여유롭게 답장 ✨', k: 1 },
    { t: '설레는 마음으로 문장을 세 번 고쳐 써서 답장 💌', k: 2 },
    { t: '무슨 말을 하고 싶은 건지 차분히 읽고 답장 🤔', k: 3 }
  ] },
  { q: '데이트 코스를 짤 때 나는?', opts: [
    { t: '일단 만나서 끌리는 대로! 즉흥이 최고 🎉', k: 0 },
    { t: '상대가 좋아할 포인트를 슬쩍 흘려 분위기 만들기 🎯', k: 1 },
    { t: '예쁜 카페·전시·노을 맛집까지 완벽하게 준비 🌇', k: 2 },
    { t: '가격·동선 다 계산한 실패 없는 가성비 코스 📝', k: 3 }
  ] },
  { q: '좋아하는 사람 앞에서 가장 자주 하는 말은?', opts: [
    { t: '나 너 좋아해! (진심 100%)', k: 0 },
    { t: '오늘은 왜 이렇게 연락이 없어~? (궁금하지만 쿨하게)', k: 1 },
    { t: '오늘 하늘 진짜 예쁘지 않아? 보고 싶었어 ☁️', k: 2 },
    { t: '밥은 먹었어? 무리하지 말고 푹 쉬어 🍲', k: 3 }
  ] },
  { q: '연애할 때 나의 갈등 해결 방식은?', opts: [
    { t: '일단 부딪혀서 바로 풀자! 그 자리에서 말해!', k: 0 },
    { t: '시간을 두고 상황을 봐요. 상대 반응을 살피며 조율 ✨', k: 1 },
    { t: '편지처럼 진심을 담아 조심스럽게 전해요 💌', k: 2 },
    { t: '차분하게 이유를 정리해 해결책을 함께 찾아요 📋', k: 3 }
  ] },
  { q: '이상형의 가장 큰 매력 포인트는?', opts: [
    { t: '표현이 확실하고 직진하는 사람! 🚀', k: 0 },
    { t: '밀당할 줄 알지만 결국 내게 오는 사람 🎭', k: 1 },
    { t: '공감 잘해 주고 분위기를 살려 주는 섬세한 사람 🌷', k: 2 },
    { t: '책임감 있고 약속 잘 지키는 든든한 사람 🏠', k: 3 }
  ] },
  { q: '2027년 연애에서 가장 바라는 것은?', opts: [
    { t: '떨리는 첫 고백, 바로 도전!', k: 0 },
    { t: '상대가 먼저 고백하게 만들기!', k: 1 },
    { t: '운명적인 순간 같은 설렘 가득한 연애', k: 2 },
    { t: '오래가고 안정적인 든든한 관계', k: 3 }
  ] }
];

/* ============================================================
   4) ✨ 2027 갓생·부자 유형 테스트
   ============================================================ */
const RICH_TYPES = [
  {
    emoji: '💰', title: '알뜰 모으기 달인', sub: '티끌 모아 태산 저축왕',
    desc: '작은 돈도 놓치지 않는 절약 고수! 통장 잔고가 쑥쑥 자라는 게 제일 신나요.',
    spend: '구매 전에 꼭 필요한지 따져 보고, 할인·적립도 현명하게 챙기는 절약형.',
    plan: '목표 금액이 있으면 자동이체·적금으로 꾸준히 쌓는 스타일. 모으는 재주가 있어요.',
    tip: '2027년 목표: 모으기만 하지 말고 나를 위한 행복 예산 한 줄 추가! 쓰는 기쁨도 챙겨요.',
    recName: '💰 2027 가계부·저축 챌린지 플래너',
    recDesc: '통장 쪼개기·저축 챌린지로 1년 계획 끝내기',
    quote: '아끼는 만큼 쌓이는 2027년이 될 거예요. 당신의 통장이 점점 반짝입니다!'
  },
  {
    emoji: '📊', title: '계획형 스마트 소비자', sub: '예산표 없이는 못 사는 분배 장인',
    desc: '예산표·가계부 없으면 잠이 안 오는 계획형! 쓰지만 똑똑하게 씁니다.',
    spend: '최저가 비교·쿠폰·적립까지 계산하고, 예산 범위 안에서만 움직이는 스마트 소비형.',
    plan: '월급날 예산 배분부터 시작! 고정비·변동비·저축을 나눠 계획대로 굴리는 타입.',
    tip: '2027년 목표: 계획에 여유 예산을 넣어 두기. 계획이 틀어져도 흔들리지 않아요!',
    recName: '🗂️ 2027 노션 라이프·가계부 OS 번들',
    recDesc: '노션 대시보드로 예산·일정 한 번에 관리',
    quote: '계획대로 흐르는 2027년! 사람들이 당신의 꼼꼼함을 제일 부러워해요 📊'
  },
  {
    emoji: '🎉', title: 'YOLO 소비형', sub: '좋으면 사는 행복 우선주의',
    desc: '지금 이 순간의 행복이 제일 중요! 즐기는 만큼 기분도 좋아지는 타입.',
    spend: '세일 알림에 바로 결제하는 편. 즐거움이 곧 돈 쓰는 기준이에요.',
    plan: '즉흥적인 지출이 많지만, 필요할 땐 꼭 챙기는 요즘 감각형.',
    tip: '2027년 목표: 지출의 10%만 미래의 나 통장으로! 즐기면서 모으는 기술을 익혀 봐요.',
    recName: '📅 2027 굿노트 올인원 플래너 합본',
    recDesc: '예쁜 플래너로 소비·일정 가볍게 기록 시작',
    quote: '인생은 한 번뿐! 2027년도 즐기면서, 살짝만 알뜰해져 볼까요? 🎉'
  },
  {
    emoji: '📈', title: '갓생 루틴 성장형', sub: '오늘의 나를 이기는 성장 루트',
    desc: '새벽 기상·운동·공부! 매일 성장하는 게 제일 짜릿한 갓생 대장.',
    spend: '목표 리스트에 있으면 투자하고, 아니면 패스하는 선택적 소비형.',
    plan: '루틴과 목표를 쪼개 하나씩 이뤄 나가는 자기관리력 최강자.',
    tip: '2027년 목표: 성장에만 몰두하지 말고 맛있는 보상 하나로 나를 칭찬해 주기!',
    recName: '📚 2027 스터디·시험 포커스 플래너',
    recDesc: 'D-Day 역산 학습 플래너로 2027 목표 달성!',
    quote: '오늘의 나를 이긴 사람은 2027년도 이깁니다. 그 페이스 그대로! 📈'
  }
];

const RICH_QUIZ = [
  { q: '월급·용돈이 들어오면 가장 먼저 하는 일은?', opts: [
    { t: '고정 저축부터 자동이체! 남은 돈으로 생활 💰', k: 0 },
    { t: '예산표 만들고 고정비·변동비 나눠서 배분 📊', k: 1 },
    { t: '일단 맛있는 거 먹고 생각한다 🍜', k: 2 },
    { t: '목표 적금·투자 계좌에 넣고 공부 계획부터 체크 📈', k: 3 }
  ] },
  { q: '세일 알림이 왔을 때 내 마음속은?', opts: [
    { t: '정말 필요한지 장바구니에 3일 넣고 고민 🤔', k: 0 },
    { t: '최저가 비교하고 쿠폰·적립까지 계산 📊', k: 1 },
    { t: '지금 안 사면 손해! 바로 결제 🛒', k: 2 },
    { t: '목표 리스트에 있는 거면 지출, 아니면 패스 ✋', k: 3 }
  ] },
  { q: '2027년 목표 중 가장 설레는 것은?', opts: [
    { t: '1억 모으기! 적금·저축 계좌 늘리기', k: 0 },
    { t: '가계부 쓰고 예산 안에서 똑똑하게 살기', k: 1 },
    { t: '재밌는 거 다 해 보기! 여행·맛집·취미', k: 2 },
    { t: '새벽 기상·운동·자격증으로 갓생 완성!', k: 3 }
  ] },
  { q: '계획대로 안 됐을 때 나는?', opts: [
    { t: '아깝지만 다음 달 저축 계획을 다시 짠다', k: 0 },
    { t: '달력·앱 다시 세팅하고 루틴을 수정한다 📋', k: 1 },
    { t: '그럴 수도 있지~ 내일의 나에게 맡긴다 😎', k: 2 },
    { t: '원인을 찾고 더 작게 쪼개서 다시 도전!', k: 3 }
  ] },
  { q: '예상치 못한 5만 원이 생기면?', opts: [
    { t: '저축 계좌로 고고! 💰', k: 0 },
    { t: '비상금·투자 예산 비율로 나눠서 넣기', k: 1 },
    { t: '갖고 싶던 거 하나 사고 남은 거로 디저트 🍰', k: 2 },
    { t: '책·강의·운동 등 나에게 투자하기 📚', k: 3 }
  ] },
  { q: '내 소비 습관과 가장 가까운 말은?', opts: [
    { t: '돈은 아끼는 만큼 모인다.', k: 0 },
    { t: '계획 없는 지출은 없다!', k: 1 },
    { t: '인생은 한 번뿐, 즐길 때 즐겨라!', k: 2 },
    { t: '돈도 갓생을 향해 성장해야 한다!', k: 3 }
  ] }
];

const quizState = {
  love: { step: 0, counts: [0, 0, 0, 0] },
  rich: { step: 0, counts: [0, 0, 0, 0] }
};

function quizData(kind) {
  return kind === 'love'
    ? { types: LOVE_TYPES, quiz: LOVE_QUIZ }
    : { types: RICH_TYPES, quiz: RICH_QUIZ };
}

function startQuiz(kind) {
  quizState[kind] = { step: 0, counts: [0, 0, 0, 0] };
  const intro = $('#' + kind + 'Intro');
  const qEl = $('#' + kind + 'Question');
  const resEl = $('#' + kind + 'ResultArea');
  if (intro) intro.hidden = true;
  if (resEl) { resEl.hidden = true; resEl.innerHTML = ''; }
  if (qEl) qEl.hidden = false;
  renderQuizQuestion(kind);
}

function renderQuizQuestion(kind) {
  const data = quizData(kind);
  const st = quizState[kind];
  const item = data.quiz[st.step];
  if (!item) return;
  $('#' + kind + 'Step').textContent = 'Q' + (st.step + 1) + ' / ' + data.quiz.length;
  $('#' + kind + 'Bar').style.width = Math.round((st.step / data.quiz.length) * 100) + '%';
  $('#' + kind + 'QText').textContent = item.q;
  const box = $('#' + kind + 'Options');
  let html = '';
  for (let i = 0; i < item.opts.length; i++) {
    html += '<button class="opt" type="button" data-qk="' + kind + '" data-opt="' + i + '">' +
      '<span class="opt-tag">' + 'ABCD'[i] + '</span><span>' + item.opts[i].t + '</span></button>';
  }
  box.innerHTML = html;
}

function answerQuiz(kind, optIdx) {
  const data = quizData(kind);
  const st = quizState[kind];
  const item = data.quiz[st.step];
  if (!item) return;
  const opt = item.opts[optIdx];
  if (!opt) return;
  st.counts[opt.k]++;
  st.step++;
  if (st.step >= data.quiz.length) {
    $('#' + kind + 'Bar').style.width = '100%';
    $('#' + kind + 'Question').hidden = true;
    let best = 0;
    for (let i = 1; i < st.counts.length; i++) {
      if (st.counts[i] > st.counts[best]) best = i;
    }
    renderQuizResult(kind, best, st.counts);
  } else {
    renderQuizQuestion(kind);
  }
}

function renderQuizResult(kind, typeIdx, counts, skipScroll) {
  const data = quizData(kind);
  const types = data.types;
  const t = types[typeIdx];
  if (!t) return;

  let barsHtml = '';
  if (counts) {
    const total = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
    barsHtml = '<div class="bars">';
    for (let i = 0; i < types.length; i++) {
      const pct = Math.round((counts[i] / total) * 100);
      barsHtml += '<div class="bar-row"><div class="bar-top"><span>' + types[i].emoji + ' ' + types[i].title + '</span><b>' + pct + '%</b></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div></div>';
    }
    barsHtml += '</div>';
  }

  let listHtml = '';
  let quoteText = t.quote;

  if (kind === 'love') {
    listHtml =
      '<li><span class="adv-ico">💘</span><div><b>연애 스타일</b><p>' + t.style + '</p></div></li>' +
      '<li><span class="adv-ico">💫</span><div><b>2027 이상형</b><p>' + t.ideal + '</p></div></li>' +
      '<li><span class="adv-ico">📅</span><div><b>2027 인연 포인트</b><p>' + t.tip + '</p></div></li>';
  } else {
    listHtml =
      '<li><span class="adv-ico">🛒</span><div><b>소비 성향</b><p>' + t.spend + '</p></div></li>' +
      '<li><span class="adv-ico">📋</span><div><b>계획 성향</b><p>' + t.plan + '</p></div></li>' +
      '<li><span class="adv-ico">💰</span><div><b>2027 부자·갓생 루틴</b><p>' + t.tip + '</p></div></li>';
  }

  const kicker = kind === 'love' ? '💘 2027 연애 스타일 · 이상형 테스트' : '✨ 2027 갓생·부자 유형 테스트';
  const boxLabel = kind === 'love' ? '찰떡 궁합' : '🎯 2027 추천 아이템';
  const boxValue = kind === 'love' ? t.matchName : t.recName;
  const boxDesc = kind === 'love' ? t.matchDesc : t.recDesc;

  const el = $('#' + kind + 'ResultArea');
  el.innerHTML =
    '<div class="res">' +
      '<div class="res-top">' +
        '<div class="res-emoji">' + t.emoji + '</div>' +
        '<div>' +
          '<p class="res-kicker">' + kicker + '</p>' +
          '<h3 class="res-title">' + t.title + '</h3>' +
          '<p class="res-sub">' + t.sub + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="res-desc">' + t.desc + '</p>' +
      barsHtml +
      '<ul class="adv-list">' + listHtml + '</ul>' +
      '<div class="match-box"><span>' + boxLabel + '</span><b>' + boxValue + '</b><em>' + boxDesc + '</em></div>' +
      '<blockquote class="res-quote">“' + quoteText + '”</blockquote>' +
    '</div>' +
    resultTail(kind, '<button class="btn btn-ghost" type="button" data-restart="' + kind + '" style="margin-top:8px">🔄 다시 테스트하기</button>');

  el.hidden = false;

  const shareText = kind === 'love'
    ? '💘 내 2027 연애 스타일: ' + t.emoji + ' ' + t.title + ' — ' + t.sub
    : '✨ 내 2027 갓생·부자 유형: ' + t.emoji + ' ' + t.title + ' — ' + t.sub;

  setShare(kind, {
    text: shareText,
    url: buildShareUrl({ tab: kind, r: String(typeIdx) })
  });

  if (!skipScroll) {
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }
}

/* ============================================================
   5) 🍀 오늘의 행운 뽑기 (날짜 시드 → 누구나 같은 결과)
   ============================================================ */
const L_COLORS = [
  { n: '라벤더', c: '#C8B6FF' }, { n: '버터 옐로', c: '#FFE08A' }, { n: '코랄 핑크', c: '#FF9FB2' },
  { n: '민트', c: '#A8EFD9' }, { n: '스카이 블루', c: '#A9D4FF' }, { n: '크림 화이트', c: '#FFF3E0' },
  { n: '체리 레드', c: '#FF6B81' }, { n: '피치', c: '#FFD3B6' }
];
const L_ITEMS = ['🧸 곰인형 키링', '🍋 레몬에이드', '🕯️ 캔들', '📒 작은 메모장', '🎧 좋아하는 노래', '🧦 새 양말', '☕ 따뜻한 라떼', '🌷 꽃 한 송이', '🎀 리본 핀', '📚 책 한 권', '🍫 초콜릿 한 조각', '💰 동전 지갑'];
const L_TIMES = ['오전 7~9시', '오전 9~11시', '오전 11시~오후 1시', '오후 1~3시', '오후 3~5시', '오후 5~7시', '오후 7~9시', '밤 9~11시'];
const L_PLACES = ['카페', '서점', '공원', '집 베란다', '편의점', '산책길', '빵집', '영화관', '미술관', '강아지 카페'];
const L_DIRS = ['동쪽', '서쪽', '남쪽', '북쪽', '남동쪽', '북서쪽', '남서쪽', '북동쪽'];
const L_MSGS = [
  '작은 용기 한 번이 오늘의 운을 올려 줘요. 🍀',
  '오늘 만나는 사람에게 먼저 웃어 보세요. 좋은 일이 따라와요!',
  '미뤄 둔 작은 할 일 하나만 끝내도 하루가 반짝여요 ✨',
  '달콤한 디저트 한 입이 오늘의 기운을 바꿔 줘요 🍰',
  '지갑을 열기 전에 세 번 생각하면 돈이 새지 않아요 💰',
  '사진 한 장 남기기! 오늘의 예쁜 순간을 담아 보세요 📸',
  '좋아하는 노래 한 곡으로 기분 좋은 시작을! 🎧',
  '오늘은 고민을 반으로 줄이고, 산책을 두 배로 늘려 봐요 🚶',
  '운이 좋은 날이에요. 작은 이벤트 한 번 어때요? 🎁',
  '새벽보다 아침이 좋은 날! 일찍 자고 일찍 일어나면 운이 열려요 🌅',
  '누군가에게 칭찬 한마디 건네면 두 배의 행운이 돌아와요 💌',
  '오늘의 행운은 정리에서 와요. 책상 정리 5분만! 🧹'
];

function kstNow() { return new Date(Date.now() + 9 * 60 * 60 * 1000); }
function kstDateStr() { return kstNow().toISOString().slice(0, 10); }
function fmtDateKo(dstr) {
  const parts = dstr.split('-');
  const y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return y + '년 ' + m + '월 ' + d + '일 (' + days[dt.getUTCDay()] + ')';
}

function renderLucky(dateStr, skipScroll) {
  const rnd = mulberry32(hashStr('lucky|' + dateStr));
  const score = 55 + Math.floor(rnd() * 45); // 55 ~ 99
  const color = L_COLORS[Math.floor(rnd() * L_COLORS.length)];
  const item = L_ITEMS[Math.floor(rnd() * L_ITEMS.length)];
  const num = 1 + Math.floor(rnd() * 9);
  const bonus = 10 + Math.floor(rnd() * 90);
  const time = L_TIMES[Math.floor(rnd() * L_TIMES.length)];
  const place = L_PLACES[Math.floor(rnd() * L_PLACES.length)];
  const dir = L_DIRS[Math.floor(rnd() * L_DIRS.length)];
  const msg = L_MSGS[Math.floor(rnd() * L_MSGS.length)];

  const el = $('#luckyResult');
  el.innerHTML =
    '<div class="res">' +
      '<div class="res-top">' +
        '<div class="res-emoji">🍀</div>' +
        '<div>' +
          '<p class="res-kicker">' + fmtDateKo(dateStr) + ' · 오늘의 행운</p>' +
          '<h3 class="res-title">오늘의 행운 카드</h3>' +
          '<p class="res-sub">누가 눌러도 같은 행운이 나와요!</p>' +
        '</div>' +
      '</div>' +
      '<div class="lucky-score"><b>' + score + '</b><span>점 · 오늘의 행운 지수</span></div>' +
      '<div class="facts lucky-facts">' +
        '<div class="fact"><span>오늘의 컬러</span><b><i class="swatch" style="background:' + color.c + '"></i>' + color.n + '</b></div>' +
        '<div class="fact"><span>행운 아이템</span><b>' + item + '</b></div>' +
        '<div class="fact"><span>행운의 숫자</span><b>' + num + ' · 보너스 ' + bonus + '</b></div>' +
        '<div class="fact"><span>행운의 시간</span><b>⏰ ' + time + '</b></div>' +
        '<div class="fact"><span>행운의 장소</span><b>📍 ' + place + '</b></div>' +
        '<div class="fact"><span>행운의 방향</span><b>🧭 ' + dir + '</b></div>' +
      '</div>' +
      '<blockquote class="res-quote">“' + msg + '”</blockquote>' +
      '<p class="res-note">※ 재미로 즐기는 오늘의 기운이에요. 내일 다시 뽑으면 새 행운이 와요!</p>' +
    '</div>' +
    resultTail('lucky');

  el.hidden = false;

  setShare('lucky', {
    text: '🍀 오늘의 행운: ' + score + '점 · ' + color.n + ' · ' + item + ' · 숫자 ' + num,
    url: buildShareUrl({ tab: 'lucky', d: dateStr })
  });

  if (!skipScroll) {
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }
}

function drawLucky() {
  renderLucky(kstDateStr(), false);
}

/* ============================================================
   쿼리 파라미터 복원 (공유 링크로 들어온 경우)
   ============================================================ */
function restoreFromQuery() {
  const q = new URLSearchParams(location.search);
  const tab = q.get('tab');

  if (q.get('c')) restoreTarotFromQuery(q.get('c'));

  if (q.get('b')) {
    const b = q.get('b');
    if (/^\d{8}$/.test(b)) {
      const y = parseInt(b.slice(0, 4), 10);
      const mo = parseInt(b.slice(4, 6), 10);
      const dd = parseInt(b.slice(6, 8), 10);
      const dim = new Date(y, mo, 0).getDate();
      if (y >= 1950 && y <= 2025 && mo >= 1 && mo <= 12 && dd >= 1 && dd <= dim) {
        let hh = null, mi = null;
        const h = q.get('h');
        if (h && /^\d{4}$/.test(h)) {
          const th = parseInt(h.slice(0, 2), 10);
          const tm = parseInt(h.slice(2, 4), 10);
          if (th >= 0 && th <= 23 && tm >= 0 && tm <= 59) { hh = th; mi = tm; }
        }
        $('#fYear').value = String(y);
        $('#fMonth').value = String(mo);
        fillDays();
        $('#fDay').value = String(dd);
        if (hh !== null) { $('#fHour').value = String(hh); $('#fMinute').value = String(mi); }
        renderFortune(y, mo, dd, hh, mi);
      }
    }
  }

  if (q.get('r') !== null && (tab === 'love' || tab === 'rich')) {
    const idx = parseInt(q.get('r'), 10);
    if (!isNaN(idx) && idx >= 0 && idx < 4) {
      const kind = tab;
      const intro = $('#' + kind + 'Intro');
      const qEl = $('#' + kind + 'Question');
      if (intro) intro.hidden = true;
      if (qEl) qEl.hidden = true;
      renderQuizResult(kind, idx, null, true);
    }
  }

  if (q.get('d')) {
    const d = q.get('d');
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) renderLucky(d, true);
  }
}

/* ============================================================
   초기화 & 이벤트
   ============================================================ */
function init() {
  initFortuneSelects();

  const form = $('#fortuneForm');
  if (form) form.addEventListener('submit', onFortuneSubmit);

  const tarotCard = $('#tarotCard');
  if (tarotCard) tarotCard.addEventListener('click', function () { if (!tarotBusy) drawTarot(); });
  const tarotAgain = $('#tarotAgain');
  if (tarotAgain) tarotAgain.addEventListener('click', drawTarot);

  const loveStart = $('#loveStart');
  if (loveStart) loveStart.addEventListener('click', function () { startQuiz('love'); });
  const richStart = $('#richStart');
  if (richStart) richStart.addEventListener('click', function () { startQuiz('rich'); });

  const luckyDraw = $('#luckyDraw');
  if (luckyDraw) luckyDraw.addEventListener('click', drawLucky);

  const luckyDate = $('#luckyDate');
  if (luckyDate) luckyDate.textContent = fmtDateKo(kstDateStr()) + ' · 오늘의 행운';

  // 클릭 위임
  document.addEventListener('click', function (ev) {
    const t = ev.target;
    if (!t || !t.closest) return;

    const s = t.closest('[data-share]');
    if (s) { doShare(s.dataset.share); return; }

    const c = t.closest('[data-copy]');
    if (c) { doCopy(c.dataset.copy); return; }

    const rs = t.closest('[data-restart]');
    if (rs) { startQuiz(rs.dataset.restart); return; }

    const opt = t.closest('.opt[data-qk]');
    if (opt) { answerQuiz(opt.dataset.qk, parseInt(opt.dataset.opt, 10)); return; }

    const card = t.closest('.theme-card');
    if (card && card.dataset.goto) { setTab(card.dataset.goto); return; }

    const tab = t.closest('.tab');
    if (tab && tab.dataset.tab) { setTab(tab.dataset.tab); return; }
  });

  // 해시로 탭 이동 지원
  window.addEventListener('hashchange', function () {
    const h = location.hash.replace('#', '');
    if (TABS.indexOf(h) !== -1) setTab(h, { silent: true, scroll: true });
  });

  // 쿼리 파라미터로 들어온 경우 복원 후 탭 이동
  restoreFromQuery();

  const q = new URLSearchParams(location.search);
  let initialTab = q.get('tab') || location.hash.replace('#', '') || 'fortune';
  if (TABS.indexOf(initialTab) === -1) initialTab = 'fortune';
  setTab(initialTab, { silent: true, scroll: false });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
