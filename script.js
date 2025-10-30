// 简易中文取名神器 + 八字五行加权 + UI优化（摘要/骨架/图标按钮/重置）
const STORAGE_FAV = 'name_gen_favorites_v1';

// 词库：按风格分组（为保证性能与质量，精选常见且寓意优雅的字）
const POOLS = {
  古风: ['清','远','风','临','墨','言','青','岚','杉','荷','霖','澈','宁','晏','珣','瑾','宸','曜','衡','修','亭','歌','舒','辞','念','之','承','尘','竹','舟','行','苏','顾','江','川','洛','云','月','星','辰'],
  诗词: ['若','安','之','兮','君','叶','初','微','如','晗','琪','锦','雯','意','素','绮','念','舒','清','雅','俞','嘉','思','茗','言','墨','白','斐','昭','兮','子','然','可','悦'],
  自然: ['林','森','泉','川','云','月','星','辰','海','澜','江','岚','秋','雨','风','雪','露','霜','岑','岱','柏','桐','槿','荷','竹','野','原','峰','岷','溪','潇','澄'],
  品质: ['仁','义','礼','智','信','诚','勇','和','雅','善','敏','勤','俭','俐','轩','朗','明','德','宁','睿','博','文','远','毅','卓','思','涵','瑜','珂','烽','昊','景','恒'],
  清新: ['清','新','怡','逸','悠','竹','荷','菡','芊','语','笑','可','妍','晴','柔','澜','沁','甜','安','宁','朵','沐','浅','澈','澺','湘','雪','露'],
  雅致: ['雅','致','涵','玥','姝','妍','娴','灵','婉','慧','宁','安','悠','若','嘉','淑','锦','靖','芸','洁','琴','舒','妙','语','依','可','悦','璟']
};

// 性别倾向字（用于权重加成）
const GENDER_WEIGHT = {
  男: ['宇','轩','晨','瀚','阳','睿','景','昊','骁','博','霆','舟','穆','行','弘','柏','川','铎','曜','衡','修','睿','恒','卓','毅'],
  女: ['诗','瑶','妍','悦','宁','欣','婉','仪','芷','可','晴','彤','菲','璇','灵','露','雪','薇','萱','霖','玥','依','舒','语','芊','娴']
};

// 简化：将常用字映射到五行（依据偏见字根与常用取名含义，不作学术保证）
const CHAR_ELEMENTS = {
  // 木
  '林':'木','森':'木','柏':'木','桐':'木','竹':'木','槿':'木','叶':'木','芊':'木','芷':'木','琴':'木','苏':'木','行':'木','顾':'木','青':'木','岚':'木','森':'木','杉':'木','荷':'木',
  // 火
  '炎':'火','焱':'火','煜':'火','烁':'火','烽':'火','曜':'火','晴':'火','晗':'火','昭':'火','景':'火','星':'火','晨':'火','晏':'火','露':'火','雪':'水', // 注：雪属水，露偏水，这里保留在水中
  // 土
  '岑':'土','岱':'土','原':'土','峰':'土','恒':'土','宸':'土','宁':'土','德':'土','琪':'土','靖':'土','珣':'土','修':'土','衡':'土',
  // 金
  '钧':'金','铎':'金','锐':'金','玥':'金','瑜':'金','珂':'金','璟':'金','言':'金','白':'金','朗':'金','卓':'金','轩':'金',
  // 水
  '泉':'水','川':'水','江':'水','海':'水','澜':'水','溪':'水','潇':'水','澄':'水','清':'水','远':'水','风':'水','雨':'水','云':'水','月':'水','辰':'水','潇':'水','澈':'水','湘':'水','沐':'水','怡':'水'
};

// 地支与五行映射（用于年支/时支）
const BRANCH_TO_ELEMENT = {
  子:'水', 丑:'土', 寅:'木', 卯:'木', 辰:'土', 巳:'火', 午:'火', 未:'土', 申:'金', 酉:'金', 戌:'土', 亥:'水'
};
// 生肖计算：年对应地支（近似算法）
const ZODIAC = ['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'];
const BRANCH_ORDER = ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'];

function getSelectedStyles() {
  const chips = document.querySelectorAll('#style-group .chip[aria-pressed="true"]');
  return Array.from(chips).map(el => el.dataset.style);
}

function toggleChip(e) {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  const pressed = chip.getAttribute('aria-pressed') === 'true';
  chip.setAttribute('aria-pressed', pressed ? 'false' : 'true');
  updateSummary();
}

