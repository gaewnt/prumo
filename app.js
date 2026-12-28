(function () {
  'use strict';

  var Store = window.PrumoStore;
  var Charts = window.PrumoCharts;
  var Icons = window.PrumoIcons;

  var state = {
    data: Store.createEmptyData(),
    mode: 'auth', // 'cloud' | 'local' | 'auth'
    user: null,
    syncStatus: 'local', // 'synced' | 'saving' | 'error' | 'local'
    view: 'home',
    today: Store.toISODate(new Date()),
    vidaQuarter: Store.getQuarterFromDate(new Date()),
    vidaAreaFilter: 'all',
    checkinDate: Store.toISODate(new Date()),
    studyFilterSubject: 'all',
    studyFilterCategory: 'all',
    studyFilterPeriod: 'week',
    studyChartGroupBy: 'subject',
    financeMonth: Store.toISODate(new Date()).slice(0, 7),
    financeTypeFilter: 'all',
    financeCategoryFilter: 'all',
    wellnessDate: Store.toISODate(new Date()),
    healthDocFilter: 'all',
    healthDocSearch: '',
    workoutModalityFilter: 'all',
    bodyChartMetric: 'weight'
  };

  var VIEW_META = {
    home: { title: 'Início', subtitle: 'Resumo da semana, check-in diário e metas em andamento' },
    vida: { title: 'Vida & Metas', subtitle: 'Check-in diário, áreas da vida e metas do trimestre' },
    estudos: { title: 'Estudos', subtitle: 'Sessões registradas, matérias e metas de horas' },
    financas: { title: 'Finanças', subtitle: 'Receitas, despesas, categorias e metas financeiras' },
    saude: { title: 'Saúde & Bem-estar', subtitle: 'Sono, água, humor, alimentação, sintomas e exames' },
    treinos: { title: 'Treinos & Corpo', subtitle: 'Modalidades, sessões, metas e evolução corporal' },
    config: { title: 'Ajustes', subtitle: 'Preferências pessoais, conta, instalação e backup' }
  };

  var MOODS = [
    { key: 'otimo', label: 'Ótimo', icon: 'mood-great' },
    { key: 'bem', label: 'Bem', icon: 'mood-good' },
    { key: 'neutro', label: 'Neutro', icon: 'mood-neutral' },
    { key: 'cansado', label: 'Cansado', icon: 'mood-tired' },
    { key: 'estressado', label: 'Estressado', icon: 'mood-stressed' }
  ];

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

  var DEFAULT_SYMPTOMS = [
    'Dor de cabeça', 'Fadiga', 'Tensão muscular', 'Insônia',
    'Azia / Digestão', 'Alergia', 'Cólica', 'Ansiedade'
  ];

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  var cloudSaveTimer = null;
  var deferredInstallPrompt = null;

  function isRunningStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function updateInstallButtons() {
    var show = !!deferredInstallPrompt && !isRunningStandalone();
    var sideBtn = document.getElementById('sidebarInstallBtn');
    var topBtn = document.getElementById('topbarInstallBtn');
    if (sideBtn) sideBtn.hidden = !show;
    if (topBtn) topBtn.hidden = !show;
  }

  function promptInstallPwa() {
    if (!deferredInstallPrompt) {
      showToast('No menu do navegador, escolha "Instalar aplicativo" ou "Adicionar à tela inicial".');
      return;
    }
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then(function (choice) {
      if (choice && choice.outcome === 'accepted') {
        showToast('Prumo instalado no seu dispositivo!');
      }
      deferredInstallPrompt = null;
      updateInstallButtons();
      if (state.view === 'config') renderCurrentView();
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && window.location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('./sw.js').catch(function (err) {
        console.warn('Service Worker não registrado:', err);
      });
    }
  }

  function updateSyncUI() {
    var pill = document.getElementById('topbarSyncPill');
    var badge = document.getElementById('syncStatusBadge');
    var acctBox = document.getElementById('sidebarAccountBox');

    var labelMap = {
      synced: { icon: 'cloud-check', text: 'Nuvem em dia' },
      saving: { icon: 'refresh', text: 'Salvando...' },
      offline: { icon: 'wifi-off', text: 'Offline (salvo no aparelho)' },
      conflict: { icon: 'alert-triangle', text: 'Conflito de sincronização' },
      error: { icon: 'alert-triangle', text: 'Erro ao sincronizar' },
      local: { icon: 'save', text: 'Modo local' }
    };
    var info = labelMap[state.syncStatus] || labelMap.local;

    if (pill) pill.innerHTML = Icons.svg(info.icon) + ' ' + esc(info.text);
    if (badge) {
      badge.textContent = state.mode === 'cloud' ? info.text : 'Salvo localmente no navegador';
    }
    if (acctBox) {
      if (state.mode === 'cloud' && state.user) {
        acctBox.hidden = false;
        acctBox.innerHTML = '<div class="account-email" title="' + esc(state.user.email) + '">' + Icons.svg('user', 'ui-ico-sm') + ' ' + esc(state.user.email) + '</div>' +
          '<button type="button" class="btn btn-sm" id="sidebarLogoutBtn">Sair da conta</button>';
        var btn = document.getElementById('sidebarLogoutBtn');
        if (btn) btn.addEventListener('click', signOutUser);
      } else {
        acctBox.hidden = false;
        acctBox.innerHTML = '<div class="account-email">Modo visitante (local)</div>' +
          '<button type="button" class="btn btn-soft btn-sm" id="sidebarGoAuthBtn">Entrar / Criar conta</button>';
        var authBtn = document.getElementById('sidebarGoAuthBtn');
        if (authBtn) authBtn.addEventListener('click', showAuthScreen);
      }
    }
  }

  function pushCloudNow(userId) {
    if (navigator.onLine === false) {
      state.syncStatus = 'offline';
      updateSyncUI();
      return Promise.resolve();
    }
    return Store.saveCloudWorkspace(userId, state.data).then(function (res) {
      if (res && res.error) {
        console.error('Erro ao salvar no Supabase:', res.error);
        state.syncStatus = 'error';
      } else {
        var meta = state.data._meta || {};
        Store.setCloudSyncedMeta(userId, meta.updatedAt || new Date().toISOString(), meta.rev || 1);
        state.syncStatus = 'synced';
      }
      updateSyncUI();
    }).catch(function (err) {
      console.error('Erro de rede ao sincronizar:', err);
      state.syncStatus = navigator.onLine === false ? 'offline' : 'error';
      updateSyncUI();
    });
  }

  function persistData(immediateCloud, skipMetaStamp) {
    if (!skipMetaStamp) {
      Store.stampMeta(state.data);
    }

    if (state.mode === 'cloud' && state.user) {
      var userId = state.user.id;
      Store.saveUserCache(userId, state.data);
      Store.markPendingSync(userId, true);

      if (navigator.onLine === false) {
        clearTimeout(cloudSaveTimer);
        state.syncStatus = 'offline';
        updateSyncUI();
        return;
      }

      if (state.syncStatus === 'conflict') {
        updateSyncUI();
        return;
      }

      state.syncStatus = 'saving';
      updateSyncUI();

      clearTimeout(cloudSaveTimer);
      if (immediateCloud) {
        pushCloudNow(userId);
      } else {
        cloudSaveTimer = setTimeout(function () {
          pushCloudNow(userId);
        }, 350);
      }
    } else {
      Store.saveData(state.data);
      state.syncStatus = 'local';
      updateSyncUI();
    }
  }

  function openSyncConflictModal(user, localData, cloudData, cloudUpdatedAt) {
    var localTime = localData._meta && localData._meta.updatedAt ? new Date(localData._meta.updatedAt).toLocaleString('pt-BR') : 'desconhecido';
    var cloudTime = cloudUpdatedAt ? new Date(cloudUpdatedAt).toLocaleString('pt-BR') : 'desconhecido';
    var html = '<div class="stack">';
    html += '<p>Este aparelho tem alterações feitas offline/localmente, mas outro dispositivo também salvou dados na nuvem.</p>';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg('smartphone') + ' Versão deste aparelho</div><div class="row-item-sub">Última edição: ' + esc(localTime) + '</div></div></div>';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg('cloud') + ' Versão na nuvem</div><div class="row-item-sub">Última edição: ' + esc(cloudTime) + '</div></div></div>';
    html += '<div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:6px;">';
    html += '<button type="button" class="btn btn-primary" id="conflictKeepLocalBtn">Manter versão deste aparelho</button>';
    html += '<button type="button" class="btn btn-soft" id="conflictUseCloudBtn">Usar versão da nuvem</button>';
    html += '<button type="button" class="btn" id="conflictBackupLocalBtn">' + Icons.svg('download') + ' Baixar cópia local (.json)</button>';
    html += '</div></div>';
    openModal('Conflito de sincronização detectado', html);

    document.getElementById('conflictBackupLocalBtn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(localData, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'prumo-conflito-local-' + state.today + '.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Cópia local baixada!');
    });

    document.getElementById('conflictKeepLocalBtn').addEventListener('click', function () {
      state.data = Store.normalizeData(localData);
      Store.stampMeta(state.data);
      Store.saveUserCache(user.id, state.data);
      state.syncStatus = 'saving';
      closeModal();
      updateSyncUI();
      pushCloudNow(user.id);
      renderCurrentView();
      showToast('Versão deste aparelho enviada para a nuvem!');
    });

    document.getElementById('conflictUseCloudBtn').addEventListener('click', function () {
      state.data = Store.normalizeData(cloudData);
      Store.saveUserCache(user.id, state.data);
      var rev = (state.data._meta && state.data._meta.rev) || 1;
      Store.setCloudSyncedMeta(user.id, cloudUpdatedAt || new Date().toISOString(), rev);
      state.syncStatus = 'synced';
      closeModal();
      updateSyncUI();
      renderCurrentView();
      showToast('Dados atualizados com a versão da nuvem!');
    });
  }

  function flushPendingCloudSync() {
    if (state.mode !== 'cloud' || !state.user || navigator.onLine === false) return;
    var user = state.user;
    var syncMeta = Store.loadSyncMeta(user.id);
    if (!syncMeta.pendingSync) return;

    Store.fetchCloudWorkspace(user.id).then(function (res) {
      if (res && res.error) {
        state.syncStatus = 'error';
        updateSyncUI();
        return;
      }
      if (res && res.data && res.data.data) {
        var cloudData = Store.normalizeData(res.data.data);
        var cloudUpdatedAt = (cloudData._meta && cloudData._meta.updatedAt) || res.data.updated_at || '';
        var cloudDevice = cloudData._meta && cloudData._meta.deviceId;
        var cloudTs = Date.parse(cloudUpdatedAt) || 0;
        var lastSyncTs = Date.parse(syncMeta.lastSyncedAt || '') || 0;

        if (cloudDevice && cloudDevice !== Store.getDeviceId() && cloudTs > lastSyncTs) {
          state.syncStatus = 'conflict';
          updateSyncUI();
          openSyncConflictModal(user, state.data, cloudData, cloudUpdatedAt);
          return;
        }
      }
      state.syncStatus = 'saving';
      updateSyncUI();
      pushCloudNow(user.id);
    }).catch(function () {
      state.syncStatus = navigator.onLine === false ? 'offline' : 'error';
      updateSyncUI();
    });
  }

  function saveAndRender() {
    persistData(false);
    renderCurrentView();
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.hidden = true;
    }, 2600);
  }

  function getAreaById(id) {
    return state.data.areas.find(function (a) { return a.id === id; }) || {
      id: 'area_other', name: 'Geral', color: '#64748b', icon: 'pin'
    };
  }

  function getSubjectById(id) {
    return state.data.subjects.find(function (s) { return s.id === id; }) || {
      id: 'sub_other', name: 'Matéria removida', color: '#64748b', weeklyGoalHours: 0
    };
  }

  function getModalityById(id) {
    return state.data.workoutModalities.find(function (m) { return m.id === id; }) || {
      id: 'mod_other', name: 'Treino', color: '#f59e0b', icon: 'award'
    };
  }

  function getExpenseCategories() {
    return (Array.isArray(state.data.expenseCategories) && state.data.expenseCategories.length)
      ? state.data.expenseCategories
      : DEFAULT_EXPENSE_CATEGORIES;
  }

  function getIncomeCategories() {
    return (Array.isArray(state.data.incomeCategories) && state.data.incomeCategories.length)
      ? state.data.incomeCategories
      : DEFAULT_INCOME_CATEGORIES;
  }

  function getStudyCategories() {
    return (Array.isArray(state.data.studyCategories) && state.data.studyCategories.length)
      ? state.data.studyCategories
      : DEFAULT_STUDY_CATEGORIES;
  }

  function getHealthDocCategories() {
    return (Array.isArray(state.data.healthDocCategories) && state.data.healthDocCategories.length)
      ? state.data.healthDocCategories
      : DEFAULT_HEALTH_DOC_CATEGORIES;
  }

  function getSymptomCategories() {
    return (Array.isArray(state.data.symptomCategories) && state.data.symptomCategories.length)
      ? state.data.symptomCategories
      : DEFAULT_SYMPTOMS;
  }

  function hashColor(name) {
    var palette = ['#0ea5e9', '#84cc16', '#f97316', '#a855f7', '#06b6d4', '#14b8a6'];
    var s = String(name || '');
    var hash = 0;
    for (var i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) % palette.length;
    return palette[Math.abs(hash)];
  }

  function getCategoryColor(catName, txType) {
    var nameLower = String(catName || '').toLowerCase();
    var lists = txType === 'income'
      ? [getIncomeCategories(), getExpenseCategories()]
      : txType === 'expense'
        ? [getExpenseCategories(), getIncomeCategories()]
        : [getExpenseCategories(), getIncomeCategories()];
    for (var l = 0; l < lists.length; l++) {
      var found = lists[l].find(function (c) { return String(c.name || '').toLowerCase() === nameLower; });
      if (found && found.color) return found.color;
    }
    return hashColor(catName);
  }

  function getStudyCategoryColor(catName) {
    var nameLower = String(catName || '').toLowerCase();
    var found = getStudyCategories().find(function (c) { return String(c.name || '').toLowerCase() === nameLower; });
    return (found && found.color) || hashColor(catName);
  }

  function getGoalProgress(goal) {
    if (goal.type === 'steps') {
      var steps = goal.steps || [];
      if (!steps.length) return { pct: 0, label: '0 passos' };
      var doneCount = steps.filter(function (s) { return s.done; }).length;
      return {
        pct: Math.round((doneCount / steps.length) * 100),
        label: doneCount + '/' + steps.length + ' passos'
      };
    }
    var cur = Number(goal.current) || 0;
    var tgt = Math.max(0.0001, Number(goal.target) || 1);
    var pct = Math.min(100, Math.max(0, Math.round((cur / tgt) * 100)));
    var unit = goal.unit ? ' ' + goal.unit : '';
    var label = goal.unit === 'R$'
      ? Store.formatBRL(cur) + ' / ' + Store.formatBRL(tgt)
      : cur + ' / ' + tgt + unit;
    return { pct: pct, label: label };
  }

  function getBodyGoalProgress(bg) {
    var start = Number(bg.start);
    var cur = Number(bg.current);
    var tgt = Number(bg.target);
    if (isNaN(start) || isNaN(cur) || isNaN(tgt)) return { pct: 0, remainingText: '' };
    var totalDiff = tgt - start;
    var pct = 0;
    if (Math.abs(totalDiff) < 0.0001) {
      pct = cur === tgt ? 100 : 0;
    } else {
      pct = Math.round(((cur - start) / totalDiff) * 100);
      pct = Math.min(100, Math.max(0, pct));
    }
    var diffRem = Math.abs(tgt - cur);
    var remTxt = diffRem < 0.05 ? 'Meta atingida!' : 'Faltam ' + diffRem.toFixed(1) + ' ' + (bg.unit || '');
    return { pct: pct, remainingText: remTxt };
  }

  function getWeekStats() {
    var weekDays = Store.getWeekRange(state.today);
    var studyMinutesByDay = weekDays.map(function (d) {
      var mins = state.data.studyLogs
        .filter(function (l) { return l.date === d; })
        .reduce(function (sum, l) { return sum + (Number(l.minutes) || 0); }, 0);
      return { date: d, label: Store.getWeekdayShort(d), value: mins };
    });
    var totalStudyMinutes = studyMinutesByDay.reduce(function (s, x) { return s + x.value; }, 0);

    var workoutSessions = state.data.workoutLogs.filter(function (w) {
      return weekDays.indexOf(w.date) !== -1;
    });
    var workoutMinutesByDay = weekDays.map(function (d) {
      var mins = workoutSessions
        .filter(function (w) { return w.date === d; })
        .reduce(function (s, w) { return s + (Number(w.duration) || 0); }, 0);
      return { date: d, label: Store.getWeekdayShort(d), value: mins };
    });
    var totalWorkoutMinutes = workoutSessions.reduce(function (s, w) { return s + (Number(w.duration) || 0); }, 0);

    // Wellness last 7 days ending today
    var last7 = [];
    for (var i = 6; i >= 0; i--) {
      last7.push(Store.addDays(state.today, -i));
    }
    var sleepEntries = [];
    var waterEntries = [];
    var moodCounts = {};
    var recentSymptoms = [];
    last7.forEach(function (d) {
      var log = state.data.wellnessLogs[d];
      if (!log) return;
      if (log.sleepHours > 0) sleepEntries.push(Number(log.sleepHours));
      if (log.waterMl > 0) waterEntries.push(Number(log.waterMl));
      if (log.mood) moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
      if (Array.isArray(log.symptoms) && log.symptoms.length) {
        log.symptoms.forEach(function (sym) {
          if (recentSymptoms.indexOf(sym) === -1) recentSymptoms.push(sym);
        });
      }
    });
    var avgSleep = sleepEntries.length
      ? (sleepEntries.reduce(function (a, b) { return a + b; }, 0) / sleepEntries.length)
      : 0;
    var avgWater = waterEntries.length
      ? Math.round(waterEntries.reduce(function (a, b) { return a + b; }, 0) / waterEntries.length)
      : 0;

    return {
      weekDays: weekDays,
      last7: last7,
      studyMinutesByDay: studyMinutesByDay,
      totalStudyMinutes: totalStudyMinutes,
      workoutSessions: workoutSessions,
      workoutMinutesByDay: workoutMinutesByDay,
      totalWorkoutMinutes: totalWorkoutMinutes,
      avgSleep: avgSleep,
      avgWater: avgWater,
      moodCounts: moodCounts,
      recentSymptoms: recentSymptoms
    };
  }

  function getMonthFinanceSummary(monthStr) {
    var txs = state.data.transactions.filter(function (t) {
      return t.date && t.date.slice(0, 7) === monthStr;
    });
    var income = 0;
    var expense = 0;
    var byCategory = {};
    txs.forEach(function (t) {
      var amt = Number(t.amount) || 0;
      if (t.type === 'income') {
        income += amt;
      } else {
        expense += amt;
        var cat = t.category || 'Outros';
        byCategory[cat] = (byCategory[cat] || 0) + amt;
      }
    });
    var categoryItems = Object.keys(byCategory).map(function (cat) {
      return { label: cat, value: byCategory[cat], color: getCategoryColor(cat) };
    }).sort(function (a, b) { return b.value - a.value; });

    return {
      transactions: txs,
      income: income,
      expense: expense,
      balance: income - expense,
      categoryItems: categoryItems
    };
  }

  function getMoodObj(key) {
    return MOODS.find(function (m) { return m.key === key; }) || { key: 'neutro', label: 'Não registrado', icon: 'mood-neutral' };
  }

  function getOrInitWellness(dateStr) {
    if (!state.data.wellnessLogs[dateStr]) {
      state.data.wellnessLogs[dateStr] = {
        date: dateStr,
        sleepHours: '',
        sleepQuality: 4,
        waterMl: 0,
        mood: '',
        diet: '',
        symptoms: []
      };
    }
    return state.data.wellnessLogs[dateStr];
  }

  function getOrInitCheckin(dateStr) {
    if (!state.data.checkins[dateStr]) {
      state.data.checkins[dateStr] = {
        date: dateStr,
        intention: '',
        priorities: [],
        gratitude: '',
        reflection: ''
      };
    }
    return state.data.checkins[dateStr];
  }

  // ==================== NAVIGATION & THEME ====================
  function setView(viewName) {
    if (!VIEW_META[viewName]) viewName = 'home';
    state.view = viewName;

    document.querySelectorAll('.view').forEach(function (el) {
      el.classList.toggle('active', el.id === 'view-' + viewName);
    });
    document.querySelectorAll('[data-view]').forEach(function (btn) {
      var isAct = btn.getAttribute('data-view') === viewName;
      btn.classList.toggle('active', isAct);
      if (isAct) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    var meta = VIEW_META[viewName];
    document.getElementById('pageTitle').textContent = meta.title;
    document.getElementById('pageSubtitle').textContent = meta.subtitle;

    renderCurrentView();
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    Store.saveTheme(theme);
    var icon = document.getElementById('themeIcon');
    if (icon) icon.innerHTML = Icons.svg(theme === 'dark' ? 'sun' : 'moon');
  }

  // ==================== RENDER ROUTER ====================
  function renderCurrentView() {
    switch (state.view) {
      case 'home': renderHome(); break;
      case 'vida': renderVida(); break;
      case 'estudos': renderEstudos(); break;
      case 'financas': renderFinancas(); break;
      case 'saude': renderSaude(); break;
      case 'treinos': renderTreinos(); break;
      case 'config': renderConfig(); break;
    }
  }


  // ==================== MODULE WIRING ====================
  var ctx = {
    state: state,
    Store: Store,
    Charts: Charts,
    Icons: Icons,
    esc: esc,
    MOODS: MOODS,
    getExpenseCategories: getExpenseCategories,
    getIncomeCategories: getIncomeCategories,
    getStudyCategories: getStudyCategories,
    getHealthDocCategories: getHealthDocCategories,
    getSymptomCategories: getSymptomCategories,
    getCategoryColor: getCategoryColor,
    getStudyCategoryColor: getStudyCategoryColor,
    saveAndRender: saveAndRender,
    persistData: persistData,
    showToast: showToast,
    getAreaById: getAreaById,
    getSubjectById: getSubjectById,
    getModalityById: getModalityById,
    getGoalProgress: getGoalProgress,
    getBodyGoalProgress: getBodyGoalProgress,
    getWeekStats: getWeekStats,
    getMonthFinanceSummary: getMonthFinanceSummary,
    getMoodObj: getMoodObj,
    getOrInitWellness: getOrInitWellness,
    getOrInitCheckin: getOrInitCheckin,
    renderCurrentView: renderCurrentView,
    setView: setView,
    applyTheme: applyTheme,
    renderVida: function () { return renderVida(); },
    updateSyncUI: updateSyncUI,
    pushCloudNow: pushCloudNow,
    openSyncConflictModal: openSyncConflictModal,
    clearCloudSaveTimer: function () { clearTimeout(cloudSaveTimer); },
    openModal: function (title, html) { return openModal(title, html); },
    closeModal: function () { return closeModal(); },
    openQuickMenu: function () { return openQuickMenu(); },
    dispatchModal: function (kind, editId) { return dispatchModal(kind, editId); },
    openUpdatePasswordModal: function () { return openUpdatePasswordModal(); },
    signOutUser: function () { return signOutUser(); },
    showAuthScreen: function () { return showAuthScreen(); },
    promptInstallPwa: function () { return promptInstallPwa(); },
    canInstallPwa: function () { return !!deferredInstallPrompt; },
    isRunningStandalone: function () { return isRunningStandalone(); },
    openConfirmModal: function (opts) { return openConfirmModal(opts); },
    openPromptModal: function (opts) { return openPromptModal(opts); }
  };

  var viewsMain = window.PrumoModules.viewsMain(ctx);
  var viewsExtra = window.PrumoModules.viewsExtra(ctx);
  var modalsApi = window.PrumoModules.modals(ctx);

  var renderHome = viewsMain.renderHome;
  var renderVida = viewsMain.renderVida;
  var renderEstudos = viewsMain.renderEstudos;
  var renderFinancas = viewsExtra.renderFinancas;
  var renderSaude = viewsExtra.renderSaude;
  var renderTreinos = viewsExtra.renderTreinos;
  var renderConfig = viewsExtra.renderConfig;

  var openModal = modalsApi.openModal;
  var closeModal = modalsApi.closeModal;
  var openConfirmModal = modalsApi.openConfirmModal;
  var openPromptModal = modalsApi.openPromptModal;
  var openQuickMenu = modalsApi.openQuickMenu;
  var dispatchModal = modalsApi.dispatchModal;

  var appEventsApi = window.PrumoModules.appEvents(ctx);
  var appAuthApi = window.PrumoModules.appAuth(ctx);

  var bindGlobalEvents = appEventsApi.bindGlobalEvents;
  var showAuthScreen = appAuthApi.showAuthScreen;
  var showAppShell = appAuthApi.showAppShell;
  var enterLocalMode = appAuthApi.enterLocalMode;
  var loadCloudSession = appAuthApi.loadCloudSession;
  var signOutUser = appAuthApi.signOutUser;
  var openUpdatePasswordModal = appAuthApi.openUpdatePasswordModal;
  var bindAuthEvents = appAuthApi.bindAuthEvents;

  // ==================== INIT ====================
  function init() {
    applyTheme(Store.loadTheme());
    bindGlobalEvents();
    bindAuthEvents();
    registerServiceWorker();

    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      updateInstallButtons();
      if (state.view === 'config') renderCurrentView();
    });

    window.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      updateInstallButtons();
      if (state.view === 'config') renderCurrentView();
    });

    var sideInstall = document.getElementById('sidebarInstallBtn');
    var topInstall = document.getElementById('topbarInstallBtn');
    if (sideInstall) sideInstall.addEventListener('click', promptInstallPwa);
    if (topInstall) topInstall.addEventListener('click', promptInstallPwa);

    window.addEventListener('online', function () {
      flushPendingCloudSync();
    });
    window.addEventListener('offline', function () {
      if (state.mode === 'cloud') {
        state.syncStatus = 'offline';
        updateSyncUI();
      }
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') {
        flushPendingCloudSync();
      }
    });

    var sb = Store.getSupabase();
    if (!sb) {
      enterLocalMode();
      return;
    }

    sb.auth.onAuthStateChange(function (event, session) {
      if (event === 'PASSWORD_RECOVERY' && session && session.user) {
        loadCloudSession(session.user);
        setTimeout(openUpdatePasswordModal, 250);
      } else if (event === 'SIGNED_IN' && session && session.user && state.mode === 'auth') {
        loadCloudSession(session.user);
      } else if (event === 'SIGNED_OUT' && state.mode === 'cloud') {
        state.user = null;
        showAuthScreen();
      }
    });

    sb.auth.getSession().then(function (res) {
      var session = res && res.data ? res.data.session : null;
      if (session && session.user) {
        loadCloudSession(session.user);
      } else {
        showAuthScreen();
      }
    }).catch(function () {
      showAuthScreen();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();