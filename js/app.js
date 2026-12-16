import { translations } from './i18n.js';

let currentLang = localStorage.getItem('densaak_lang') || 'ru';
let regionsData = [];
let institutionsData = [];

// DEMO-данные для возрастной навигации
const ageGuides = {
  children: {
    title: "Дети и подростки (0–18 лет)",
    items: [
      "Бесплатное наблюдение педиатра и вакцинация по национальному календарю в ЦСМ/ЦОВП (Программа госгарантий, ФОМС КР).",
      "Школы ментального здоровья и профилактика для подростков в рамках программ Минздрава КР и ЮНИСЕФ.",
      "Право на сопровождение родителей и конфиденциальность медицинских данных несовершеннолетних."
    ]
  },
  adults: {
    title: "Взрослые (18–59 лет)",
    items: [
      "Приписка к семейному врачу в ЦСМ по месту фактического проживания (независимо от прописки).",
      "Скрининги и базовые лабораторные анализы по направлению семейного врача при наличии полиса ОМС.",
      "Льготное лекарственное обеспечение по Дополнительной программе ОМС при хронических заболеваниях."
    ]
  },
  seniors: {
    title: "Пожилые люди (60+ лет)",
    items: [
      "Пенсионеры КР относятся к застрахованной категории граждан в системе ОМС.",
      "Бесплатная амбулаторная помощь в ЦСМ и льготные условия при плановой госпитализации по направлению.",
      "Регулярный контроль артериального давления, уровня сахара и профилактика осложнений ССЗ."
    ]
  }
};

// DEMO-данные форума
const defaultForumPosts = [
  {
    author: "Айгуль (Нарын)",
    city: "Нарын",
    tag: "#ОМС",
    question: "Подскажите, можно ли приписаться к ЦСМ в Бишкеке, если постоянная прописка в Нарынской области?",
    doctorReply: "Верифицированный специалист (DEMO): Да, приписка к ЦСМ осуществляется по месту фактического проживания. Обратитесь в регистратуру выбранного ЦСМ с паспортом.",
    userReply: "Опыт пациента (DEMO): Приписалась за 10 минут по месту аренды квартиры, направление к узкому специалисту выдали бесплатно."
  },
  {
    author: "Руслан (Ош)",
    city: "Ош",
    tag: "#Педиатрия",
    question: "Куда звонить, если в поликлинике требуют оплату за базовый анализ крови ребёнку?",
    doctorReply: "Верифицированный специалист (DEMO): Дети до 16 лет входят в льготную категорию по Программе госгарантий. Вы можете уточнить перечень бесплатных анализов по горячей линии ФОМС 113.",
    userReply: "Опыт пациента (DEMO): Позвонили на 113, оператор сразу объяснил, какие анализы входят в базовый пакет по направлению педиатра."
  }
];

async function init() {
  applyLanguage(currentLang);
  setupCopyButtons();
  setupMobileMenu();
  setupAgeTabs();
  setupProtoTabs();
  setupAIChat();
  setupPGGNavigator();

  const [regRes, instRes] = await Promise.all([
    fetch('data/regions.json'),
    fetch('data/institutions.json')
  ]);
  regionsData = await regRes.json();
  institutionsData = await instRes.json();

  renderRegions();
  renderStatsChart();
  populateRegionFilter();
  renderCatalog();
  setupCatalogFilters();
  renderForum();
  setupForumForm();
}

function applyLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('densaak_lang', lang);
  document.documentElement.lang = lang === 'kg' ? 'ky' : 'ru';
  const dict = translations[lang] || translations.ru;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (dict[key]) el.textContent = dict[key];
  });
}

document.getElementById('langToggle').addEventListener('click', () => {
  applyLanguage(currentLang === 'ru' ? 'kg' : 'ru');
});

function setupCopyButtons() {
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const num = btn.getAttribute('data-copy');
      try {
        await navigator.clipboard.writeText(num);
        btn.textContent = '✅';
        setTimeout(() => (btn.textContent = '📋'), 1500);
      } catch {
        alert(`Номер экстренной службы: ${num}`);
      }
    });
  });
}

function setupMobileMenu() {
  const burger = document.getElementById('menuToggle');
  const nav = document.querySelector('.main-nav');
  burger.addEventListener('click', () => nav.classList.toggle('open'));
}

function setupAgeTabs() {
  const tabs = document.querySelectorAll('.age-tab');
  const container = document.getElementById('ageContent');

  function renderAge(key) {
    const data = ageGuides[key];
    container.innerHTML = `
      <h4>${data.title}</h4>
      <ul>${data.items.map((item) => `<li>${item}</li>`).join('')}</ul>
    `;
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      renderAge(tab.dataset.age);
    });
  });

  renderAge('children');
}