function monthSeasonElement(month) {
  // 春2-4木，夏5-7火，秋8-10金，冬11-1水；土为四季末3、6、9、12略有增强
  if (month === 12 || month <= 1) return '水';
  if (month >= 2 && month <= 4) return '木';
  if (month >= 5 && month <= 7) return '火';
  if (month >= 8 && month <= 10) return '金';
  return '水';
}

function yearBranch(year) {
  // 1984甲子起，12年一轮，简化地支
  const base = 1984; // 甲子年
  const idx = (year - base) % 12;
  return BRANCH_ORDER[(idx + 12) % 12];
}

function hourBranch(hour) {
  // 子时 23:00-00:59；简化按两小时一支
  const ranges = [
    ['子',23,24],['丑',1,2],['寅',3,4],['卯',5,6],['辰',7,8],['巳',9,10],
    ['午',11,12],['未',13,14],['申',15,16],['酉',17,18],['戌',19,20],['亥',21,22]
  ];
  for (const [b, start, end] of ranges) {
    if (hour === 0) return '子';
    if (hour >= start && hour <= end) return b;
  }
  return '子';
}

function computeWuXingByBirth(dateStr, timeStr) {
  if (!dateStr) return null;
  try {
    const d = new Date(`${dateStr}T${timeStr || '00:00'}:00`);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const h = d.getHours();
    const weights = { 木:0, 火:0, 土:0, 金:0, 水:0 };
    // 年支元素
    const yb = yearBranch(y);
    weights[BRANCH_TO_ELEMENT[yb]] += 1.5;
    // 月份季节元素
    const se = monthSeasonElement(m);
    weights[se] += 1.2;
    // 时支元素
    const hb = hourBranch(h);
    weights[BRANCH_TO_ELEMENT[hb]] += 1.0;
    return weights;
  } catch(e) {
    return null;
  }
}

function suggestFavorElements(weights) {
  if (!weights) return [];
  const tuples = Object.entries(weights).sort((a,b)=>a[1]-b[1]);
  const lowestTwo = tuples.slice(0,2).map(t=>t[0]);
  return lowestTwo; // 简化：补短板为喜用参考
}

function describeWuXingAdvice(weights) {
  if (!weights) {
    return '未填写出生信息或解析失败。';
  }
  const fav = suggestFavorElements(weights);
  const tagHtml = (el)=>{
    const cls = {
      '木':'wuxing-wood', '火':'wuxing-fire', '土':'wuxing-earth', '金':'wuxing-metal', '水':'wuxing-water'
    }[el] || '';
    return `<span class="wuxing-tag ${cls}">${el}</span>`;
  };
  return `五行建议：偏弱 → <span class="wuxing-tags">${fav.map(tagHtml).join('')}</span>`;
}

function buildCandidatePool(styles, gender, baziEnabled, weights) {
  let pool = [];
  if (!styles || styles.length === 0) {
    Object.values(POOLS).forEach(arr => pool.push(...arr));
  } else {
    styles.forEach(s => pool.push(...(POOLS[s] || [])));
  }
  // 去重
  pool = Array.from(new Set(pool));
  // 性别权重：把倾向字重复加入增强概率
  if (gender && gender !== '不限') {
    const weightChars = GENDER_WEIGHT[gender] || [];
    weightChars.forEach(ch => {
      if (pool.includes(ch)) {
        for (let i = 0; i < 2; i++) pool.push(ch);
      }
    });
  }
  // 八字五行加权（简化版）：偏弱元素对应的字加权
  if (baziEnabled && weights) {
    const favors = suggestFavorElements(weights);
    const factor = 2; // 适度加权
    pool.forEach(ch => {
      const el = CHAR_ELEMENTS[ch];
      if (favors.includes(el)) {
        for (let i = 0; i < factor; i++) pool.push(ch);
      }
    });
  }
  return pool;
}

function randPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function isRepeatChar(surname, ch) { return !!(surname && ch && surname.includes(ch)); }

function composeName(surname, pool, length) {
  if (!pool.length) return null;
  if (length === 1) {
    let c1 = randPick(pool); let i=0;
    while (isRepeatChar(surname, c1) && i++ < 20) c1 = randPick(pool);
    return surname + c1;
  } else {
    let c1 = randPick(pool), c2 = randPick(pool); let i=0;
    while ((c1 === c2 || isRepeatChar(surname, c1) || isRepeatChar(surname, c2)) && i++ < 40) {
      c1 = randPick(pool); c2 = randPick(pool);
    }
    if (Math.random() < 0.25) c2 = randPick(pool);
    return surname + c1 + c2;
  }
}

