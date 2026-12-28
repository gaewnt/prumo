(function (global) {
  'use strict';
  global.PrumoModules = global.PrumoModules || {};  global.PrumoModules.viewsExtra = function (ctx) {
    var state = ctx.state;
    var Store = ctx.Store;
    var Charts = ctx.Charts;
    var Icons = ctx.Icons;
    var esc = ctx.esc;
    var MOODS = ctx.MOODS;
    var getExpenseCategories = ctx.getExpenseCategories;
    var getIncomeCategories = ctx.getIncomeCategories;
    var getHealthDocCategories = ctx.getHealthDocCategories;
    var getSymptomCategories = ctx.getSymptomCategories;
    var getCategoryColor = ctx.getCategoryColor;
    var saveAndRender = ctx.saveAndRender;
    var persistData = ctx.persistData;
    var showToast = ctx.showToast;
    var getModalityById = ctx.getModalityById;
    var getBodyGoalProgress = ctx.getBodyGoalProgress;
    var getWeekStats = ctx.getWeekStats;
    var getMonthFinanceSummary = ctx.getMonthFinanceSummary;
    var getOrInitWellness = ctx.getOrInitWellness;
    var renderCurrentView = function () { return ctx.renderCurrentView(); };
    var openUpdatePasswordModal = function () { return ctx.openUpdatePasswordModal(); };
    var signOutUser = function () { return ctx.signOutUser(); };
    var showAuthScreen = function () { return ctx.showAuthScreen(); };
    var promptInstallPwa = function () { return ctx.promptInstallPwa(); };
    var canInstallPwa = function () { return ctx.canInstallPwa(); };
    var isRunningStandalone = function () { return ctx.isRunningStandalone(); };
    var openConfirmModal = function (opts) { return ctx.openConfirmModal(opts); };
  // ==================== VIEW: FINANÇAS ====================
  function renderFinancas() {
    var root = document.getElementById('view-financas');
    var fin = getMonthFinanceSummary(state.financeMonth);

    var expCats = getExpenseCategories();
    var incCats = getIncomeCategories();
    var allFinCats = [];
    expCats.concat(incCats).forEach(function (c) {
      if (allFinCats.indexOf(c.name) === -1) allFinCats.push(c.name);
    });

    var filteredTxs = fin.transactions
      .filter(function (t) {
        var typeOk = state.financeTypeFilter === 'all' || t.type === state.financeTypeFilter;
        var catOk = state.financeCategoryFilter === 'all' || t.category === state.financeCategoryFilter;
        return typeOk && catOk;
      })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });

    var html = '';

    // Toolbar
    html += '<div class="toolbar">';
    html += '<div class="filter-group">';
    html += '<label class="text-muted" for="financeMonthInput">Mês:</label>';
    html += '<input type="month" class="input" id="financeMonthInput" value="' + esc(state.financeMonth) + '" style="width:auto">';
    html += '</div>';
    html += '<div class="card-actions">';
    html += '<button class="btn btn-soft" data-open-modal="financeCategories">Categorias</button>';
    html += '<button class="btn btn-soft" data-open-modal="bankImport">' + Icons.svg('inbox') + ' Importar extrato</button>';
    html += '<button class="btn btn-soft" data-open-modal="financeGoal">+ Meta financeira</button>';
    html += '<button class="btn btn-primary" data-open-modal="transaction">+ Receita / Despesa</button>';
    html += '</div>';
    html += '</div>';

    // KPI strip
    html += '<div class="kpi-strip kpi-strip-3">';
    html += '<div class="kpi-card"><div class="kpi-label"><span>' + Icons.svg('trending-up') + ' Receitas</span></div><div class="kpi-value text-success">' + esc(Store.formatBRL(fin.income)) + '</div></div>';
    html += '<div class="kpi-card"><div class="kpi-label"><span>' + Icons.svg('trending-down') + ' Despesas</span></div><div class="kpi-value text-danger">' + esc(Store.formatBRL(fin.expense)) + '</div></div>';
    html += '<div class="kpi-card"><div class="kpi-label"><span>' + Icons.svg('wallet') + ' Saldo do mês</span></div><div class="kpi-value ' + (fin.balance >= 0 ? 'text-success' : 'text-danger') + '">' + esc(Store.formatBRL(fin.balance)) + '</div></div>';
    html += '</div>';

    // Charts
    html += '<div class="grid-2">';
    html += '<article class="card"><div class="card-header"><div><h2 class="card-title">' + Icons.svg('pie-chart') + ' Para onde meu dinheiro está indo</h2><p class="card-subtitle">Despesas por categoria no mês</p></div></div><div class="chart-box" id="finExpenseDonut"></div></article>';
    html += '<article class="card"><div class="card-header"><div><h2 class="card-title">' + Icons.svg('bar-chart') + ' Fluxo do Mês</h2><p class="card-subtitle">Entradas vs Saídas e maiores categorias</p></div></div><div class="chart-box" id="finFlowBar"></div></article>';
    html += '</div>';

    // Metas Financeiras
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('target') + ' Metas Financeiras</h2><p class="card-subtitle">Quanto já guardei e quanto falta para cada objetivo</p></div></div>';
    if (state.data.financeGoals.length) {
      html += '<div class="grid-2">';
      state.data.financeGoals.forEach(function (fg) {
        var cur = Number(fg.current) || 0;
        var tgt = Math.max(1, Number(fg.target) || 1);
        var missing = Math.max(0, tgt - cur);
        var pct = Math.min(100, Math.round((cur / tgt) * 100));
        html += '<div class="row-item" style="flex-direction:column; align-items:stretch;">';
        html += '<div class="row-item-head">';
        html += '<div><strong>' + esc(fg.name) + '</strong>' + (fg.deadline ? ' <small class="text-muted">• até ' + esc(Store.formatDateBR(fg.deadline)) + '</small>' : '') + '</div>';
        html += '<div class="card-actions"><button class="btn btn-soft btn-sm" data-deposit-fgoal="' + esc(fg.id) + '">+ Aportar</button><button class="btn btn-sm" data-edit-fgoal="' + esc(fg.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-fgoal="' + esc(fg.id) + '" title="Excluir meta financeira" aria-label="Excluir meta ' + esc(fg.name) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
        html += '<div class="progress-wrap"><div class="progress-meta"><span>' + esc(Store.formatBRL(cur)) + ' de ' + esc(Store.formatBRL(tgt)) + '</span><strong class="' + (missing === 0 ? 'text-success' : '') + '">' + (missing > 0 ? 'Faltam ' + esc(Store.formatBRL(missing)) : 'Concluída!') + ' (' + pct + '%)</strong></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%; background:var(--success)"></div></div></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma meta financeira criada ainda.</div>';
    }
    html += '</article>';

    // Lançamentos
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('receipt') + ' Lançamentos do Mês</h2><p class="card-subtitle">Receitas e despesas registradas</p></div>';
    html += '<div class="filter-group">';
    html += '<select id="finTypeFilter" aria-label="Filtrar tipo de lançamento" style="width:auto"><option value="all" ' + (state.financeTypeFilter === 'all' ? 'selected' : '') + '>Todos os tipos</option><option value="income" ' + (state.financeTypeFilter === 'income' ? 'selected' : '') + '>Somente Receitas</option><option value="expense" ' + (state.financeTypeFilter === 'expense' ? 'selected' : '') + '>Somente Despesas</option></select>';
    html += '<select id="finCategoryFilter" aria-label="Filtrar por categoria" style="width:auto"><option value="all">Todas categorias</option>';
    allFinCats.forEach(function (cname) {
      html += '<option value="' + esc(cname) + '" ' + (state.financeCategoryFilter === cname ? 'selected' : '') + '>' + esc(cname) + '</option>';
    });
    html += '</select></div></div>';
    if (filteredTxs.length) {
      html += '<div class="stack-sm">';
      filteredTxs.forEach(function (tx) {
        var isInc = tx.type === 'income';
        var catColor = getCategoryColor(tx.category, tx.type);
        html += '<div class="row-item">';
        html += '<div class="row-item-main"><div class="row-item-title">' + Icons.svg(isInc ? 'trending-up' : 'trending-down', isInc ? 'text-success' : 'text-danger') + ' ' + esc(tx.description) + '</div>';
        html += '<div class="row-item-sub">' + Icons.svg('calendar', 'ui-ico-sm') + ' ' + esc(Store.formatDateBR(tx.date)) + ' • <span class="pill" style="padding:1px 7px; font-size:0.74rem;"><span class="pill-dot" style="background:' + esc(catColor) + '"></span>' + esc(tx.category) + '</span></div></div>';
        html += '<div class="row-item-right"><strong class="' + (isInc ? 'text-success' : 'text-danger') + '">' + (isInc ? '+' : '-') + esc(Store.formatBRL(tx.amount)) + '</strong>';
        html += '<button class="btn btn-sm" data-edit-tx="' + esc(tx.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-tx="' + esc(tx.id) + '" title="Excluir lançamento" aria-label="Excluir lançamento ' + esc(tx.description) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhum lançamento neste mês.</div>';
    }
    html += '</article>';

    root.innerHTML = html;

    Charts.renderDonutChart(document.getElementById('finExpenseDonut'), fin.categoryItems, {
      centerTitle: 'Despesas',
      centerValue: Store.formatBRL(fin.expense),
      formatValue: Store.formatBRL,
      emptyText: 'Sem despesas no mês selecionado.'
    });

    var barItems = [
      { label: 'Receitas', value: fin.income, color: '#10b981' },
      { label: 'Despesas', value: fin.expense, color: '#ef4444' }
    ].concat(fin.categoryItems.slice(0, 3).map(function (c) {
      return { label: c.label.slice(0, 8), value: c.value, color: c.color, tooltip: c.label };
    }));
    Charts.renderBarChart(document.getElementById('finFlowBar'), barItems, {
      formatValue: function (v) {
        if (v >= 1000) return 'R$' + (v / 1000).toFixed(1) + 'k';
        return 'R$' + Math.round(v);
      }
    });

    document.getElementById('financeMonthInput').addEventListener('change', function (e) {
      if (e.target.value) {
        state.financeMonth = e.target.value;
        renderFinancas();
      }
    });
    document.getElementById('finTypeFilter').addEventListener('change', function (e) {
      state.financeTypeFilter = e.target.value;
      renderFinancas();
    });
    document.getElementById('finCategoryFilter').addEventListener('change', function (e) {
      state.financeCategoryFilter = e.target.value;
      renderFinancas();
    });
  }

  // ==================== VIEW: SAÚDE & BEM-ESTAR ====================
  function renderSaude() {
    var root = document.getElementById('view-saude');
    var week = getWeekStats();
    var wLog = getOrInitWellness(state.wellnessDate);
    var waterGoal = Number(state.data.profile.waterGoalMl) || 2500;
    var waterPct = Math.min(100, Math.round(((Number(wLog.waterMl) || 0) / waterGoal) * 100));

    var filteredDocs = state.data.healthDocs.filter(function (doc) {
      var typeOk = state.healthDocFilter === 'all' || doc.type === state.healthDocFilter;
      var q = state.healthDocSearch.trim().toLowerCase();
      var searchOk = !q || doc.title.toLowerCase().indexOf(q) !== -1 || (doc.provider || '').toLowerCase().indexOf(q) !== -1;
      return typeOk && searchOk;
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });

    var html = '';

    html += '<div class="grid-2">';

    // Form de Registro Diário de Saúde
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('stethoscope') + ' Registro do Dia</h2><p class="card-subtitle">Sono, água, humor, alimentação e sintomas</p></div>';
    html += '<input type="date" class="input" id="wellnessDateInput" aria-label="Data do registro de saúde" value="' + esc(state.wellnessDate) + '" style="width:auto"></div>';

    html += '<form id="wellnessForm" class="stack">';

    // Água rápida
    html += '<div class="row-item" style="flex-direction:column; align-items:stretch;">';
    html += '<div class="progress-meta"><strong>' + Icons.svg('droplet') + ' Água: <span id="wWaterDisplay">' + (wLog.waterMl || 0) + '</span> ml</strong><span class="text-muted" id="wWaterMeta">Meta: ' + waterGoal + ' ml (' + waterPct + '%)</span></div>';
    html += '<div class="progress-track"><div class="progress-fill" id="wWaterFill" style="width:' + waterPct + '%; background:#0ea5e9"></div></div>';
    html += '<div class="water-controls" style="margin-top:6px;">';
    html += '<button type="button" class="btn btn-soft btn-sm" data-w-water="250">+250ml</button>';
    html += '<button type="button" class="btn btn-soft btn-sm" data-w-water="500">+500ml</button>';
    html += '<button type="button" class="btn btn-sm" data-w-water="-250">-250ml</button>';
    html += '<input type="number" class="input" id="wWaterInput" aria-label="Quantidade de água em mililitros" value="' + esc(wLog.waterMl || 0) + '" min="0" step="50" style="width:105px; min-height:38px; padding:4px 8px;">';
    html += '</div></div>';

    // Sono
    html += '<div class="form-grid">';
    html += '<div class="form-field"><label for="wSleepHours">' + Icons.svg('bed', 'ui-ico-sm') + ' Horas de sono</label><input type="number" step="0.1" min="0" max="24" class="input" id="wSleepHours" value="' + esc(wLog.sleepHours || '') + '" placeholder="Ex: 7.5"></div>';
    html += '<div class="form-field"><label for="wSleepQuality">Qualidade do sono</label><select id="wSleepQuality">';
    [
      { v: 5, t: '5 - Excelente' },
      { v: 4, t: '4 - Boa' },
      { v: 3, t: '3 - Regular' },
      { v: 2, t: '2 - Agitada' },
      { v: 1, t: '1 - Ruim' }
    ].forEach(function (opt) {
      html += '<option value="' + opt.v + '" ' + (Number(wLog.sleepQuality || 4) === opt.v ? 'selected' : '') + '>' + opt.t + '</option>';
    });
    html += '</select></div></div>';

    // Humor
    html += '<div class="form-field"><label>' + Icons.svg('mood-good', 'ui-ico-sm') + ' Humor</label><div class="mood-pills" id="wMoodPills">';
    MOODS.forEach(function (m) {
      var mSel = wLog.mood === m.key;
      html += '<button type="button" class="mood-btn ' + (mSel ? 'selected' : '') + '" data-select-mood="' + esc(m.key) + '" aria-pressed="' + (mSel ? 'true' : 'false') + '">' + Icons.svg(m.icon) + ' ' + esc(m.label) + '</button>';
    });
    html += '</div></div>';

    // Alimentação
    html += '<div class="form-field"><label for="wDiet">' + Icons.svg('utensils', 'ui-ico-sm') + ' Alimentação do dia</label><textarea id="wDiet" placeholder="Como foram suas refeições hoje? Ex: Café proteico, almoço equilibrado, frutas...">' + esc(wLog.diet || '') + '</textarea></div>';

    // Sintomas
    var symptomCats = getSymptomCategories();
    html += '<div class="form-field"><div class="field-label-row"><label>' + Icons.svg('bandaid', 'ui-ico-sm') + ' Sintomas</label><button type="button" class="btn btn-soft btn-sm" style="min-height:30px; padding:2px 9px; font-size:0.76rem;" data-open-modal="symptomCategories">+ Gerenciar sintomas</button></div><div class="mood-pills" style="margin-bottom:6px;">';
    var currentSyms = Array.isArray(wLog.symptoms) ? wLog.symptoms : [];
    symptomCats.forEach(function (sym) {
      var active = currentSyms.indexOf(sym) !== -1;
      html += '<button type="button" class="mood-btn ' + (active ? 'selected' : '') + '" data-toggle-symptom="' + esc(sym) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' + esc(sym) + '</button>';
    });
    html += '</div>';
    var customSyms = currentSyms.filter(function (s) { return symptomCats.indexOf(s) === -1; });
    html += '<input class="input" id="wExtraSymptoms" aria-label="Outros sintomas separados por vírgula" value="' + esc(customSyms.join(', ')) + '" placeholder="Outros sintomas (separados por vírgula)"></div>';

    html += '<div><button type="submit" class="btn btn-primary">Salvar registro de saúde</button></div>';
    html += '</form>';
    html += '</article>';

    // Resumo da Semana
    html += '<div class="stack">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('bar-chart') + ' Como foi minha semana</h2><p class="card-subtitle">Últimos 7 dias • Sono, água, humor e sintomas</p></div></div>';
    html += '<div class="grid-2">';
    html += '<div class="kpi-card" style="box-shadow:none; background:var(--surface-soft)"><div class="kpi-label"><span>' + Icons.svg('bed') + ' Média de sono</span></div><div class="kpi-value">' + (week.avgSleep ? week.avgSleep.toFixed(1) + 'h' : '—') + '</div></div>';
    html += '<div class="kpi-card" style="box-shadow:none; background:var(--surface-soft)"><div class="kpi-label"><span>' + Icons.svg('droplet') + ' Média de água</span></div><div class="kpi-value">' + (week.avgWater ? week.avgWater + ' ml' : '—') + '</div></div>';
    html += '</div>';
    html += '<div class="chart-box" id="wellnessSleepChart"></div>';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">Humor na semana</div><div class="row-item-sub">';
    var moodSummaryHtml = MOODS.filter(function (m) { return week.moodCounts[m.key]; })
      .map(function (m) { return '<span style="display:inline-flex; align-items:center; gap:3px; margin-right:8px;">' + Icons.svg(m.icon, 'ui-ico-sm') + ' ' + esc(m.label) + ': ' + week.moodCounts[m.key] + 'd</span>'; });
    html += moodSummaryHtml.length ? moodSummaryHtml.join(' ') : 'Sem registros de humor na semana.';
    html += '</div></div></div>';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">Sintomas observados (7 dias)</div><div class="row-item-sub">' + (week.recentSymptoms.length ? esc(week.recentSymptoms.join(', ')) : 'Nenhum sintoma registrado nos últimos 7 dias.') + '</div></div></div>';
    html += '</article>';
    html += '</div>';

    html += '</div>'; // end grid-2

    // Exames & Consultas
    var docCats = getHealthDocCategories();
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('folder') + ' Exames &amp; Consultas</h2><p class="card-subtitle">Guarde links para pastas locais ou Google Drive</p></div>';
    html += '<div class="card-actions"><button class="btn btn-soft btn-sm" data-open-modal="healthDocCategories">Categorias</button><button class="btn btn-primary btn-sm" data-open-modal="healthDoc">+ Adicionar documento</button></div></div>';
    html += '<div class="toolbar"><div class="filter-group">';
    html += '<input class="input" id="healthDocSearch" aria-label="Buscar exame, médico ou clínica" value="' + esc(state.healthDocSearch) + '" placeholder="Buscar exame, médico ou clínica...">';
    html += '<select id="healthDocFilter" aria-label="Filtrar por tipo de documento"><option value="all">Todas categorias</option>';
    docCats.forEach(function (dc) {
      html += '<option value="' + esc(dc) + '" ' + (state.healthDocFilter === dc ? 'selected' : '') + '>' + esc(dc) + '</option>';
    });
    html += '</select></div></div>';

    if (filteredDocs.length) {
      html += '<div class="stack-sm">';
      filteredDocs.forEach(function (doc) {
        var isWeb = /^https?:\/\//i.test(doc.link || '');
        html += '<div class="row-item">';
        html += '<div class="row-item-main"><div class="row-item-title"><span class="pill pill-info">' + esc(doc.type) + '</span> ' + esc(doc.title) + '</div>';
        html += '<div class="row-item-sub">' + Icons.svg('calendar', 'ui-ico-sm') + ' ' + esc(Store.formatDateBR(doc.date)) + (doc.provider ? ' • ' + Icons.svg('building', 'ui-ico-sm') + ' ' + esc(doc.provider) : '') + (doc.notes ? ' • ' + esc(doc.notes) : '') + '</div>';
        if (doc.link) {
          html += '<div class="row-item-sub">' + Icons.svg('link', 'ui-ico-sm') + ' ' + esc(doc.link) + '</div>';
        }
        html += '</div>';
        html += '<div class="row-item-right">';
        if (doc.link) {
          if (isWeb) {
            html += '<a class="btn btn-soft btn-sm" href="' + esc(doc.link) + '" target="_blank" rel="noopener noreferrer">Abrir link ' + Icons.svg('arrow-up-right', 'ui-ico-sm') + '</a>';
          } else {
            html += '<button class="btn btn-soft btn-sm" data-copy-link="' + esc(doc.link) + '">Copiar caminho</button>';
          }
        }
        html += '<button class="btn btn-sm" data-edit-hdoc="' + esc(doc.id) + '">Editar</button>';
        html += '<button class="icon-btn icon-btn-sm" data-del-hdoc="' + esc(doc.id) + '" title="Excluir documento" aria-label="Excluir documento ' + esc(doc.title) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button>';
        html += '</div></div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhum exame ou consulta cadastrado.</div>';
    }
    html += '</article>';

    root.innerHTML = html;

    Charts.renderBarChart(document.getElementById('wellnessSleepChart'), week.last7.map(function (d) {
      var l = state.data.wellnessLogs[d];
      return {
        label: Store.getWeekdayShort(d),
        value: l && l.sleepHours ? Number(l.sleepHours) : 0,
        color: '#ec4899',
        tooltip: Store.formatDateBR(d)
      };
    }), {
      height: 150,
      goalValue: 8,
      formatValue: function (v) { return v > 0 ? v + 'h' : '0'; }
    });

    document.getElementById('wellnessDateInput').addEventListener('change', function (e) {
      state.wellnessDate = e.target.value || state.today;
      renderSaude();
    });

    document.getElementById('wellnessForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var log = getOrInitWellness(state.wellnessDate);
      log.waterMl = Math.max(0, Number(document.getElementById('wWaterInput').value) || 0);
      var slp = parseFloat(document.getElementById('wSleepHours').value);
      log.sleepHours = isNaN(slp) ? '' : slp;
      log.sleepQuality = Number(document.getElementById('wSleepQuality').value) || 4;
      log.diet = document.getElementById('wDiet').value.trim();

      var selectedBtns = Array.prototype.slice.call(document.querySelectorAll('[data-toggle-symptom].selected'));
      var syms = selectedBtns.map(function (b) { return b.getAttribute('data-toggle-symptom'); });
      var extras = document.getElementById('wExtraSymptoms').value.split(',')
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
      extras.forEach(function (ex) {
        if (syms.indexOf(ex) === -1) syms.push(ex);
      });
      log.symptoms = syms;

      saveAndRender();
      showToast('Registro de saúde salvo!');
    });

    document.getElementById('healthDocSearch').addEventListener('input', function (e) {
      state.healthDocSearch = e.target.value;
      renderSaude();
    });
    document.getElementById('healthDocFilter').addEventListener('change', function (e) {
      state.healthDocFilter = e.target.value;
      renderSaude();
    });
  }

  // ==================== VIEW: TREINOS & CORPO ====================
  function renderTreinos() {
    var root = document.getElementById('view-treinos');
    var week = getWeekStats();

    var filteredWorkouts = state.data.workoutLogs
      .filter(function (w) { return state.workoutModalityFilter === 'all' || w.modalityId === state.workoutModalityFilter; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });

    var sortedMetrics = state.data.bodyMetrics.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });

    var html = '';

    // Toolbar
    html += '<div class="toolbar">';
    html += '<div class="filter-group">';
    html += '<span class="pill pill-warning">Semana: ' + week.workoutSessions.length + ' treinos (' + esc(Store.formatDuration(week.totalWorkoutMinutes)) + ')</span>';
    html += '</div>';
    html += '<div class="card-actions">';
    html += '<button class="btn btn-soft" data-open-modal="modality">+ Modalidade</button>';
    html += '<button class="btn btn-soft" data-open-modal="bodyGoal">+ Meta corporal</button>';
    html += '<button class="btn btn-soft" data-open-modal="bodyMetric">+ Medida</button>';
    html += '<button class="btn btn-primary" data-open-modal="workout">+ Registrar treino</button>';
    html += '</div>';
    html += '</div>';

    // Modalidades cadastradas
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('award') + ' Modalidades Cadastradas</h2><p class="card-subtitle">Musculação, corrida, yoga e suas modalidades</p></div></div>';
    html += '<div class="area-tabs">';
    state.data.workoutModalities.forEach(function (m) {
      html += '<span class="pill pill-accent" style="border-color:' + esc(m.color) + '66; padding:4px 8px 4px 11px;"><span class="pill-dot" style="background:' + esc(m.color) + '"></span>' + Icons.svg(m.icon, 'ui-ico-sm') + ' ' + esc(m.name) + ' <button type="button" class="pill-remove-btn" data-del-modality="' + esc(m.id) + '" title="Remover modalidade" aria-label="Remover modalidade ' + esc(m.name) + '">' + Icons.svg('x', 'ui-ico-sm') + '</button></span>';
    });
    html += '</div>';
    html += '</article>';

    // Gráficos de Evolução Corporal e Treinos da Semana
    html += '<div class="grid-2">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('trending-up') + ' Evolução Corporal</h2><p class="card-subtitle">Acompanhamento ao longo do tempo</p></div>';
    html += '<select id="bodyChartMetricSel" aria-label="Selecionar métrica corporal" style="width:auto"><option value="weight" ' + (state.bodyChartMetric === 'weight' ? 'selected' : '') + '>Peso (kg)</option><option value="bodyFat" ' + (state.bodyChartMetric === 'bodyFat' ? 'selected' : '') + '>% Gordura</option><option value="waist" ' + (state.bodyChartMetric === 'waist' ? 'selected' : '') + '>Cintura (cm)</option></select></div>';
    html += '<div class="chart-box" id="treinosBodyChart"></div>';
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('bar-chart') + ' Treinos na Semana</h2><p class="card-subtitle">Duração em minutos por dia</p></div></div>';
    html += '<div class="chart-box" id="treinosWeekChart"></div>';
    html += '</article>';
    html += '</div>';

    // Metas Corporais
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('target') + ' Metas Corporais</h2><p class="card-subtitle">Defina objetivos de peso, medidas ou composição</p></div></div>';
    if (state.data.bodyGoals.length) {
      html += '<div class="grid-3">';
      state.data.bodyGoals.forEach(function (bg) {
        var p = getBodyGoalProgress(bg);
        html += '<div class="row-item" style="flex-direction:column; align-items:stretch;">';
        html += '<div class="row-item-head"><strong>' + esc(bg.title) + '</strong>';
        html += '<div class="card-actions"><button class="btn btn-sm" data-edit-bgoal="' + esc(bg.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-bgoal="' + esc(bg.id) + '" title="Excluir meta corporal" aria-label="Excluir meta corporal ' + esc(bg.title) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div></div>';
        html += '<div class="progress-wrap"><div class="progress-meta"><span>Atual: <strong>' + esc(bg.current + ' ' + (bg.unit || '')) + '</strong></span><span>Meta: ' + esc(bg.target + ' ' + (bg.unit || '')) + '</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + p.pct + '%; background:var(--warning)"></div></div>';
        html += '<small class="text-muted">' + esc(p.remainingText) + ' (' + p.pct + '%)</small></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma meta corporal definida.</div>';
    }
    html += '</article>';

    // Sessões de Treino & Medidas Corporais
    html += '<div class="grid-2">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('file-text') + ' Sessões de Treino</h2><p class="card-subtitle">Duração e atividades realizadas</p></div>';
    html += '<select id="workoutModalityFilter" aria-label="Filtrar treinos por modalidade" style="width:auto"><option value="all">Todas modalidades</option>';
    state.data.workoutModalities.forEach(function (m) {
      html += '<option value="' + esc(m.id) + '" ' + (state.workoutModalityFilter === m.id ? 'selected' : '') + '>' + esc(m.name) + '</option>';
    });
    html += '</select></div>';
    if (filteredWorkouts.length) {
      html += '<div class="stack-sm">';
      filteredWorkouts.forEach(function (w) {
        var mod = getModalityById(w.modalityId);
        html += '<div class="row-item">';
        html += '<div class="row-item-main"><div class="row-item-title"><span class="pill pill-accent" style="border-color:' + esc(mod.color) + '66"><span class="pill-dot" style="background:' + esc(mod.color) + '"></span>' + Icons.svg(mod.icon, 'ui-ico-sm') + ' ' + esc(mod.name) + '</span> • ' + esc(Store.formatDuration(w.duration)) + '</div>';
        html += '<div class="row-item-sub">' + Icons.svg('calendar', 'ui-ico-sm') + ' ' + esc(Store.formatDateBR(w.date)) + ' • ' + esc(w.activities) + (w.notes ? ' (' + esc(w.notes) + ')' : '') + '</div></div>';
        html += '<div class="row-item-right"><button class="btn btn-sm" data-edit-workout="' + esc(w.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-workout="' + esc(w.id) + '" title="Excluir treino" aria-label="Excluir treino de ' + esc(mod.name) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma sessão de treino registrada.</div>';
    }
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('ruler') + ' Registro de Medidas</h2><p class="card-subtitle">Histórico de peso, % gordura e cintura</p></div></div>';
    if (sortedMetrics.length) {
      html += '<div class="stack-sm">';
      sortedMetrics.slice().reverse().forEach(function (m) {
        var parts = [];
        if (m.weight !== '' && m.weight !== null && m.weight !== undefined) parts.push('Peso: ' + m.weight + ' kg');
        if (m.bodyFat !== '' && m.bodyFat !== null && m.bodyFat !== undefined) parts.push('Gordura: ' + m.bodyFat + '%');
        if (m.waist !== '' && m.waist !== null && m.waist !== undefined) parts.push('Cintura: ' + m.waist + ' cm');
        html += '<div class="row-item">';
        html += '<div class="row-item-main"><div class="row-item-title">' + Icons.svg('calendar', 'ui-ico-sm') + ' ' + esc(Store.formatDateBR(m.date)) + '</div>';
        html += '<div class="row-item-sub">' + esc(parts.join(' • ')) + (m.notes ? ' • ' + esc(m.notes) : '') + '</div></div>';
        html += '<div class="row-item-right"><button class="icon-btn icon-btn-sm" data-del-bmetric="' + esc(m.id) + '" title="Excluir medida" aria-label="Excluir medida de ' + esc(Store.formatDateBR(m.date)) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma medida corporal registrada ainda.</div>';
    }
    html += '</article>';
    html += '</div>';

    root.innerHTML = html;

    // Charts
    var unitMap = { weight: 'kg', bodyFat: '%', waist: 'cm' };
    var goalForMetric = state.data.bodyGoals.find(function (g) { return g.metric === state.bodyChartMetric; });
    Charts.renderLineChart(document.getElementById('treinosBodyChart'), sortedMetrics.map(function (m) {
      return { label: Store.formatShortDateBR(m.date), value: m[state.bodyChartMetric] };
    }), {
      color: '#f59e0b',
      targetValue: goalForMetric ? goalForMetric.target : null,
      formatValue: function (v) { return v.toFixed(1) + unitMap[state.bodyChartMetric]; },
      formatTick: function (v) { return v.toFixed(1); }
    });

    Charts.renderBarChart(document.getElementById('treinosWeekChart'), week.workoutMinutesByDay.map(function (d) {
      return { label: d.label, value: d.value, color: '#f59e0b', tooltip: Store.formatDateBR(d.date) };
    }), {
      formatValue: function (v) { return v > 0 ? v + 'm' : '0'; }
    });

    document.getElementById('bodyChartMetricSel').addEventListener('change', function (e) {
      state.bodyChartMetric = e.target.value;
      renderTreinos();
    });
    document.getElementById('workoutModalityFilter').addEventListener('change', function (e) {
      state.workoutModalityFilter = e.target.value;
      renderTreinos();
    });
  }

  // ==================== VIEW: AJUSTES & BACKUP ====================
  function renderConfig() {
    var root = document.getElementById('view-config');
    var p = state.data.profile;

    var html = '';
    html += '<div class="grid-2">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('user') + ' Metas Globais &amp; Preferências</h2><p class="card-subtitle">Ajuste seus parâmetros diários e semanais</p></div></div>';
    html += '<form id="profileForm" class="form-grid">';
    html += '<div class="form-field full"><label for="cfgName">Seu nome</label><input class="input" id="cfgName" value="' + esc(p.name || '') + '"></div>';
    html += '<div class="form-field"><label for="cfgStudyGoal">Meta semanal de estudos (h)</label><input type="number" min="1" class="input" id="cfgStudyGoal" value="' + esc(p.weeklyStudyGoalHours || 14) + '"></div>';
    html += '<div class="form-field"><label for="cfgWaterGoal">Meta diária de água (ml)</label><input type="number" min="500" step="100" class="input" id="cfgWaterGoal" value="' + esc(p.waterGoalMl || 2500) + '"></div>';
    html += '<div class="form-field"><label for="cfgWorkoutGoal">Meta semanal de treinos</label><input type="number" min="1" class="input" id="cfgWorkoutGoal" value="' + esc(p.weeklyWorkoutGoalSessions || 4) + '"></div>';
    html += '<div class="form-field full"><button type="submit" class="btn btn-primary">Salvar preferências</button></div>';
    html += '</form>';
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('cloud') + ' Conta &amp; Sincronização</h2><p class="card-subtitle">Seus dados pessoais isolados por conta na nuvem</p></div></div>';
    html += '<div class="stack">';
    if (state.mode === 'cloud' && state.user) {
      html += '<p>Conectado como <strong>' + esc(state.user.email) + '</strong>.</p>';
      html += '<div style="display:flex; flex-wrap:wrap; gap:8px;">';
      html += '<button class="btn btn-soft" id="cfgSyncNowBtn">' + Icons.svg('refresh') + ' Sincronizar agora</button>';
      html += '<button class="btn" id="cfgChangePassBtn">' + Icons.svg('key') + ' Alterar senha</button>';
      if (Store.hasLocalSavedData()) {
        html += '<button class="btn btn-soft" id="cfgImportLocalBtn">' + Icons.svg('inbox') + ' Importar dados locais deste navegador</button>';
      }
      html += '<button class="btn btn-danger" id="cfgLogoutBtn">Sair da conta</button>';
      html += '</div>';
    } else {
      html += '<p class="text-muted">Você está usando o modo visitante local. Crie uma conta gratuita para acessar seus dados em qualquer celular, tablet ou computador.</p>';
      html += '<div><button class="btn btn-primary" id="cfgGoAuthBtn">Entrar ou criar conta</button></div>';
    }
    html += '</div>';
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('smartphone') + ' Instalar no Celular (App Nativo sem APK)</h2><p class="card-subtitle">Use o Prumo direto da tela inicial como aplicativo</p></div></div>';
    html += '<div class="stack">';
    if (isRunningStandalone()) {
      html += '<p class="text-success"><strong>' + Icons.svg('check-circle') + ' O Prumo já está instalado e rodando como aplicativo!</strong></p>';
    } else if (canInstallPwa()) {
      html += '<p class="text-muted">Seu navegador permite instalar o Prumo diretamente na tela inicial (WebAPK / PWA), sem precisar baixar APK.</p>';
      html += '<div><button class="btn btn-primary" id="cfgInstallPwaBtn">' + Icons.svg('smartphone') + ' Instalar Prumo agora</button></div>';
    } else {
      html += '<p class="text-muted"><strong>Android (Chrome):</strong> toque no menu <strong>⋮</strong> e depois em <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.<br><strong>iPhone / iPad (Safari):</strong> toque em <strong>Compartilhar</strong> e escolha <strong>Adicionar à Tela de Início</strong>.</p>';
    }
    html += '</div>';
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('save') + ' Backup em arquivo (.json)</h2><p class="card-subtitle">Exporte ou restaure uma cópia manual dos seus dados</p></div></div>';
    html += '<div class="stack">';
    html += '<p class="text-muted">Você pode exportar um backup completo em JSON a qualquer momento ou carregar dados de exemplo para testar.</p>';
    html += '<div style="display:flex; flex-wrap:wrap; gap:8px;">';
    html += '<button class="btn btn-primary" id="exportBackupBtn">' + Icons.svg('download') + ' Exportar Backup (.json)</button>';
    html += '<label class="btn" style="cursor:pointer;">' + Icons.svg('upload') + ' Importar Backup<input type="file" id="importBackupInput" accept="application/json" hidden></label>';
    html += '</div>';
    html += '<hr style="border:none; border-top:1px solid var(--border); width:100%;">';
    html += '<div style="display:flex; flex-wrap:wrap; gap:8px;">';
    html += '<button class="btn btn-soft" id="restoreDemoBtn">' + Icons.svg('sparkles') + ' Restaurar dados de exemplo</button>';
    html += '<button class="btn btn-danger" id="clearAllDataBtn">' + Icons.svg('trash') + ' Limpar tudo (começar do zero)</button>';
    html += '</div>';
    html += '</div>';
    html += '</article>';
    html += '</div>';

    root.innerHTML = html;

    document.getElementById('profileForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.data.profile.name = document.getElementById('cfgName').value.trim() || 'Você';
      state.data.profile.weeklyStudyGoalHours = Math.max(1, Number(document.getElementById('cfgStudyGoal').value) || 14);
      state.data.profile.waterGoalMl = Math.max(500, Number(document.getElementById('cfgWaterGoal').value) || 2500);
      state.data.profile.weeklyWorkoutGoalSessions = Math.max(1, Number(document.getElementById('cfgWorkoutGoal').value) || 4);
      saveAndRender();
      showToast('Preferências atualizadas!');
    });

    document.getElementById('exportBackupBtn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'prumo-backup-' + state.today + '.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exportado!');
    });

    document.getElementById('importBackupInput').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          state.data = Store.normalizeData(parsed);
          saveAndRender();
          showToast('Backup importado com sucesso!');
        } catch (err) {
          showToast('Arquivo de backup inválido.');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('restoreDemoBtn').addEventListener('click', function () {
      openConfirmModal({
        title: 'Restaurar dados de exemplo',
        message: 'Deseja substituir os dados atuais pelos dados de exemplo do Prumo?',
        confirmLabel: 'Restaurar exemplo',
        onConfirm: function () {
          state.data = Store.createDemoData();
          saveAndRender();
          showToast('Dados de exemplo restaurados!');
        }
      });
    });

    document.getElementById('clearAllDataBtn').addEventListener('click', function () {
      openConfirmModal({
        title: 'Limpar todos os dados',
        message: 'Tem certeza que deseja apagar todos os registros e começar do zero? Essa ação não pode ser desfeita.',
        confirmLabel: 'Limpar tudo',
        danger: true,
        onConfirm: function () {
          state.data = Store.createEmptyData();
          saveAndRender();
          showToast('Todos os dados foram limpos.');
        }
      });
    });

    var syncBtn = document.getElementById('cfgSyncNowBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', function () {
        persistData(true);
        showToast('Sincronizando com a nuvem...');
      });
    }
    var passBtn = document.getElementById('cfgChangePassBtn');
    if (passBtn) {
      passBtn.addEventListener('click', openUpdatePasswordModal);
    }
    var impLocalBtn = document.getElementById('cfgImportLocalBtn');
    if (impLocalBtn) {
      impLocalBtn.addEventListener('click', function () {
        openConfirmModal({
          title: 'Importar dados locais',
          message: 'Substituir os dados atuais desta conta pelos dados salvos localmente neste navegador?',
          confirmLabel: 'Importar dados locais',
          onConfirm: function () {
            state.data = Store.loadData();
            persistData(true);
            renderCurrentView();
            showToast('Dados locais importados para sua conta!');
          }
        });
      });
    }
    var logoutBtn = document.getElementById('cfgLogoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', signOutUser);
    var goAuthBtn = document.getElementById('cfgGoAuthBtn');
    if (goAuthBtn) goAuthBtn.addEventListener('click', showAuthScreen);
    var installPwaBtn = document.getElementById('cfgInstallPwaBtn');
    if (installPwaBtn) installPwaBtn.addEventListener('click', promptInstallPwa);
  }

    return {
      renderFinancas: renderFinancas,
      renderSaude: renderSaude,
      renderTreinos: renderTreinos,
      renderConfig: renderConfig
    };
  };
})(window);