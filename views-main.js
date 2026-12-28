(function (global) {
  'use strict';
  global.PrumoModules = global.PrumoModules || {};  global.PrumoModules.viewsMain = function (ctx) {
    var state = ctx.state;
    var Store = ctx.Store;
    var Charts = ctx.Charts;
    var Icons = ctx.Icons;
    var esc = ctx.esc;
    var saveAndRender = ctx.saveAndRender;
    var showToast = ctx.showToast;
    var getAreaById = ctx.getAreaById;
    var getSubjectById = ctx.getSubjectById;
    var getStudyCategories = ctx.getStudyCategories;
    var getStudyCategoryColor = ctx.getStudyCategoryColor;
    var getGoalProgress = ctx.getGoalProgress;
    var getBodyGoalProgress = ctx.getBodyGoalProgress;
    var getWeekStats = ctx.getWeekStats;
    var getMonthFinanceSummary = ctx.getMonthFinanceSummary;
    var getMoodObj = ctx.getMoodObj;
    var getOrInitCheckin = ctx.getOrInitCheckin;
  // ==================== VIEW: HOME ====================
  function renderHome() {
    var root = document.getElementById('view-home');
    var week = getWeekStats();
    var monthStr = state.today.slice(0, 7);
    var fin = getMonthFinanceSummary(monthStr);
    var todayWellness = state.data.wellnessLogs[state.today] || { waterMl: 0, sleepHours: 0, mood: '', diet: '', symptoms: [] };
    var todayCheckin = state.data.checkins[state.today];
    var currentQuarter = Store.getQuarterFromDate(new Date());
    var quarterGoals = state.data.quarterlyGoals.filter(function (g) { return g.quarter === currentQuarter; });
    if (!quarterGoals.length) quarterGoals = state.data.quarterlyGoals.slice(0, 4);

    var studyGoalMins = (Number(state.data.profile.weeklyStudyGoalHours) || 14) * 60;
    var studyPct = Math.min(100, Math.round((week.totalStudyMinutes / Math.max(1, studyGoalMins)) * 100));
    var waterGoal = Number(state.data.profile.waterGoalMl) || 2500;
    var waterPct = Math.min(100, Math.round(((Number(todayWellness.waterMl) || 0) / waterGoal) * 100));
    var moodObj = getMoodObj(todayWellness.mood);

    var html = '';

    // KPI Strip
    html += '<div class="kpi-strip">';
    html += '<div class="kpi-card">';
    html += '<div class="kpi-label"><span>' + Icons.svg('book-open') + ' Estudos (semana)</span><span class="pill pill-primary">' + studyPct + '%</span></div>';
    html += '<div class="kpi-value">' + esc(Store.formatDuration(week.totalStudyMinutes)) + '</div>';
    html += '<div class="kpi-sub">Meta semanal: ' + esc(state.data.profile.weeklyStudyGoalHours) + 'h</div>';
    html += '</div>';

    html += '<div class="kpi-card">';
    html += '<div class="kpi-label"><span>' + Icons.svg('wallet') + ' Saldo do mês</span><span class="pill ' + (fin.balance >= 0 ? 'pill-success' : 'pill-danger') + '">' + esc(monthStr.split('-').reverse().join('/')) + '</span></div>';
    html += '<div class="kpi-value ' + (fin.balance >= 0 ? 'text-success' : 'text-danger') + '">' + esc(Store.formatBRL(fin.balance)) + '</div>';
    html += '<div class="kpi-sub">+' + esc(Store.formatBRL(fin.income)) + ' / -' + esc(Store.formatBRL(fin.expense)) + '</div>';
    html += '</div>';

    html += '<div class="kpi-card">';
    html += '<div class="kpi-label"><span>' + Icons.svg('heart') + ' Saúde hoje</span><span class="pill">' + Icons.svg(moodObj.icon, 'ui-ico-sm') + ' ' + esc(moodObj.label) + '</span></div>';
    html += '<div class="kpi-value">' + (todayWellness.waterMl || 0) + ' ml</div>';
    html += '<div class="kpi-sub">Sono: ' + (todayWellness.sleepHours ? todayWellness.sleepHours + 'h' : '—') + ' • Meta água ' + waterPct + '%</div>';
    html += '</div>';

    html += '<div class="kpi-card">';
    html += '<div class="kpi-label"><span>' + Icons.svg('dumbbell') + ' Treinos (semana)</span><span class="pill pill-warning">' + week.workoutSessions.length + '/' + (state.data.profile.weeklyWorkoutGoalSessions || 4) + '</span></div>';
    html += '<div class="kpi-value">' + week.workoutSessions.length + ' sessões</div>';
    html += '<div class="kpi-sub">Total: ' + esc(Store.formatDuration(week.totalWorkoutMinutes)) + ' na semana</div>';
    html += '</div>';
    html += '</div>';

    // Main Dashboard Grid
    html += '<div class="grid-home">';

    // Card 1: Check-in Diário (Hoje)
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('sunrise') + ' Check-in de Hoje</h2><p class="card-subtitle">' + esc(Store.formatDateBR(state.today)) + ' • Intenção, prioridades e gratidão</p></div>';
    html += '<div class="card-actions"><button class="btn btn-soft btn-sm" data-open-modal="checkin">Editar</button></div></div>';
    if (todayCheckin && (todayCheckin.intention || (todayCheckin.priorities && todayCheckin.priorities.length) || todayCheckin.gratitude)) {
      if (todayCheckin.intention) {
        html += '<div class="checkin-quote"><small>Intenção do dia</small>' + esc(todayCheckin.intention) + '</div>';
      }
      if (todayCheckin.priorities && todayCheckin.priorities.length) {
        var donePr = todayCheckin.priorities.filter(function (p) { return p.done; }).length;
        html += '<div class="stack-sm">';
        html += '<div class="progress-meta"><strong>Prioridades (' + donePr + '/' + todayCheckin.priorities.length + ')</strong></div>';
        todayCheckin.priorities.forEach(function (pr) {
          html += '<div class="check-row ' + (pr.done ? 'done' : '') + '">';
          html += '<input type="checkbox" id="home-pr-' + esc(pr.id) + '" data-toggle-priority="' + esc(pr.id) + '" data-date="' + esc(state.today) + '" ' + (pr.done ? 'checked' : '') + '>';
          html += '<label for="home-pr-' + esc(pr.id) + '"><span>' + esc(pr.text) + '</span></label>';
          html += '</div>';
        });
        html += '</div>';
      }
      if (todayCheckin.gratitude) {
        html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg('heart-handshake') + ' Gratidão</div><div class="row-item-sub">' + esc(todayCheckin.gratitude) + '</div></div></div>';
      }
    } else {
      html += '<div class="empty-state">Você ainda não fez o check-in de hoje. <br><br><button class="btn btn-primary btn-sm" data-open-modal="checkin">Fazer check-in agora</button></div>';
    }
    html += '</article>';

    // Card 2: Metas do Trimestre por Área da Vida
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('compass') + ' Metas do Trimestre</h2><p class="card-subtitle">' + esc(currentQuarter.replace('-', ' ')) + ' • Progresso por área da vida</p></div>';
    html += '<div class="card-actions"><button class="btn btn-sm" data-jump="vida">Ver todas</button><button class="btn btn-soft btn-sm" data-open-modal="quarterlyGoal">+ Meta</button></div></div>';
    if (quarterGoals.length) {
      html += '<div class="stack">';
      quarterGoals.slice(0, 4).forEach(function (g) {
        var area = getAreaById(g.areaId);
        var prog = getGoalProgress(g);
        html += '<div class="progress-wrap">';
        html += '<div class="progress-meta"><span><span class="pill pill-accent" style="border-color:' + esc(area.color) + '66"><span class="pill-dot" style="background:' + esc(area.color) + '"></span>' + Icons.svg(area.icon, 'ui-ico-sm') + ' ' + esc(area.name) + '</span> <strong>' + esc(g.title) + '</strong></span><span class="text-muted">' + esc(prog.label) + ' (' + prog.pct + '%)</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + prog.pct + '%; background:' + esc(area.color) + '"></div></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma meta cadastrada para este trimestre.</div>';
    }
    html += '</article>';

    // Card 3: Estudos — Resumo da Semana & Matérias
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('book-open') + ' Estudos na Semana</h2><p class="card-subtitle">Horas estudadas por dia e metas das matérias</p></div>';
    html += '<div class="card-actions"><button class="btn btn-sm" data-jump="estudos">Detalhes</button><button class="btn btn-soft btn-sm" data-open-modal="study">+ Estudo</button></div></div>';
    html += '<div class="chart-box" id="homeStudyChart"></div>';
    if (state.data.subjects.length) {
      html += '<div class="stack-sm">';
      state.data.subjects.slice(0, 4).forEach(function (sub) {
        var subMins = state.data.studyLogs
          .filter(function (l) { return l.subjectId === sub.id && week.weekDays.indexOf(l.date) !== -1; })
          .reduce(function (s, l) { return s + (Number(l.minutes) || 0); }, 0);
        var goalMins = (Number(sub.weeklyGoalHours) || 1) * 60;
        var pct = Math.min(100, Math.round((subMins / goalMins) * 100));
        html += '<div class="progress-wrap">';
        html += '<div class="progress-meta"><span><strong>' + esc(sub.name) + '</strong></span><span class="text-muted">' + esc(Store.formatDuration(subMins)) + ' / ' + esc(sub.weeklyGoalHours) + 'h (' + pct + '%)</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%; background:' + esc(sub.color) + '"></div></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Cadastre suas matérias na aba Estudos.</div>';
    }
    html += '</article>';

    // Card 4: Finanças — Para onde vai o dinheiro & Metas
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('wallet') + ' Finanças do Mês</h2><p class="card-subtitle">Para onde meu dinheiro está indo e metas</p></div>';
    html += '<div class="card-actions"><button class="btn btn-sm" data-jump="financas">Detalhes</button><button class="btn btn-soft btn-sm" data-open-modal="transaction">+ Lançar</button></div></div>';
    html += '<div class="chart-box" id="homeFinanceChart"></div>';
    if (state.data.financeGoals.length) {
      html += '<div class="stack-sm">';
      state.data.financeGoals.slice(0, 3).forEach(function (fg) {
        var cur = Number(fg.current) || 0;
        var tgt = Math.max(1, Number(fg.target) || 1);
        var missing = Math.max(0, tgt - cur);
        var pct = Math.min(100, Math.round((cur / tgt) * 100));
        html += '<div class="progress-wrap">';
        html += '<div class="progress-meta"><strong>' + esc(fg.name) + '</strong><span class="text-muted">' + (missing > 0 ? 'Faltam ' + esc(Store.formatBRL(missing)) : 'Meta atingida!') + ' (' + pct + '%)</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%; background:var(--success)"></div></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma meta financeira cadastrada.</div>';
    }
    html += '</article>';

    // Card 5: Saúde & Bem-estar (Dia e Semana)
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('heart') + ' Saúde &amp; Bem-estar</h2><p class="card-subtitle">Como foi meu dia e minha semana</p></div>';
    html += '<div class="card-actions"><button class="btn btn-sm" data-jump="saude">Detalhes</button><button class="btn btn-soft btn-sm" data-open-modal="wellness">Registrar dia</button></div></div>';
    html += '<div class="stack-sm">';
    html += '<div class="row-item">';
    html += '<div class="row-item-main"><div class="row-item-title">' + Icons.svg('droplet') + ' Hidratação hoje: ' + (todayWellness.waterMl || 0) + ' ml / ' + waterGoal + ' ml</div><div class="row-item-sub">Média semanal: ' + week.avgWater + ' ml/dia</div></div>';
    html += '<div class="water-controls"><button class="btn btn-soft btn-sm" data-add-water="250">+250ml</button><button class="btn btn-soft btn-sm" data-add-water="500">+500ml</button></div>';
    html += '</div>';
    html += '<div class="grid-2">';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg('bed') + ' Sono</div><div class="row-item-sub">Hoje: ' + (todayWellness.sleepHours ? todayWellness.sleepHours + 'h' : '—') + '<br>Média semana: ' + (week.avgSleep ? week.avgSleep.toFixed(1) + 'h' : '—') + '</div></div></div>';
    html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg(moodObj.icon) + ' Humor &amp; Sintomas</div><div class="row-item-sub">Hoje: ' + esc(moodObj.label) + '<br>Semana: ' + (week.recentSymptoms.length ? esc(week.recentSymptoms.slice(0, 2).join(', ')) : 'Sem sintomas') + '</div></div></div>';
    html += '</div>';
    if (todayWellness.diet) {
      html += '<div class="row-item"><div class="row-item-main"><div class="row-item-title">' + Icons.svg('utensils') + ' Alimentação de hoje</div><div class="row-item-sub">' + esc(todayWellness.diet) + '</div></div></div>';
    }
    html += '</div>';
    html += '</article>';

    // Card 6: Treinos & Evolução Corporal
    html += '<article class="card span-6">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('dumbbell') + ' Treinos &amp; Evolução Corporal</h2><p class="card-subtitle">Sessões da semana, metas e evolução de peso</p></div>';
    html += '<div class="card-actions"><button class="btn btn-sm" data-jump="treinos">Detalhes</button><button class="btn btn-soft btn-sm" data-open-modal="workout">+ Treino</button></div></div>';
    html += '<div class="chart-box" id="homeBodyChart"></div>';
    if (state.data.bodyGoals.length) {
      html += '<div class="stack-sm">';
      state.data.bodyGoals.slice(0, 2).forEach(function (bg) {
        var p = getBodyGoalProgress(bg);
        html += '<div class="progress-wrap">';
        html += '<div class="progress-meta"><strong>' + esc(bg.title) + ': ' + esc(bg.current + ' ' + (bg.unit || '')) + ' → ' + esc(bg.target + ' ' + (bg.unit || '')) + '</strong><span class="text-muted">' + esc(p.remainingText) + '</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + p.pct + '%; background:var(--warning)"></div></div>';
        html += '</div>';
      });
      html += '</div>';
    }
    html += '</article>';

    html += '</div>'; // end grid-home
    root.innerHTML = html;

    // Render Home Charts
    Charts.renderBarChart(document.getElementById('homeStudyChart'), week.studyMinutesByDay.map(function (d) {
      return { label: d.label, value: +(d.value / 60).toFixed(2), color: '#6366f1', tooltip: Store.formatDateBR(d.date) };
    }), {
      height: 155,
      formatValue: function (v) { return v > 0 ? v.toFixed(1) + 'h' : '0'; }
    });

    Charts.renderDonutChart(document.getElementById('homeFinanceChart'), fin.categoryItems, {
      centerTitle: 'Despesas',
      centerValue: Store.formatBRL(fin.expense),
      formatValue: Store.formatBRL,
      emptyText: 'Nenhuma despesa lançada neste mês.'
    });

    var sortedMetrics = state.data.bodyMetrics.slice().sort(function (a, b) { return a.date.localeCompare(b.date); });
    var weightGoal = state.data.bodyGoals.find(function (g) { return g.metric === 'weight'; });
    Charts.renderLineChart(document.getElementById('homeBodyChart'), sortedMetrics.map(function (m) {
      return { label: Store.formatShortDateBR(m.date), value: m.weight };
    }), {
      height: 155,
      color: '#f59e0b',
      targetValue: weightGoal ? weightGoal.target : null,
      formatValue: function (v) { return v.toFixed(1) + 'kg'; },
      formatTick: function (v) { return v.toFixed(0); },
      emptyText: 'Registre seu peso em Treinos & Corpo para ver o gráfico.'
    });
  }

  // ==================== VIEW: VIDA & METAS ====================
  function renderVida() {
    var root = document.getElementById('view-vida');
    var checkin = getOrInitCheckin(state.checkinDate);
    var quarters = [];
    var curQ = Store.getQuarterFromDate(new Date());
    quarters.push(curQ);
    state.data.quarterlyGoals.forEach(function (g) {
      if (quarters.indexOf(g.quarter) === -1) quarters.push(g.quarter);
    });
    quarters.sort().reverse();
    if (quarters.indexOf(state.vidaQuarter) === -1) quarters.unshift(state.vidaQuarter);

    var filteredGoals = state.data.quarterlyGoals.filter(function (g) {
      var qOk = g.quarter === state.vidaQuarter;
      var aOk = state.vidaAreaFilter === 'all' || g.areaId === state.vidaAreaFilter;
      return qOk && aOk;
    });

    var recentCheckins = Object.keys(state.data.checkins)
      .filter(function (d) {
        var c = state.data.checkins[d];
        return c && (c.intention || c.gratitude || (c.priorities && c.priorities.length));
      })
      .sort()
      .reverse()
      .slice(0, 5);

    var html = '';

    // Check-in Diário completo
    html += '<div class="grid-2">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('sunrise') + ' Check-in Diário</h2><p class="card-subtitle">Defina intenção, prioridades e gratidão do dia</p></div>';
    html += '<div class="card-actions"><input type="date" class="input" id="vidaCheckinDate" value="' + esc(state.checkinDate) + '" style="width:auto"></div></div>';

    html += '<form id="vidaCheckinForm" class="stack">';
    html += '<div class="form-field"><label for="vcIntention">Intenção do dia</label><input class="input" id="vcIntention" value="' + esc(checkin.intention || '') + '" placeholder="Ex: Ter foco no essencial e manter a calma"></div>';

    html += '<div class="form-field"><label>Prioridades do dia</label><div class="stack-sm" id="vcPrioritiesList">';
    (checkin.priorities || []).forEach(function (pr) {
      var prInputId = 'vida-pr-' + pr.id;
      html += '<div class="check-row ' + (pr.done ? 'done' : '') + '">';
      html += '<input type="checkbox" id="' + esc(prInputId) + '" data-toggle-priority="' + esc(pr.id) + '" data-date="' + esc(state.checkinDate) + '" ' + (pr.done ? 'checked' : '') + '>';
      html += '<label for="' + esc(prInputId) + '"><span>' + esc(pr.text) + '</span></label>';
      html += '<button type="button" class="icon-btn icon-btn-sm" data-del-priority="' + esc(pr.id) + '" data-date="' + esc(state.checkinDate) + '" title="Remover prioridade" aria-label="Remover prioridade ' + esc(pr.text) + '">' + Icons.svg('x', 'ui-ico-sm') + '</button>';
      html += '</div>';
    });
    html += '</div>';
    html += '<div class="inline-input-row"><input class="input" id="vcNewPriority" aria-label="Nova prioridade do dia" placeholder="Nova prioridade..."><button type="button" class="btn btn-soft" id="vcAddPriorityBtn">Adicionar</button></div>';
    html += '</div>';

    html += '<div class="form-field"><label for="vcGratitude">Gratidão</label><textarea id="vcGratitude" placeholder="Pelo que você é grato(a) hoje?">' + esc(checkin.gratitude || '') + '</textarea></div>';
    html += '<div class="form-field"><label for="vcReflection">Notas / Reflexão</label><input class="input" id="vcReflection" value="' + esc(checkin.reflection || '') + '" placeholder="Como foi o dia ou aprendizado rápido"></div>';
    html += '<div><button type="submit" class="btn btn-primary">Salvar Check-in</button></div>';
    html += '</form>';
    html += '</article>';

    // Histórico de Check-ins + Áreas da Vida
    html += '<div class="stack">';
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('calendar') + ' Check-ins recentes</h2><p class="card-subtitle">Clique para abrir ou revisar</p></div></div>';
    if (recentCheckins.length) {
      html += '<div class="stack-sm">';
      recentCheckins.forEach(function (d) {
        var c = state.data.checkins[d];
        var doneCount = (c.priorities || []).filter(function (p) { return p.done; }).length;
        var totalCount = (c.priorities || []).length;
        html += '<div class="row-item">';
        html += '<div class="row-item-main"><div class="row-item-title">' + esc(Store.formatDateBR(d)) + (d === state.today ? ' (Hoje)' : '') + '</div>';
        html += '<div class="row-item-sub">' + esc(c.intention || c.gratitude || 'Sem intenção registrada') + ' • Prioridades: ' + doneCount + '/' + totalCount + '</div></div>';
        html += '<button class="btn btn-sm" data-select-checkin-date="' + esc(d) + '">Abrir</button>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhum check-in preenchido ainda.</div>';
    }
    html += '</article>';

    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('layers') + ' Áreas da Vida</h2><p class="card-subtitle">Clique para editar ou crie novos pilares</p></div>';
    html += '<button class="btn btn-soft btn-sm" data-open-modal="area">+ Área</button></div>';
    html += '<div class="area-tabs">';
    state.data.areas.forEach(function (a) {
      html += '<span class="pill pill-accent" style="border-color:' + esc(a.color) + '66; padding:3px 6px 3px 10px;">';
      html += '<button type="button" class="pill-inline-btn" data-edit-area="' + esc(a.id) + '" title="Editar área ' + esc(a.name) + '"><span class="pill-dot" style="background:' + esc(a.color) + '"></span>' + Icons.svg(a.icon, 'ui-ico-sm') + ' ' + esc(a.name) + '</button>';
      html += '<button type="button" class="pill-remove-btn" data-del-area="' + esc(a.id) + '" title="Remover área" aria-label="Remover área ' + esc(a.name) + '">' + Icons.svg('x', 'ui-ico-sm') + '</button>';
      html += '</span>';
    });
    html += '</div>';
    html += '</article>';
    html += '</div>';
    html += '</div>';

    // Metas Trimestrais
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('target') + ' Metas por Trimestre</h2><p class="card-subtitle">Acompanhe por passos/marcos ou por números</p></div>';
    html += '<div class="card-actions"><button class="btn btn-primary btn-sm" data-open-modal="quarterlyGoal">+ Nova meta</button></div></div>';

    html += '<div class="toolbar">';
    html += '<div class="area-tabs">';
    html += '<button type="button" class="area-chip ' + (state.vidaAreaFilter === 'all' ? 'active' : '') + '" data-vida-area="all" aria-pressed="' + (state.vidaAreaFilter === 'all' ? 'true' : 'false') + '">Todas</button>';
    state.data.areas.forEach(function (a) {
      var isAct = state.vidaAreaFilter === a.id;
      html += '<button type="button" class="area-chip ' + (isAct ? 'active' : '') + '" data-vida-area="' + esc(a.id) + '" aria-pressed="' + (isAct ? 'true' : 'false') + '">' + Icons.svg(a.icon, 'ui-ico-sm') + ' ' + esc(a.name) + '</button>';
    });
    html += '</div>';
    html += '<div class="filter-group"><label class="text-muted" for="vidaQuarterSel">Trimestre:</label><select id="vidaQuarterSel">';
    quarters.forEach(function (q) {
      html += '<option value="' + esc(q) + '" ' + (q === state.vidaQuarter ? 'selected' : '') + '>' + esc(q.replace('-', ' ')) + '</option>';
    });
    html += '</select></div>';
    html += '</div>';

    if (filteredGoals.length) {
      html += '<div class="grid-2">';
      filteredGoals.forEach(function (g) {
        var area = getAreaById(g.areaId);
        var prog = getGoalProgress(g);
        html += '<div class="card" style="box-shadow:none; background:var(--surface-soft)">';
        html += '<div class="card-header"><div><span class="pill pill-accent" style="border-color:' + esc(area.color) + '66"><span class="pill-dot" style="background:' + esc(area.color) + '"></span>' + Icons.svg(area.icon, 'ui-ico-sm') + ' ' + esc(area.name) + '</span>';
        html += '<h3 style="margin-top:6px; font-size:0.98rem;">' + esc(g.title) + '</h3></div>';
        html += '<div class="card-actions"><button class="btn btn-sm" data-edit-qgoal="' + esc(g.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-qgoal="' + esc(g.id) + '" title="Excluir meta" aria-label="Excluir meta ' + esc(g.title) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div></div>';

        html += '<div class="progress-wrap"><div class="progress-meta"><span>Progresso</span><strong>' + esc(prog.label) + ' (' + prog.pct + '%)</strong></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + prog.pct + '%; background:' + esc(area.color) + '"></div></div></div>';

        if (g.type === 'steps') {
          html += '<div class="stack-sm">';
          (g.steps || []).forEach(function (st) {
            var stId = 'qstep-' + st.id;
            html += '<div class="check-row ' + (st.done ? 'done' : '') + '">';
            html += '<input type="checkbox" id="' + esc(stId) + '" data-toggle-qstep="' + esc(st.id) + '" data-qgoal="' + esc(g.id) + '" ' + (st.done ? 'checked' : '') + '>';
            html += '<label for="' + esc(stId) + '"><span>' + esc(st.text) + '</span></label>';
            html += '</div>';
          });
          html += '</div>';
        } else {
          html += '<div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">';
          html += '<button class="btn btn-soft btn-sm" data-inc-qgoal="' + esc(g.id) + '" data-delta="1">+1</button>';
          html += '<button class="btn btn-soft btn-sm" data-inc-qgoal="' + esc(g.id) + '" data-delta="10">+10</button>';
          html += '<button class="btn btn-sm" data-set-qgoal-val="' + esc(g.id) + '">Atualizar valor</button>';
          html += '</div>';
        }
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma meta encontrada para este filtro/trimestre.</div>';
    }
    html += '</article>';

    root.innerHTML = html;

    // Bindings for Vida
    document.getElementById('vidaCheckinDate').addEventListener('change', function (e) {
      state.checkinDate = e.target.value || state.today;
      renderVida();
    });

    document.getElementById('vidaCheckinForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var ck = getOrInitCheckin(state.checkinDate);
      ck.intention = document.getElementById('vcIntention').value.trim();
      ck.gratitude = document.getElementById('vcGratitude').value.trim();
      ck.reflection = document.getElementById('vcReflection').value.trim();
      saveAndRender();
      showToast('Check-in salvo!');
    });

    document.getElementById('vcAddPriorityBtn').addEventListener('click', function () {
      var inp = document.getElementById('vcNewPriority');
      var txt = inp.value.trim();
      if (!txt) return;
      var ck = getOrInitCheckin(state.checkinDate);
      ck.intention = document.getElementById('vcIntention').value.trim();
      ck.gratitude = document.getElementById('vcGratitude').value.trim();
      ck.reflection = document.getElementById('vcReflection').value.trim();
      ck.priorities.push({ id: Store.uid('pr'), text: txt, done: false });
      saveAndRender();
    });

    document.getElementById('vcNewPriority').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('vcAddPriorityBtn').click();
      }
    });

    document.getElementById('vidaQuarterSel').addEventListener('change', function (e) {
      state.vidaQuarter = e.target.value;
      renderVida();
    });
  }

  // ==================== VIEW: ESTUDOS ====================
  function renderEstudos() {
    var root = document.getElementById('view-estudos');
    var week = getWeekStats();
    var monthPrefix = state.today.slice(0, 7);

    var weekTotalMins = week.totalStudyMinutes;
    var studyCats = getStudyCategories();
    var allLogs = state.data.studyLogs.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var filteredLogs = allLogs.filter(function (l) {
      var sub = getSubjectById(l.subjectId);
      var logCat = l.category || sub.category || 'Geral';
      var subOk = state.studyFilterSubject === 'all' || l.subjectId === state.studyFilterSubject;
      var catOk = state.studyFilterCategory === 'all' || logCat === state.studyFilterCategory;
      var perOk = true;
      if (state.studyFilterPeriod === 'week') perOk = week.weekDays.indexOf(l.date) !== -1;
      else if (state.studyFilterPeriod === 'month') perOk = l.date.slice(0, 7) === monthPrefix;
      return subOk && catOk && perOk;
    });

    var filteredMins = filteredLogs.reduce(function (s, l) { return s + (Number(l.minutes) || 0); }, 0);
    var weeklyGoalMins = (Number(state.data.profile.weeklyStudyGoalHours) || 14) * 60;

    var html = '';

    // Toolbar
    html += '<div class="toolbar">';
    html += '<div class="filter-group">';
    html += '<span class="pill pill-primary">Semana: ' + esc(Store.formatDuration(weekTotalMins)) + ' / ' + esc(state.data.profile.weeklyStudyGoalHours) + 'h</span>';
    html += '<span class="pill">Sessões filtradas: ' + filteredLogs.length + ' (' + esc(Store.formatDuration(filteredMins)) + ')</span>';
    html += '</div>';
    html += '<div class="card-actions">';
    html += '<button class="btn btn-soft" data-open-modal="studyCategories">Categorias</button>';
    html += '<button class="btn btn-soft" data-open-modal="subject">+ Matéria</button>';
    html += '<button class="btn btn-primary" data-open-modal="study">+ Registrar estudo</button>';
    html += '</div>';
    html += '</div>';

    // Charts
    html += '<div class="grid-2">';
    html += '<article class="card"><div class="card-header"><div><h2 class="card-title">' + Icons.svg('bar-chart') + ' Horas na Semana</h2><p class="card-subtitle">Distribuição diária (Seg a Dom)</p></div></div><div class="chart-box" id="studyWeekChart"></div></article>';
    html += '<article class="card"><div class="card-header"><div><h2 class="card-title">' + Icons.svg('pie-chart') + ' Distribuição dos Estudos</h2><p class="card-subtitle">Baseado no período filtrado</p></div>';
    html += '<select id="studyChartGroupBy" aria-label="Agrupar gráfico de estudos" style="width:auto"><option value="subject" ' + (state.studyChartGroupBy !== 'category' ? 'selected' : '') + '>Por matéria</option><option value="category" ' + (state.studyChartGroupBy === 'category' ? 'selected' : '') + '>Por categoria</option></select>';
    html += '</div><div class="chart-box" id="studySubjectChart"></div></article>';
    html += '</div>';

    // Minhas Matérias e Metas
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('book-open') + ' Minhas Matérias e Metas Semanais</h2><p class="card-subtitle">Acompanhe quanto falta para bater a meta de cada matéria</p></div></div>';
    if (state.data.subjects.length) {
      html += '<div class="grid-2">';
      state.data.subjects.forEach(function (sub) {
        var subWeekMins = state.data.studyLogs
          .filter(function (l) { return l.subjectId === sub.id && week.weekDays.indexOf(l.date) !== -1; })
          .reduce(function (s, l) { return s + (Number(l.minutes) || 0); }, 0);
        var subTotalMins = state.data.studyLogs
          .filter(function (l) { return l.subjectId === sub.id; })
          .reduce(function (s, l) { return s + (Number(l.minutes) || 0); }, 0);
        var goalMins = Math.max(1, (Number(sub.weeklyGoalHours) || 1) * 60);
        var pct = Math.min(100, Math.round((subWeekMins / goalMins) * 100));
        html += '<div class="row-item" style="flex-direction:column; align-items:stretch;">';
        html += '<div class="row-item-head">';
        html += '<div><span class="pill-dot" style="display:inline-block; background:' + esc(sub.color) + '; margin-right:6px;" aria-hidden="true"></span><strong>' + esc(sub.name) + '</strong>' + (sub.category ? ' <span class="pill">' + esc(sub.category) + '</span>' : '') + ' <small class="text-muted">(Total: ' + esc(Store.formatDuration(subTotalMins)) + ')</small></div>';
        html += '<div class="card-actions"><button class="btn btn-sm" data-edit-subject="' + esc(sub.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-subject="' + esc(sub.id) + '" title="Excluir matéria" aria-label="Excluir matéria ' + esc(sub.name) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
        html += '<div class="progress-wrap"><div class="progress-meta"><span>Semana: ' + esc(Store.formatDuration(subWeekMins)) + '</span><span>Meta: ' + esc(sub.weeklyGoalHours) + 'h (' + pct + '%)</span></div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%; background:' + esc(sub.color) + '"></div></div></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma matéria cadastrada ainda.</div>';
    }
    html += '</article>';

    // Histórico de Estudos
    html += '<article class="card">';
    html += '<div class="card-header"><div><h2 class="card-title">' + Icons.svg('file-text') + ' Registro de Sessões</h2><p class="card-subtitle">O que estudei, quanto tempo e que dia</p></div>';
    html += '<div class="filter-group">';
    html += '<select id="studyFilterPeriod" aria-label="Filtrar período de estudos"><option value="week" ' + (state.studyFilterPeriod === 'week' ? 'selected' : '') + '>Esta semana</option><option value="month" ' + (state.studyFilterPeriod === 'month' ? 'selected' : '') + '>Este mês</option><option value="all" ' + (state.studyFilterPeriod === 'all' ? 'selected' : '') + '>Todo período</option></select>';
    html += '<select id="studyFilterSubject" aria-label="Filtrar por matéria"><option value="all">Todas as matérias</option>';
    state.data.subjects.forEach(function (s) {
      html += '<option value="' + esc(s.id) + '" ' + (state.studyFilterSubject === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
    });
    html += '</select>';
    html += '<select id="studyFilterCategory" aria-label="Filtrar por categoria"><option value="all">Todas categorias</option>';
    studyCats.forEach(function (c) {
      html += '<option value="' + esc(c.name) + '" ' + (state.studyFilterCategory === c.name ? 'selected' : '') + '>' + esc(c.name) + '</option>';
    });
    html += '</select></div></div>';

    if (filteredLogs.length) {
      html += '<div class="stack-sm">';
      filteredLogs.forEach(function (log) {
        var sub = getSubjectById(log.subjectId);
        var logCat = log.category || sub.category || '';
        html += '<div class="row-item">';
        html += '<div class="row-item-main">';
        html += '<div class="row-item-title"><span class="pill pill-accent" style="border-color:' + esc(sub.color) + '66"><span class="pill-dot" style="background:' + esc(sub.color) + '"></span>' + esc(sub.name) + '</span>' + (logCat ? ' <span class="pill"><span class="pill-dot" style="background:' + esc(getStudyCategoryColor(logCat)) + '"></span>' + esc(logCat) + '</span>' : '') + ' ' + esc(log.topic) + '</div>';
        html += '<div class="row-item-sub">' + Icons.svg('calendar', 'ui-ico-sm') + ' ' + esc(Store.formatDateBR(log.date)) + ' • ' + Icons.svg('clock', 'ui-ico-sm') + ' ' + esc(Store.formatDuration(log.minutes)) + (log.notes ? ' • ' + esc(log.notes) : '') + '</div>';
        html += '</div>';
        html += '<div class="row-item-right"><button class="btn btn-sm" data-edit-study="' + esc(log.id) + '">Editar</button><button class="icon-btn icon-btn-sm" data-del-study="' + esc(log.id) + '" title="Excluir sessão" aria-label="Excluir sessão ' + esc(log.topic) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button></div>';
        html += '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="empty-state">Nenhuma sessão de estudo encontrada para este filtro.</div>';
    }
    html += '</article>';

    root.innerHTML = html;

    // Charts
    Charts.renderBarChart(document.getElementById('studyWeekChart'), week.studyMinutesByDay.map(function (d) {
      return { label: d.label, value: +(d.value / 60).toFixed(2), color: '#6366f1', tooltip: Store.formatDateBR(d.date) };
    }), {
      goalValue: +((weeklyGoalMins / 7) / 60).toFixed(2),
      formatValue: function (v) { return v > 0 ? v.toFixed(1) + 'h' : '0'; }
    });

    var donutItems;
    if (state.studyChartGroupBy === 'category') {
      var byCat = {};
      filteredLogs.forEach(function (l) {
        var sub = getSubjectById(l.subjectId);
        var cat = l.category || sub.category || 'Geral';
        byCat[cat] = (byCat[cat] || 0) + (Number(l.minutes) || 0);
      });
      donutItems = Object.keys(byCat).map(function (cname) {
        return { label: cname, value: byCat[cname], color: getStudyCategoryColor(cname) };
      }).sort(function (a, b) { return b.value - a.value; });
    } else {
      var bySub = {};
      filteredLogs.forEach(function (l) {
        bySub[l.subjectId] = (bySub[l.subjectId] || 0) + (Number(l.minutes) || 0);
      });
      donutItems = Object.keys(bySub).map(function (sid) {
        var s = getSubjectById(sid);
        return { label: s.name, value: bySub[sid], color: s.color };
      }).sort(function (a, b) { return b.value - a.value; });
    }

    Charts.renderDonutChart(document.getElementById('studySubjectChart'), donutItems, {
      centerTitle: 'Total',
      centerValue: Store.formatDuration(filteredMins),
      formatValue: Store.formatDuration,
      emptyText: 'Sem sessões no filtro atual.'
    });

    document.getElementById('studyChartGroupBy').addEventListener('change', function (e) {
      state.studyChartGroupBy = e.target.value;
      renderEstudos();
    });
    document.getElementById('studyFilterPeriod').addEventListener('change', function (e) {
      state.studyFilterPeriod = e.target.value;
      renderEstudos();
    });
    document.getElementById('studyFilterSubject').addEventListener('change', function (e) {
      state.studyFilterSubject = e.target.value;
      renderEstudos();
    });
    document.getElementById('studyFilterCategory').addEventListener('change', function (e) {
      state.studyFilterCategory = e.target.value;
      renderEstudos();
    });
  }

    return {
      renderHome: renderHome,
      renderVida: renderVida,
      renderEstudos: renderEstudos
    };
  };
})(window);