function styleMeaning(styles, extraNote) {
  const map = {
    古风: '古雅含蓄，意境悠远', 诗词: '取自诗词，文雅有底蕴', 自然: '源于自然，清新灵动', 品质: '彰显品格，寓意美好', 清新: '清澈明朗，舒雅轻盈', 雅致: '温柔恬静，含而不露'
  };
  const txt = styles && styles.length ? styles.map(s => map[s] || s).join(' · ') : '综合风格，平衡好听与寓意';
  return extraNote ? `${txt}（${extraNote}）` : txt;
}

// 加权评分：五行（70%）、音律（20%）、寓意（10%）
function scoreWuXing(givenChars, baziEnabled, weights) {
  if (!baziEnabled || !weights) return 50; // 未启用则中性评分
  const favors = suggestFavorElements(weights);
  if (!givenChars.length) return 50;
  let sum = 0;
  givenChars.forEach(ch => {
    const el = CHAR_ELEMENTS[ch];
    if (!el) sum += 0.5; // 未知元素给中性分
    else if (favors.includes(el)) sum += 1; // 偏弱五行补强加分
    else sum += 0.2; // 非偏弱元素少量分
  });
  const base = (sum / givenChars.length) * 100;
  // 若两字均为偏弱元素，略微上浮
  if (givenChars.length >= 2) {
    const allFavor = givenChars.every(ch => favors.includes(CHAR_ELEMENTS[ch]));
    if (allFavor) return Math.min(100, base + 5);
  }
  return Math.min(100, base);
}

function scorePhonology(givenChars) {
  // 简化音律：
  // - 双字名字符不相同加分
  // - 两字五行不同形成对比，节奏更佳
  // - 单字名给较高基础
  if (!givenChars.length) return 60;
  if (givenChars.length === 1) return 80;
  let score = 60;
  const [c1, c2] = givenChars;
  if (c1 !== c2) score += 15; // 避免重复字
  const e1 = CHAR_ELEMENTS[c1], e2 = CHAR_ELEMENTS[c2];
  if (e1 && e2 && e1 !== e2) score += 25; // 五行不同，形成对比
  if (e1 && e2 && e1 === e2 && c1 === c2) score -= 10; // 完全重复小幅扣分
  return Math.max(0, Math.min(100, score));
}

function scoreMeaning(styles) {
  // 简化寓意：有风格则更明确；品质/诗词/雅致略加分
  const base = (styles && styles.length) ? (styles.length >= 2 ? 95 : 85) : 60;
  let bonus = 0;
  ['品质','诗词','雅致'].forEach(s => { if (styles && styles.includes(s)) bonus += 3; });
  return Math.min(100, base + bonus);
}

function computeTotalScore(surname, fullName, styles, baziEnabled, weights) {
  const given = fullName.slice(surname.length);
  const givenChars = Array.from(given);
  const wx = scoreWuXing(givenChars, baziEnabled, weights);
  const ph = scorePhonology(givenChars);
  const me = scoreMeaning(styles);
  return Math.round(wx * 0.7 + ph * 0.2 + me * 0.1);
}

function skeletonCards(count = 8) {
  return Array.from({ length: count }).map(() => `
    <li class="card skeleton">
      <div class="card__main shine">
        <div class="card__title"></div>
        <div class="card__meta"><span class="tag"></span><span class="tag"></span></div>
        <div class="card__desc"></div>
      </div>
      <div class="card__actions">
        <button class="icon-btn" aria-label="加载中"></button>
        <button class="icon-btn" aria-label="加载中"></button>
      </div>
    </li>
  `).join('');
}

function generateNames() {
  const surname = (document.getElementById('surname').value || '').trim();
  const gender = document.getElementById('gender').value;
  const length = parseInt(document.getElementById('length').value, 10) || 2;
  const styles = getSelectedStyles();
  const baziEnabled = document.getElementById('enable-bazi').checked;
  const birthDate = document.getElementById('birth-date').value;
  const birthTime = document.getElementById('birth-time').value;

  const weights = baziEnabled ? computeWuXingByBirth(birthDate, birthTime) : null;
  const pool = buildCandidatePool(styles, gender, baziEnabled, weights);

  // 更新五行建议展示
  const adviceEl = document.getElementById('wuxing-advice');
  adviceEl.innerHTML = baziEnabled ? describeWuXingAdvice(weights) : '';

  // 生成前展示骨架，并禁用按钮
  const ul = document.getElementById('name-results');
  const genBtn = document.getElementById('generate');
  genBtn.disabled = true;
  ul.innerHTML = skeletonCards();

  // 同步生成，短暂延迟以体现骨架过渡
  setTimeout(() => {
    const set = new Set(); const names = []; let tries = 0;
    while (names.length < 20 && tries < 400) {
      const nm = composeName(surname || '', pool, length);
      tries++; if (!nm || set.has(nm)) continue; set.add(nm);
      const favors = baziEnabled && weights ? suggestFavorElements(weights) : [];
      const extraNote = favors.length ? `偏弱五行倾向：${favors.join('、')}` : '';
      const score = computeTotalScore(surname || '', nm, styles, baziEnabled, weights);
      names.push({ name: nm, styles, meaning: styleMeaning(styles, extraNote), score });
    }
    // 排序：按得分从高到低
    names.sort((a, b) => b.score - a.score);
    renderResults(names);
    updateSummary();
    genBtn.disabled = false;
  }, 160);
}