function renderRegions() {
  const btnWrap = document.getElementById('regionButtons');
  const detailWrap = document.getElementById('regionDetail');

  function selectRegion(region) {
    document.querySelectorAll('.region-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.id === region.id);
    });
    detailWrap.innerHTML = `
      <span class="stat-badge official">${region.source}</span>
      <h3>${region.name}</h3>
      <p><strong>Организаций в системе ОМС:</strong> ${region.orgsTotal}</p>
      <p>${region.summary}</p>
      <p class="small-note">${region.note}</p>
      <button type="button" class="btn btn-primary" id="jumpToRegionCatalog">Показать учреждения региона в прототипе</button>
    `;

    document.getElementById('jumpToRegionCatalog').addEventListener('click', () => {
      const select = document.getElementById('regionFilter');
      select.value = region.name;
      renderCatalog();
      document.getElementById('prototype').scrollIntoView({ behavior: 'smooth' });
    });
  }

  btnWrap.innerHTML = regionsData
    .map(
      (r) => `
      <button type="button" class="region-btn" data-id="${r.id}">
        <div>${r.name}</div>
        <small>${r.orgsTotal} орг. ОМС</small>
      </button>`
    )
    .join('');

  btnWrap.querySelectorAll('.region-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = regionsData.find((r) => r.id === btn.dataset.id);
      if (found) selectRegion(found);
    });
  });

  if (regionsData[0]) selectRegion(regionsData[0]);
}

function renderStatsChart() {
  const chart = document.getElementById('regionChart');
  const max = Math.max(...regionsData.map((r) => r.orgsTotal), 1);
  chart.innerHTML = regionsData
    .map(
      (r) => `
      <div class="bar-row">
        <span>${r.name}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${Math.round((r.orgsTotal / max) * 100)}%"></div>
        </div>
        <strong>${r.orgsTotal}</strong>
      </div>`
    )
    .join('');
}

function setupProtoTabs() {
  const tabs = document.querySelectorAll('.proto-tab');
  const panels = document.querySelectorAll('.proto-panel');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      panels.forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
    });
  });
}

function populateRegionFilter() {
  const select = document.getElementById('regionFilter');
  regionsData.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r.name;
    opt.textContent = r.name;
    select.appendChild(opt);
  });
}

function setupCatalogFilters() {
  ['searchInput', 'regionFilter', 'typeFilter'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderCatalog);
  });
}

