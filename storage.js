(function (global) {
  'use strict';

  var STORAGE_KEY = 'prumo_data_v1';
  var USER_CACHE_PREFIX = 'prumo_user_cache_v1_';
  var SYNC_META_PREFIX = 'prumo_sync_meta_v1_';
  var DEVICE_ID_KEY = 'prumo_device_id_v1';
  var THEME_KEY = 'prumo_theme_v1';
  var SUPABASE_URL = 'https://lftgeebtysiwllzfisiy.supabase.co';
  var SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_szMjjp9MwXZuOI1oA6RYmw_ICrZ0qry';
  var supabaseClient = null;

  function getDeviceId() {
    try {
      var id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (e) {
      return 'dev_mem';
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    var d = date instanceof Date ? date : new Date(date);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function addDays(isoDate, delta) {
    var parts = isoDate.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + delta);
    return toISODate(d);
  }

  function getWeekRange(isoDate) {
    var parts = isoDate.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    var day = d.getDay(); // 0 = Dom
    var diffToMon = day === 0 ? -6 : 1 - day;
    var monday = new Date(d);
    monday.setDate(d.getDate() + diffToMon);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var cur = new Date(monday);
      cur.setDate(monday.getDate() + i);
      days.push(toISODate(cur));
    }
    return days;
  }

  function getQuarterFromDate(date) {
    var d = date instanceof Date ? date : new Date();
    var q = Math.floor(d.getMonth() / 3) + 1;
    return d.getFullYear() + '-T' + q;
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return '';
    var parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  function formatShortDateBR(isoDate) {
    if (!isoDate) return '';
    var parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return parts[2] + '/' + parts[1];
  }

  function getWeekdayShort(isoDate) {
    var parts = isoDate.split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    var labels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    return labels[d.getDay()];
  }

  function formatBRL(value) {
    var num = Number(value) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatDuration(minutes) {
    var mins = Math.max(0, Math.round(Number(minutes) || 0));
    var h = Math.floor(mins / 60);
    var m = mins % 60;
    if (h === 0) return m + 'min';
    if (m === 0) return h + 'h';
    return h + 'h ' + pad2(m) + 'm';
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  var DEFAULT_EXPENSE_CATEGORIES = [
    { name: 'Moradia', color: '#3b82f6' },
    { name: 'Alimentação', color: '#10b981' },
    { name: 'Transporte', color: '#f59e0b' },
    { name: 'Saúde', color: '#ec4899' },
    { name: 'Estudos', color: '#6366f1' },
    { name: 'Lazer', color: '#8b5cf6' },
    { name: 'Assinaturas', color: '#14b8a6' },
    { name: 'Outros', color: '#64748b' }
  ];

  var DEFAULT_INCOME_CATEGORIES = [
    { name: 'Salário', color: '#059669' },
    { name: 'Freelance', color: '#0ea5e9' },
    { name: 'Investimentos', color: '#14b8a6' },
    { name: 'Reembolso', color: '#8b5cf6' },
    { name: 'Outros', color: '#64748b' }
  ];

  var DEFAULT_STUDY_CATEGORIES = [
    { name: 'Teoria', color: '#6366f1' },
    { name: 'Prática', color: '#10b981' },
    { name: 'Revisão', color: '#f59e0b' },
    { name: 'Projeto', color: '#3b82f6' },
    { name: 'Geral', color: '#64748b' }
  ];

  var DEFAULT_HEALTH_DOC_CATEGORIES = ['Exame', 'Consulta', 'Receita', 'Vacina'];

  var DEFAULT_SYMPTOM_CATEGORIES = [
    'Dor de cabeça', 'Fadiga', 'Tensão muscular', 'Insônia',
    'Azia / Digestão', 'Alergia', 'Cólica', 'Ansiedade'
  ];

  function cloneCategoryObjects(list) {
    return (list || []).map(function (c) {
      return { name: String(c.name || ''), color: String(c.color || '#64748b') };
    });
  }

  function createEmptyData() {
    return {
      version: 1,
      _meta: {
        updatedAt: '',
        rev: 0,
        deviceId: ''
      },
      profile: {
        name: 'Você',
        waterGoalMl: 2500,
        weeklyStudyGoalHours: 14,
        weeklyWorkoutGoalSessions: 4
      },
      areas: [
        { id: 'area_carreira', name: 'Carreira', color: '#3b82f6', icon: 'briefcase' },
        { id: 'area_estudos', name: 'Estudos', color: '#6366f1', icon: 'book-open' },
        { id: 'area_financas', name: 'Finanças', color: '#10b981', icon: 'wallet' },
        { id: 'area_saude', name: 'Saúde', color: '#ec4899', icon: 'heart' },
        { id: 'area_corpo', name: 'Treinos & Corpo', color: '#f59e0b', icon: 'dumbbell' },
        { id: 'area_pessoal', name: 'Pessoal', color: '#8b5cf6', icon: 'compass' }
      ],
      quarterlyGoals: [],
      checkins: {},
      studyCategories: cloneCategoryObjects(DEFAULT_STUDY_CATEGORIES),
      subjects: [],
      studyLogs: [],
      expenseCategories: cloneCategoryObjects(DEFAULT_EXPENSE_CATEGORIES),
      incomeCategories: cloneCategoryObjects(DEFAULT_INCOME_CATEGORIES),
      transactions: [],
      financeGoals: [],
      healthDocCategories: DEFAULT_HEALTH_DOC_CATEGORIES.slice(),
      symptomCategories: DEFAULT_SYMPTOM_CATEGORIES.slice(),
      wellnessLogs: {},
      healthDocs: [],
      workoutModalities: [
        { id: 'mod_musc', name: 'Musculação', color: '#f59e0b', icon: 'dumbbell' },
        { id: 'mod_corrida', name: 'Corrida', color: '#ef4444', icon: 'activity' },
        { id: 'mod_yoga', name: 'Yoga', color: '#10b981', icon: 'sparkles' },
        { id: 'mod_bike', name: 'Ciclismo', color: '#3b82f6', icon: 'bike' }
      ],
      workoutLogs: [],
      bodyMetrics: [],
      bodyGoals: []
    };
  }

  function createDemoData() {
    var today = toISODate(new Date());
    var weekDays = getWeekRange(today);
    var quarter = getQuarterFromDate(new Date());
    var monthPrefix = today.slice(0, 7);

    function safeDayInMonth(dayNum) {
      var parts = today.split('-').map(Number);
      var maxDay = new Date(parts[0], parts[1], 0).getDate();
      var chosen = Math.min(dayNum, parts[2], maxDay);
      chosen = Math.max(1, chosen);
      return monthPrefix + '-' + pad2(chosen);
    }

    var data = createEmptyData();

    data.quarterlyGoals = [
      {
        id: 'qg_1',
        areaId: 'area_estudos',
        quarter: quarter,
        title: 'Concluir trilha de Arquitetura Web & TypeScript',
        type: 'steps',
        steps: [
          { id: 'st_1', text: 'Fundamentos de tipagem e generics', done: true },
          { id: 'st_2', text: 'Padrões de estado e testes', done: true },
          { id: 'st_3', text: 'Projeto prático completo', done: false },
          { id: 'st_4', text: 'Revisão e publicação no portfólio', done: false }
        ]
      },
      {
        id: 'qg_2',
        areaId: 'area_financas',
        quarter: quarter,
        title: 'Consolidar reserva de emergência',
        type: 'numeric',
        current: 12500,
        target: 18000,
        unit: 'R$'
      },
      {
        id: 'qg_3',
        areaId: 'area_corpo',
        quarter: quarter,
        title: 'Completar 48 sessões de treino no trimestre',
        type: 'numeric',
        current: 31,
        target: 48,
        unit: 'treinos'
      },
      {
        id: 'qg_4',
        areaId: 'area_carreira',
        quarter: quarter,
        title: 'Atualizar portfólio e realizar 3 mentorias',
        type: 'steps',
        steps: [
          { id: 'st_5', text: 'Reescrever estudos de caso', done: true },
          { id: 'st_6', text: 'Publicar novo site pessoal', done: true },
          { id: 'st_7', text: 'Agendar 3 sessões de mentoria', done: true }
        ]
      }
    ];

    data.checkins[today] = {
      date: today,
      intention: 'Manter foco profundo pela manhã e respeitar minhas pausas de hidratação.',
      priorities: [
        { id: 'pr_1', text: 'Estudar 1h30 de Algoritmos e Estruturas', done: true },
        { id: 'pr_2', text: 'Revisar orçamento mensal no Prumo', done: false },
        { id: 'pr_3', text: 'Treino de força + mobilidade à tarde', done: false }
      ],
      gratitude: 'Pela saúde em dia, pela clareza nas metas da semana e por conseguir manter constância nos estudos.',
      reflection: 'Manhã produtiva sem distrações.'
    };

    var yesterday = addDays(today, -1);
    data.checkins[yesterday] = {
      date: yesterday,
      intention: 'Fechar pendências de trabalho com calma e dormir antes das 23h.',
      priorities: [
        { id: 'pr_4', text: 'Finalizar resumo de Banco de Dados', done: true },
        { id: 'pr_5', text: 'Correr 5 km ao entardecer', done: true },
        { id: 'pr_6', text: 'Preparar refeições da semana', done: true }
      ],
      gratitude: 'Ótimo ritmo de corrida e conversa inspiradora com um amigo.',
      reflection: 'Consegui cumprir todas as prioridades.'
    };

    data.subjects = [
      { id: 'sub_1', name: 'JavaScript & Web', color: '#3b82f6', weeklyGoalHours: 6, category: 'Prática' },
      { id: 'sub_2', name: 'Inglês Técnico', color: '#10b981', weeklyGoalHours: 3, category: 'Revisão' },
      { id: 'sub_3', name: 'Banco de Dados', color: '#8b5cf6', weeklyGoalHours: 3, category: 'Teoria' },
      { id: 'sub_4', name: 'Matemática & Lógica', color: '#f59e0b', weeklyGoalHours: 2, category: 'Teoria' }
    ];

    data.studyLogs = [
      { id: 'sl_1', subjectId: 'sub_1', category: 'Projeto', topic: 'Manipulação avançada de DOM e SVG', date: weekDays[0], minutes: 90, notes: 'Criando gráficos sem libs.' },
      { id: 'sl_2', subjectId: 'sub_2', category: 'Prática', topic: 'Listening & Vocabulary (Tech podcasts)', date: weekDays[0], minutes: 45, notes: '' },
      { id: 'sl_3', subjectId: 'sub_3', category: 'Teoria', topic: 'Índices compostos e planos de execução', date: weekDays[1], minutes: 75, notes: 'EXPLAIN ANALYZE' },
      { id: 'sl_4', subjectId: 'sub_1', category: 'Projeto', topic: 'LocalStorage e arquitetura offline-first', date: weekDays[2], minutes: 105, notes: '' },
      { id: 'sl_5', subjectId: 'sub_4', category: 'Revisão', topic: 'Probabilidade e combinatória aplicada', date: weekDays[3], minutes: 60, notes: 'Lista de 12 exercícios.' },
      { id: 'sl_6', subjectId: 'sub_2', category: 'Revisão', topic: 'Reading: documentação oficial W3C', date: today, minutes: 40, notes: '' },
      { id: 'sl_7', subjectId: 'sub_1', category: 'Prática', topic: 'Responsividade com CSS Grid e Flexbox', date: today, minutes: 80, notes: 'Layout mobile-first.' }
    ];

    data.transactions = [
      { id: 'tx_1', type: 'income', description: 'Salário mensal', category: 'Salário', amount: 6400, date: safeDayInMonth(5) },
      { id: 'tx_2', type: 'income', description: 'Projeto freela landing page', category: 'Freelance', amount: 1350, date: safeDayInMonth(10) },
      { id: 'tx_3', type: 'expense', description: 'Aluguel e condomínio', category: 'Moradia', amount: 2150, date: safeDayInMonth(6) },
      { id: 'tx_4', type: 'expense', description: 'Supermercado semanal', category: 'Alimentação', amount: 680, date: safeDayInMonth(8) },
      { id: 'tx_5', type: 'expense', description: 'Academia & Yoga', category: 'Saúde', amount: 240, date: safeDayInMonth(7) },
      { id: 'tx_6', type: 'expense', description: 'Curso online & livros', category: 'Estudos', amount: 195, date: safeDayInMonth(11) },
      { id: 'tx_7', type: 'expense', description: 'Transporte e combustível', category: 'Transporte', amount: 340, date: safeDayInMonth(12) },
      { id: 'tx_8', type: 'expense', description: 'Cinema e jantar', category: 'Lazer', amount: 220, date: today }
    ];

    data.financeGoals = [
      { id: 'fg_1', name: 'Reserva de Emergência', current: 12500, target: 18000, deadline: '2027-06-30' },
      { id: 'fg_2', name: 'Notebook Novo', current: 3200, target: 6500, deadline: '2027-03-15' },
      { id: 'fg_3', name: 'Viagem de Férias', current: 1900, target: 4500, deadline: '2027-10-01' }
    ];

    var moods = ['bem', 'otimo', 'bem', 'neutro', 'otimo', 'cansado', 'otimo'];
    var sleeps = [7.5, 8.0, 6.8, 7.2, 8.2, 6.5, 7.8];
    var waters = [2250, 2500, 2000, 2500, 2750, 1750, 1500];
    var diets = [
      'Café proteico, almoço equilibrado e jantar leve.',
      'Boa ingestão de frutas e fibras o dia todo.',
      'Almoço fora de casa, mas manteve salada e água.',
      'Dia corrido, lanche rápido à tarde.',
      'Refeições caseiras planejadas, zero ultraprocessados.',
      'Pouco apetite no jantar, hidratação moderada.',
      'Café da manhã completo + almoço balanceado.'
    ];
    var symptomsList = [
      [],
      [],
      ['Cansaço leve'],
      ['Tensão nos ombros'],
      [],
      ['Dor de cabeça leve', 'Fadiga'],
      []
    ];

    for (var i = 0; i < 7; i++) {
      var d = addDays(today, i - 6);
      data.wellnessLogs[d] = {
        date: d,
        sleepHours: sleeps[i],
        sleepQuality: sleeps[i] >= 7.5 ? 5 : (sleeps[i] >= 7 ? 4 : 3),
        waterMl: waters[i],
        mood: moods[i],
        diet: diets[i],
        symptoms: symptomsList[i]
      };
    }

    data.healthDocs = [
      {
        id: 'hd_1',
        title: 'Hemograma Completo + Vitaminas',
        type: 'Exame',
        date: addDays(today, -18),
        provider: 'Lab Fleury',
        link: 'https://drive.google.com',
        notes: 'Vitamina D e B12 dentro da faixa ideal.'
      },
      {
        id: 'hd_2',
        title: 'Consulta Check-up Clínico Geral',
        type: 'Consulta',
        date: addDays(today, -12),
        provider: 'Dr. Marcos Almeida',
        link: 'https://drive.google.com',
        notes: 'Retorno anual em 12 meses. Pressão 11/7.'
      },
      {
        id: 'hd_3',
        title: 'Avaliação Nutricional & Bioimpedância',
        type: 'Exame',
        date: addDays(today, -5),
        provider: 'Clínica Equilíbrio',
        link: 'https://drive.google.com',
        notes: 'Meta de proteína ajustada para 130g/dia.'
      }
    ];

    data.workoutLogs = [
      {
        id: 'wl_1',
        modalityId: 'mod_musc',
        date: weekDays[0],
        duration: 55,
        activities: 'Treino A (Peito, Ombro, Tríceps): Supino 4x10, Desenvolvimento 3x12, Tríceps corda 3x15',
        notes: 'Boa progressão de carga no supino.'
      },
      {
        id: 'wl_2',
        modalityId: 'mod_corrida',
        date: weekDays[1],
        duration: 38,
        activities: '5.5 km em ritmo leve/moderado (pace 6:50/km)',
        notes: 'Respiração estável.'
      },
      {
        id: 'wl_3',
        modalityId: 'mod_yoga',
        date: weekDays[3],
        duration: 40,
        activities: 'Vinyasa Flow + mobilidade de quadril e coluna',
        notes: 'Aliviou tensão nos ombros.'
      },
      {
        id: 'wl_4',
        modalityId: 'mod_musc',
        date: today,
        duration: 60,
        activities: 'Treino B (Costas, Bíceps, Core): Barra fixa, Remada curvada 4x10, Rosca direta, Prancha',
        notes: 'Energia alta.'
      }
    ];

    data.bodyMetrics = [
      { id: 'bm_1', date: addDays(today, -42), weight: 76.4, bodyFat: 19.5, waist: 84, notes: 'Início do ciclo' },
      { id: 'bm_2', date: addDays(today, -28), weight: 75.6, bodyFat: 18.9, waist: 83, notes: '' },
      { id: 'bm_3', date: addDays(today, -14), weight: 74.9, bodyFat: 18.3, waist: 82, notes: 'Consistência nos treinos' },
      { id: 'bm_4', date: today, weight: 74.2, bodyFat: 17.8, waist: 81, notes: 'Ótima evolução' }
    ];

    data.bodyGoals = [
      { id: 'bg_1', title: 'Peso alvo saudável', metric: 'weight', start: 76.4, current: 74.2, target: 72.0, unit: 'kg' },
      { id: 'bg_2', title: 'Percentual de gordura', metric: 'bodyFat', start: 19.5, current: 17.8, target: 15.0, unit: '%' },
      { id: 'bg_3', title: 'Circunferência de cintura', metric: 'waist', start: 84, current: 81, target: 79, unit: 'cm' }
    ];

    return data;
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        var demo = createDemoData();
        saveData(demo);
        return demo;
      }
      var parsed = JSON.parse(raw);
      return normalizeData(parsed);
    } catch (err) {
      console.error('Erro ao carregar dados do Prumo:', err);
      return createDemoData();
    }
  }

  function normalizeNamedColorList(rawList, fallbackList) {
    if (!Array.isArray(rawList) || !rawList.length) return cloneCategoryObjects(fallbackList);
    var seen = {};
    var out = [];
    rawList.forEach(function (item) {
      var name = typeof item === 'string' ? item.trim() : String((item && item.name) || '').trim();
      if (!name) return;
      var key = name.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      var color = (item && typeof item === 'object' && item.color) ? String(item.color) : '#64748b';
      out.push({ name: name, color: color });
    });
    return out.length ? out : cloneCategoryObjects(fallbackList);
  }

  function normalizeStringList(rawList, fallbackList) {
    if (!Array.isArray(rawList) || !rawList.length) return fallbackList.slice();
    var seen = {};
    var out = [];
    rawList.forEach(function (item) {
      var s = String(item || '').trim();
      if (!s) return;
      var key = s.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      out.push(s);
    });
    return out.length ? out : fallbackList.slice();
  }

  function normalizeData(parsed) {
    var base = createEmptyData();
    if (!parsed || typeof parsed !== 'object') return base;
    if (parsed._meta && typeof parsed._meta === 'object') {
      base._meta = {
        updatedAt: String(parsed._meta.updatedAt || ''),
        rev: Number(parsed._meta.rev) || 0,
        deviceId: String(parsed._meta.deviceId || '')
      };
    }
    base.profile = Object.assign(base.profile, parsed.profile || {});
    if (Array.isArray(parsed.areas) && parsed.areas.length) base.areas = parsed.areas;
    if (Array.isArray(parsed.quarterlyGoals)) base.quarterlyGoals = parsed.quarterlyGoals;
    if (parsed.checkins && typeof parsed.checkins === 'object') base.checkins = parsed.checkins;
    base.studyCategories = normalizeNamedColorList(parsed.studyCategories, DEFAULT_STUDY_CATEGORIES);
    if (Array.isArray(parsed.subjects)) base.subjects = parsed.subjects;
    if (Array.isArray(parsed.studyLogs)) base.studyLogs = parsed.studyLogs;
    base.expenseCategories = normalizeNamedColorList(parsed.expenseCategories, DEFAULT_EXPENSE_CATEGORIES);
    base.incomeCategories = normalizeNamedColorList(parsed.incomeCategories, DEFAULT_INCOME_CATEGORIES);
    if (Array.isArray(parsed.transactions)) base.transactions = parsed.transactions;
    if (Array.isArray(parsed.financeGoals)) base.financeGoals = parsed.financeGoals;
    base.healthDocCategories = normalizeStringList(parsed.healthDocCategories, DEFAULT_HEALTH_DOC_CATEGORIES);
    base.symptomCategories = normalizeStringList(parsed.symptomCategories, DEFAULT_SYMPTOM_CATEGORIES);
    if (parsed.wellnessLogs && typeof parsed.wellnessLogs === 'object') base.wellnessLogs = parsed.wellnessLogs;
    if (Array.isArray(parsed.healthDocs)) base.healthDocs = parsed.healthDocs;
    if (Array.isArray(parsed.workoutModalities) && parsed.workoutModalities.length) {
      base.workoutModalities = parsed.workoutModalities;
    }
    if (Array.isArray(parsed.workoutLogs)) base.workoutLogs = parsed.workoutLogs;
    if (Array.isArray(parsed.bodyMetrics)) base.bodyMetrics = parsed.bodyMetrics;
    if (Array.isArray(parsed.bodyGoals)) base.bodyGoals = parsed.bodyGoals;
    return base;
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Erro ao salvar no localStorage:', err);
    }
  }

  function loadTheme() {
    try {
      return localStorage.getItem(THEME_KEY) || 'light';
    } catch (e) {
      return 'light';
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (e) {
      // ignore
    }
  }

  function hasLocalSavedData() {
    try {
      return !!localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return false;
    }
  }

  function loadUserCache(userId) {
    try {
      var raw = localStorage.getItem(USER_CACHE_PREFIX + userId);
      if (!raw) return null;
      return normalizeData(JSON.parse(raw));
    } catch (e) {
      return null;
    }
  }

  function saveUserCache(userId, data) {
    try {
      localStorage.setItem(USER_CACHE_PREFIX + userId, JSON.stringify(data));
    } catch (e) {
      // ignore
    }
  }

  function stampMeta(data) {
    if (!data || typeof data !== 'object') return data;
    var prevRev = data._meta && Number(data._meta.rev) ? Number(data._meta.rev) : 0;
    data._meta = {
      updatedAt: new Date().toISOString(),
      rev: prevRev + 1,
      deviceId: getDeviceId()
    };
    return data;
  }

  function loadSyncMeta(userId) {
    try {
      var raw = localStorage.getItem(SYNC_META_PREFIX + userId);
      if (!raw) return { pendingSync: false, lastSyncedAt: '', lastSyncedRev: 0 };
      var parsed = JSON.parse(raw);
      return {
        pendingSync: !!parsed.pendingSync,
        lastSyncedAt: String(parsed.lastSyncedAt || ''),
        lastSyncedRev: Number(parsed.lastSyncedRev) || 0
      };
    } catch (e) {
      return { pendingSync: false, lastSyncedAt: '', lastSyncedRev: 0 };
    }
  }

  function saveSyncMeta(userId, meta) {
    try {
      localStorage.setItem(SYNC_META_PREFIX + userId, JSON.stringify({
        pendingSync: !!meta.pendingSync,
        lastSyncedAt: String(meta.lastSyncedAt || ''),
        lastSyncedRev: Number(meta.lastSyncedRev) || 0
      }));
    } catch (e) {
      // ignore
    }
  }

  function markPendingSync(userId, pending) {
    var cur = loadSyncMeta(userId);
    cur.pendingSync = !!pending;
    saveSyncMeta(userId, cur);
  }

  function setCloudSyncedMeta(userId, syncedAt, rev) {
    saveSyncMeta(userId, {
      pendingSync: false,
      lastSyncedAt: syncedAt || new Date().toISOString(),
      lastSyncedRev: Number(rev) || 0
    });
  }

  function getSupabase() {
    if (supabaseClient) return supabaseClient;
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      supabaseClient = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    }
    return supabaseClient;
  }

  function fetchCloudWorkspace(userId) {
    var sb = getSupabase();
    if (!sb) return Promise.resolve({ data: null, error: new Error('Supabase SDK não carregado') });
    return sb
      .from('prumo_workspaces')
      .select('data, updated_at')
      .eq('user_id', userId)
      .maybeSingle();
  }

  function saveCloudWorkspace(userId, data) {
    var sb = getSupabase();
    if (!sb) return Promise.resolve({ error: new Error('Supabase SDK não carregado') });
    return sb
      .from('prumo_workspaces')
      .upsert({ user_id: userId, data: data }, { onConflict: 'user_id' });
  }

  global.PrumoStore = {
    toISODate: toISODate,
    addDays: addDays,
    getWeekRange: getWeekRange,
    getQuarterFromDate: getQuarterFromDate,
    formatDateBR: formatDateBR,
    formatShortDateBR: formatShortDateBR,
    getWeekdayShort: getWeekdayShort,
    formatBRL: formatBRL,
    formatDuration: formatDuration,
    uid: uid,
    createEmptyData: createEmptyData,
    createDemoData: createDemoData,
    loadData: loadData,
    normalizeData: normalizeData,
    saveData: saveData,
    loadTheme: loadTheme,
    saveTheme: saveTheme,
    hasLocalSavedData: hasLocalSavedData,
    loadUserCache: loadUserCache,
    saveUserCache: saveUserCache,
    getDeviceId: getDeviceId,
    stampMeta: stampMeta,
    loadSyncMeta: loadSyncMeta,
    markPendingSync: markPendingSync,
    setCloudSyncedMeta: setCloudSyncedMeta,
    getSupabase: getSupabase,
    fetchCloudWorkspace: fetchCloudWorkspace,
    saveCloudWorkspace: saveCloudWorkspace
  };
})(window);