function resultItemTemplate(item) {
  return `
    <li class="card" data-name="${item.name}">
      <div class="card__main">
        <div class="card__title">${item.name}</div>
        <div class="card__meta">
          <span class="tag">${item.score} 分</span>
          ${item.styles && item.styles.length ? item.styles.map(s => `<span class=\"tag tag--muted\">${s}</span>`).join('') : '<span class="tag tag--muted">综合</span>'}
        </div>
        <div class="card__desc">${item.meaning}</div>
      </div>
      <div class="card__actions">
        <button class="icon-btn copy-btn" aria-label="复制">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2"></rect>
            <rect x="2" y="2" width="13" height="13" rx="2"></rect>
          </svg>
        </button>
        <button class="icon-btn fav-btn" aria-label="收藏">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
    </li>
  `;
}

function renderResults(items) {
  const ul = document.getElementById('name-results');
  ul.innerHTML = items.map(resultItemTemplate).join('');
}

function getFavorites() { try { const raw = localStorage.getItem(STORAGE_FAV); return raw ? JSON.parse(raw) : []; } catch (e) { return []; } }
function saveFavorites(list) { localStorage.setItem(STORAGE_FAV, JSON.stringify(list)); }

function renderFavorites() {
  const favs = getFavorites(); const ul = document.getElementById('favorites');
  if (!favs.length) { ul.innerHTML = '<li class="card"><div class="card__main"><div class="card__desc">暂无收藏</div></div></li>'; updateSummary(); return; }
  ul.innerHTML = favs.map(nm => `
    <li class="card" data-name="${nm}">
      <div class="card__main">
        <div class="card__title">${nm}</div>
      </div>
      <div class="card__actions">
        <button class="icon-btn copy-btn" aria-label="复制">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2"></rect>
            <rect x="2" y="2" width="13" height="13" rx="2"></rect>
          </svg>
        </button>
        <button class="icon-btn remove-fav-btn" aria-label="移除">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18"></path>
            <path d="M8 6V4h8v2"></path>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
            <path d="M10 11v6"></path>
            <path d="M14 11v6"></path>
          </svg>
        </button>
      </div>
    </li>`).join('');
  updateSummary();
}

function handleResultClick(e) {
  const li = e.target.closest('.card'); if (!li) return; const name = li.dataset.name;
  if (e.target.closest('.copy-btn')) { navigator.clipboard.writeText(name).then(() => toast(`已复制：${name}`)); }
  else if (e.target.closest('.fav-btn')) {
    const favs = getFavorites(); if (!favs.includes(name)) { favs.unshift(name); saveFavorites(favs); renderFavorites(); toast('已加入收藏'); } else { toast('已在收藏中'); }
  }
}

function handleFavClick(e) {
  const li = e.target.closest('.card'); if (!li) return; const name = li.dataset.name;
  if (e.target.closest('.copy-btn')) { navigator.clipboard.writeText(name).then(() => toast(`已复制：${name}`)); }
  else if (e.target.closest('.remove-fav-btn')) { const favs = getFavorites().filter(n => n !== name); saveFavorites(favs); renderFavorites(); toast('已移除收藏'); }
}

function clearFavorites() { saveFavorites([]); renderFavorites(); toast('收藏已清空'); }

function toast(msg) {
  const div = document.createElement('div'); div.className = 'toast'; div.textContent = msg; document.body.appendChild(div);
  setTimeout(() => div.classList.add('show'), 10);
  setTimeout(() => { div.classList.remove('show'); setTimeout(() => div.remove(), 200); }, 1800);
}

function encodeConfigToUrl() {
  const surname = (document.getElementById('surname').value || '').trim();
  const gender = document.getElementById('gender').value;
  const length = document.getElementById('length').value;
  const styles = getSelectedStyles();
  const birthDate = document.getElementById('birth-date').value || '';
  const birthTime = document.getElementById('birth-time').value || '';
  const bazi = document.getElementById('enable-bazi').checked ? '1' : '0';
  const params = new URLSearchParams({ surname, gender, length, styles: styles.join(','), birthDate, birthTime, bazi });
  const url = `${location.origin}${location.pathname}?${params.toString()}`;
  navigator.clipboard.writeText(url).then(() => toast('链接已复制'));
}

function applyConfigFromUrl() {
  const usp = new URLSearchParams(location.search);
  const surname = usp.get('surname') || '';
  const gender = usp.get('gender') || '不限';
  const length = usp.get('length') || '2';
  const styles = (usp.get('styles') || '').split(',').filter(Boolean);
  const birthDate = usp.get('birthDate') || '';
  const birthTime = usp.get('birthTime') || '';
  const bazi = usp.get('bazi') === '1';

  document.getElementById('surname').value = surname;
  document.getElementById('gender').value = gender;
  document.getElementById('length').value = length;
  document.getElementById('birth-date').value = birthDate;
  document.getElementById('birth-time').value = birthTime;
  document.getElementById('enable-bazi').checked = bazi;

  const chips = document.querySelectorAll('#style-group .chip');
  chips.forEach(ch => {
    ch.setAttribute('aria-pressed', styles.includes(ch.dataset.style) ? 'true' : 'false');
  });

  const adviceEl = document.getElementById('wuxing-advice');
  adviceEl.innerHTML = bazi ? describeWuXingAdvice(computeWuXingByBirth(birthDate, birthTime)) : '';
  updateSummary();
}

function resetConfig() {
  document.getElementById('surname').value = '';
  document.getElementById('gender').value = '不限';
  document.getElementById('length').value = '2';
  document.getElementById('birth-date').value = '';
  document.getElementById('birth-time').value = '';
  document.getElementById('enable-bazi').checked = false;
  document.querySelectorAll('#style-group .chip').forEach(ch => ch.setAttribute('aria-pressed','false'));
  document.getElementById('wuxing-advice').innerHTML = '';
  document.getElementById('name-results').innerHTML = '';
  updateSummary();
  toast('已重置配置');
}

function updateSummary() {
  const styles = getSelectedStyles();
  const gender = document.getElementById('gender').value;
  const length = document.getElementById('length').value;
  const favCount = getFavorites().length;
  const bazi = document.getElementById('enable-bazi').checked;
  const resultCount = document.querySelectorAll('#name-results .card').length;
  const summaryEl = document.getElementById('result-summary');
  const parts = [];
  parts.push(`已生成 ${resultCount || 0} 个`);
  parts.push(`风格 ${styles.length || 0} 项`);
  parts.push(`收藏 ${favCount}`);
  parts.push(`${gender}/${length}字`);
  parts.push(`八字${bazi ? '启用' : '关闭'}`);
  summaryEl.textContent = parts.join(' · ');
}

function bindEvents() {
  document.getElementById('generate').addEventListener('click', generateNames);
  document.getElementById('copy-link').addEventListener('click', encodeConfigToUrl);
  document.getElementById('clear-fav').addEventListener('click', clearFavorites);
  document.getElementById('name-results').addEventListener('click', handleResultClick);
  document.getElementById('favorites').addEventListener('click', handleFavClick);
  document.getElementById('style-group').addEventListener('click', toggleChip);
  document.getElementById('reset').addEventListener('click', resetConfig);
  document.getElementById('enable-bazi').addEventListener('change', () => {
    const birthDate = document.getElementById('birth-date').value;
    const birthTime = document.getElementById('birth-time').value;
    const adviceEl = document.getElementById('wuxing-advice');
    const enabled = document.getElementById('enable-bazi').checked;
    adviceEl.innerHTML = enabled ? describeWuXingAdvice(computeWuXingByBirth(birthDate, birthTime)) : '';
    updateSummary();
  });
  ['birth-date','birth-time','gender','length'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      if (id === 'birth-date' || id === 'birth-time') {
        if (!document.getElementById('enable-bazi').checked) return;
        const birthDate = document.getElementById('birth-date').value;
        const birthTime = document.getElementById('birth-time').value;
        const adviceEl = document.getElementById('wuxing-advice');
        adviceEl.innerHTML = describeWuXingAdvice(computeWuXingByBirth(birthDate, birthTime));
      }
      updateSummary();
    });
  });
}

(function init() {
  applyConfigFromUrl();
  bindEvents();
  renderFavorites();
  updateSummary();
})();