function renderCatalog() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const region = document.getElementById('regionFilter').value;
  const type = document.getElementById('typeFilter').value;
  const savedVotes = JSON.parse(localStorage.getItem('densaak_votes') || '{}');

  const filtered = institutionsData.filter((item) => {
    const matchQuery =
      item.name.toLowerCase().includes(query) ||
      item.region.toLowerCase().includes(query) ||
      item.doctor.toLowerCase().includes(query);
    const matchRegion = region === 'all' || item.region === region;
    const matchType = type === 'all' || item.type === type;
    return matchQuery && matchRegion && matchType;
  });

  const grid = document.getElementById('catalogGrid');
  if (!filtered.length) {
    grid.innerHTML = `<p>По выбранным фильтрам демонстрационных карточек не найдено. Попробуйте выбрать «Все регионы».</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((item) => {
      const extra = savedVotes[item.id] || 0;
      return `
      <article class="clinic-card">
        <span class="demo-tag">DEMO • Неофициальные данные</span>
        <h3>${item.name}</h3>
        <p><strong>Регион:</strong> ${item.region} • <strong>Тип:</strong> ${item.type}</p>
        <p><strong>Адрес:</strong> ${item.address}</p>
        <p><strong>Телефон:</strong> <a href="tel:${item.phone.replace(/[^+\d]/g, '')}">${item.phone}</a></p>
        <p><strong>Специалист:</strong> ${item.doctor}</p>
        <div class="review-mini">
          <span>⭐ ${item.rating} (${item.votes + extra} отзывов DEMO)</span>
          <button type="button" class="preset-btn vote-btn" data-id="${item.id}">+ Оценить</button>
        </div>
      </article>`;
    })
    .join('');

  grid.querySelectorAll('.vote-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const votes = JSON.parse(localStorage.getItem('densaak_votes') || '{}');
      votes[id] = (votes[id] || 0) + 1;
      localStorage.setItem('densaak_votes', JSON.stringify(votes));
      renderCatalog();
    });
  });
}

function setupAIChat() {
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const box = document.getElementById('chatMessages');

  function appendMsg(text, cls) {
    const div = document.createElement('div');
    div.className = `msg ${cls}`;
    div.innerHTML = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function processPrompt(prompt) {
    appendMsg(prompt, 'user');
    const lower = prompt.toLowerCase();
    const redFlags = ['боль в груди', 'одышка', 'потеря сознания', 'кровотечение', 'инсульт', 'задыха'];
    if (redFlags.some((flag) => lower.includes(flag))) {
      appendMsg(
        '🚨 <strong>ОБНАРУЖЕН КРАСНЫЙ ФЛАГ!</strong> Описанные симптомы могут требовать немедленной медицинской помощи. Позвоните в скорую помощь <a href="tel:103">103</a> или единую службу спасения <a href="tel:112">112</a>.',
        'bot alert'
      );
      return;
    }

    if (lower.includes('пгг') || lower.includes('бесплатн') || lower.includes('омс')) {
      appendMsg(
        'По Программе государственных гарантий (ПГГ, Постановление КМ №493) приём семейного врача в ЦСМ/ЦОВП по месту приписки и базовые анализы по его направлению предоставляются бесплатно при наличии полиса ОМС. Уточнить перечень можно по номеру ФОМС <a href="tel:113">113</a>. (Справочная информация, не заменяет консультацию врача).',
        'bot'
      );
      return;
    }

    appendMsg(
      'Чек-лист перед приёмом у семейного врача: 1) Запишите, когда появились симптомы и что их усиливает. 2) Возьмите паспорт и полис ОМС (или документ льготника). 3) Уточните, какие обследования входят в пакет ПГГ. Напоминаем: AI-навигатор не ставит диагнозы.',
      'bot'
    );
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    input.value = '';
    processPrompt(val);
  });

  document.querySelectorAll('.preset-btn[data-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => processPrompt(btn.dataset.prompt));
  });
}

function renderForum() {
  const saved = JSON.parse(localStorage.getItem('densaak_forum') || 'null') || defaultForumPosts;
  const list = document.getElementById('forumList');
  list.innerHTML = saved
    .map(
      (p) => `
      <article class="forum-post">
        <div><strong>${p.author}</strong> • <span>${p.city}</span> • <span class="demo-tag">${p.tag}</span></div>
        <p><strong>Вопрос:</strong> ${p.question}</p>
        <p><span class="verified-badge">Специалист</span> ${p.doctorReply}</p>
        <p><strong>Опыт сообщества:</strong> ${p.userReply}</p>
      </article>`
    )
    .join('');
}

function setupForumForm() {
  document.getElementById('forumForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const saved = JSON.parse(localStorage.getItem('densaak_forum') || 'null') || [...defaultForumPosts];
    saved.unshift({
      author: document.getElementById('forumAuthor').value.trim(),
      city: document.getElementById('forumCity').value,
      tag: document.getElementById('forumTag').value,
      question: document.getElementById('forumQuestion').value.trim(),
      doctorReply: "Ожидает ответа верифицированного специалиста (DEMO-режим).",
      userReply: "Тема открыта для обмена опытом пациентов."
    });
    localStorage.setItem('densaak_forum', JSON.stringify(saved));
    e.target.reset();
    renderForum();
  });
}

function setupPGGNavigator() {
  const statusEl = document.getElementById('pggStatus');
  const serviceEl = document.getElementById('pggService');
  const resultEl = document.getElementById('pggResult');

  function updatePGG() {
    const status = statusEl.value;
    const service = serviceEl.value;

    if (service === 'emergency') {
      resultEl.innerHTML =
        '<strong>Экстренная помощь:</strong> Оказывается бесплатно всем гражданам на территории КР до выведения из угрожающего жизни состояния, независимо от наличия полиса ОМС (ПГГ КР). Звоните <a href="tel:103">103</a>.';
      return;
    }

    if (status === 'child') {
      resultEl.innerHTML =
        '<strong>Льготная категория (дети до 16 лет, беременные, пенсионеры):</strong> Приём семейного врача, базовые исследования в ЦСМ и стационарное лечение по направлению предоставляются бесплатно в рамках ПГГ (при предъявлении документа, удостоверяющего статус).';
    } else if (status === 'insured') {
      resultEl.innerHTML =
        '<strong>Застрахованный гражданин (с полисом ОМС):</strong> Бесплатный приём семейного врача и базовые лабораторные тесты по направлению в ЦСМ приписки. При плановой госпитализации применяется минимальный сооплатёж согласно таблицам ФОМС.';
    } else {
      resultEl.innerHTML =
        '<strong>Гражданин без полиса ОМС:</strong> Приём семейного врача в ЦСМ приписки доступен на базовом уровне, однако диагностика и стационарное лечение оплачиваются по прейскуранту сооплаты в большем объёме. Вы можете оформить полис ОМС через ФОМС КР (справки по тел. <a href="tel:113">113</a>).';
    }
  }

  statusEl.addEventListener('change', updatePGG);
  serviceEl.addEventListener('change', updatePGG);
  updatePGG();
}

init();
