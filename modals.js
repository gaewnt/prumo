(function (global) {
  'use strict';
  global.PrumoModules = global.PrumoModules || {};  global.PrumoModules.modals = function (ctx) {
    var state = ctx.state;
    var Store = ctx.Store;
    var Icons = ctx.Icons;
    var esc = ctx.esc;
    var MOODS = ctx.MOODS;
    var getExpenseCategories = ctx.getExpenseCategories;
    var getIncomeCategories = ctx.getIncomeCategories;
    var getStudyCategories = ctx.getStudyCategories;
    var getHealthDocCategories = ctx.getHealthDocCategories;
    var getSymptomCategories = ctx.getSymptomCategories;
    var saveAndRender = ctx.saveAndRender;
    var persistData = ctx.persistData;
    var showToast = ctx.showToast;
    var getOrInitWellness = ctx.getOrInitWellness;
    var getOrInitCheckin = ctx.getOrInitCheckin;

  function addCategoryItem(arrKey, name, color, withColor) {
    var clean = String(name || '').trim();
    if (!clean) return '';
    if (!Array.isArray(state.data[arrKey])) state.data[arrKey] = [];
    var list = state.data[arrKey];
    var lower = clean.toLowerCase();
    var existing = list.find(function (item) {
      var n = typeof item === 'string' ? item : item.name;
      return String(n || '').toLowerCase() === lower;
    });
    if (existing) {
      return typeof existing === 'string' ? existing : existing.name;
    }
    if (withColor) {
      list.push({ name: clean, color: color || '#0f766e' });
    } else {
      list.push(clean);
    }
    persistData(false);
    return clean;
  }

  function renderInlineCatAdder(prefix, withColor, placeholder) {
    var html = '<div class="inline-cat-adder" id="' + prefix + 'NewCatBox" hidden>';
    html += '<input class="input" id="' + prefix + 'NewCatName" placeholder="' + esc(placeholder || 'Nome da nova categoria') + '">';
    if (withColor) {
      html += '<input type="color" class="input inline-color-input" id="' + prefix + 'NewCatColor" value="#0f766e" aria-label="Cor da categoria" title="Cor da categoria">';
    }
    html += '<button type="button" class="btn btn-soft btn-sm" id="' + prefix + 'NewCatSave">Criar</button>';
    html += '</div>';
    return html;
  }

  function bindInlineCatAdder(opts) {
    var prefix = opts.prefix;
    var toggleBtn = document.getElementById(prefix + 'NewCatToggle');
    var box = document.getElementById(prefix + 'NewCatBox');
    var nameInp = document.getElementById(prefix + 'NewCatName');
    var colorInp = opts.withColor ? document.getElementById(prefix + 'NewCatColor') : null;
    var saveBtn = document.getElementById(prefix + 'NewCatSave');
    if (!toggleBtn || !box || !nameInp || !saveBtn) return;

    toggleBtn.addEventListener('click', function () {
      box.hidden = !box.hidden;
      if (!box.hidden) nameInp.focus();
    });

    function commitNew() {
      var rawName = nameInp.value.trim();
      if (!rawName) {
        showToast('Digite um nome para a categoria.');
        nameInp.focus();
        return;
      }
      var targetArr = typeof opts.getArrayKey === 'function' ? opts.getArrayKey() : opts.arrayKey;
      var color = colorInp ? colorInp.value : '#0f766e';
      var savedName = addCategoryItem(targetArr, rawName, color, opts.withColor);
      nameInp.value = '';
      box.hidden = true;
      if (typeof opts.onCreated === 'function') opts.onCreated(savedName);
      showToast('Categoria "' + savedName + '" adicionada!');
    }

    saveBtn.addEventListener('click', commitNew);
    nameInp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitNew();
      }
    });
  }
  // ==================== MODALS ====================
  var lastFocusedElement = null;

  function getModalFocusableElements(modalEl) {
    if (!modalEl) return [];
    return Array.prototype.slice.call(
      modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.hidden && el.offsetParent !== null;
    });
  }

  function setBackgroundInert(isInert) {
    ['appShell', 'authScreen'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (isInert) {
        el.setAttribute('aria-hidden', 'true');
        if ('inert' in el) el.inert = true;
      } else {
        el.removeAttribute('aria-hidden');
        if ('inert' in el) el.inert = false;
      }
    });
  }

  function trapModalFocus(e) {
    var backdrop = document.getElementById('modalBackdrop');
    if (!backdrop || backdrop.hidden || e.key !== 'Tab') return;
    var modalEl = backdrop.querySelector('.modal');
    var focusables = getModalFocusableElements(modalEl);
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('keydown', trapModalFocus);

  function openModal(title, bodyHtml, isWide) {
    var backdrop = document.getElementById('modalBackdrop');
    if (backdrop.hidden) {
      lastFocusedElement = document.activeElement;
    }
    var modalEl = backdrop.querySelector('.modal');
    if (modalEl) modalEl.classList.toggle('modal-wide', !!isWide);
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHtml;
    backdrop.hidden = false;
    setBackgroundInert(true);

    requestAnimationFrame(function () {
      var focusables = getModalFocusableElements(modalEl);
      var target = focusables.find(function (el) { return el.id !== 'modalCloseBtn'; }) || document.getElementById('modalCloseBtn');
      if (target && typeof target.focus === 'function') target.focus();
    });
  }

  function closeModal() {
    var backdrop = document.getElementById('modalBackdrop');
    var modalEl = backdrop.querySelector('.modal');
    if (modalEl) modalEl.classList.remove('modal-wide');
    backdrop.hidden = true;
    document.getElementById('modalBody').innerHTML = '';
    setBackgroundInert(false);
    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function' && document.contains(lastFocusedElement)) {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  function openConfirmModal(opts) {
    opts = opts || {};
    var html = '<div class="stack">';
    html += '<p>' + esc(opts.message || 'Confirmar esta ação?') + '</p>';
    html += '<div class="modal-actions">';
    html += '<button type="button" class="btn" data-close-modal>' + esc(opts.cancelLabel || 'Cancelar') + '</button>';
    html += '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" id="mcConfirmBtn">' + esc(opts.confirmLabel || 'Confirmar') + '</button>';
    html += '</div></div>';
    openModal(opts.title || 'Confirmar', html);
    document.getElementById('mcConfirmBtn').addEventListener('click', function () {
      closeModal();
      if (typeof opts.onConfirm === 'function') opts.onConfirm();
    });
  }

  function openPromptModal(opts) {
    opts = opts || {};
    var inputType = opts.type || 'text';
    var attrs = '';
    if (opts.step) attrs += ' step="' + esc(opts.step) + '"';
    if (opts.min !== undefined) attrs += ' min="' + esc(opts.min) + '"';
    if (opts.placeholder) attrs += ' placeholder="' + esc(opts.placeholder) + '"';

    var html = '<form id="mpPromptForm" class="stack">';
    html += '<div class="form-field"><label for="mpPromptInput">' + esc(opts.label || 'Valor') + '</label>';
    html += '<input type="' + esc(inputType) + '" class="input" id="mpPromptInput" value="' + esc(opts.value !== undefined ? opts.value : '') + '"' + attrs + ' required></div>';
    html += '<div class="modal-actions">';
    html += '<button type="button" class="btn" data-close-modal>Cancelar</button>';
    html += '<button type="submit" class="btn btn-primary">' + esc(opts.confirmLabel || 'Confirmar') + '</button>';
    html += '</div></form>';
    openModal(opts.title || 'Informar valor', html);

    var inp = document.getElementById('mpPromptInput');
    if (inp && typeof inp.select === 'function') inp.select();
    document.getElementById('mpPromptForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var val = inp.value;
      closeModal();
      if (typeof opts.onConfirm === 'function') opts.onConfirm(val);
    });
  }

  function openQuickMenu() {
    var html = '<div class="quick-menu-grid">';
    html += '<button class="quick-menu-btn" data-open-modal="study"><span class="q-ico">' + Icons.svg('book-open') + '</span><span>Registrar estudo</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="transaction"><span class="q-ico">' + Icons.svg('wallet') + '</span><span>Receita / Despesa</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="bankImport"><span class="q-ico">' + Icons.svg('inbox') + '</span><span>Importar extrato</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="wellness"><span class="q-ico">' + Icons.svg('heart') + '</span><span>Saúde de hoje</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="workout"><span class="q-ico">' + Icons.svg('dumbbell') + '</span><span>Registrar treino</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="bodyMetric"><span class="q-ico">' + Icons.svg('ruler') + '</span><span>Medida corporal</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="checkin"><span class="q-ico">' + Icons.svg('sunrise') + '</span><span>Check-in de hoje</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="quarterlyGoal"><span class="q-ico">' + Icons.svg('target') + '</span><span>Meta trimestral</span></button>';
    html += '<button class="quick-menu-btn" data-open-modal="healthDoc"><span class="q-ico">' + Icons.svg('folder') + '</span><span>Exame / Consulta</span></button>';
    html += '</div>';
    openModal('O que deseja registrar?', html);
  }

  function openStudyModal(editId) {
    var item = editId ? state.data.studyLogs.find(function (l) { return l.id === editId; }) : null;
    if (!state.data.subjects.length) {
      openSubjectModal();
      showToast('Cadastre uma matéria primeiro.');
      return;
    }
    var html = '<form id="modalStudyForm" class="form-grid">';
    html += '<div class="form-field"><label for="msSubject">Matéria</label><select id="msSubject">';
    state.data.subjects.forEach(function (s) {
      html += '<option value="' + esc(s.id) + '" ' + (item && item.subjectId === s.id ? 'selected' : '') + '>' + esc(s.name) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-field"><label for="msDate">Data</label><input type="date" class="input" id="msDate" value="' + esc(item ? item.date : state.today) + '" required></div>';
    html += '<div class="form-field full"><div class="field-label-row"><label for="msCategory">Categoria</label><button type="button" class="inline-link-btn" id="msNewCatToggle">+ Nova categoria</button></div><select id="msCategory"></select>' + renderInlineCatAdder('ms', true, 'Ex: Simulado, Faculdade, Concurso...') + '</div>';
    html += '<div class="form-field full"><label for="msTopic">O que você estudou?</label><input class="input" id="msTopic" value="' + esc(item ? item.topic : '') + '" placeholder="Ex: Funções assíncronas e Promises" required></div>';
    html += '<div class="form-field"><label for="msMinutes">Duração (minutos)</label><input type="number" min="1" class="input" id="msMinutes" value="' + esc(item ? item.minutes : 60) + '" required></div>';
    html += '<div class="form-field"><label for="msNotes">Anotações (opcional)</label><input class="input" id="msNotes" value="' + esc(item ? item.notes || '' : '') + '" placeholder="Resumo ou pendências"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">' + (item ? 'Salvar' : 'Registrar') + '</button></div>';
    html += '</form>';
    openModal(item ? 'Editar sessão de estudo' : 'Registrar estudo', html);

    function syncStudyCatOptions(selectedCat) {
      var sel = document.getElementById('msCategory');
      var cats = getStudyCategories();
      var chosenSub = state.data.subjects.find(function (s) { return s.id === document.getElementById('msSubject').value; });
      var target = selectedCat || (item && item.category) || (chosenSub && chosenSub.category) || (cats[0] && cats[0].name) || 'Geral';
      var names = cats.map(function (c) { return c.name; });
      if (target && names.indexOf(target) === -1) names.unshift(target);
      sel.innerHTML = names.map(function (name) {
        return '<option value="' + esc(name) + '" ' + (name === target ? 'selected' : '') + '>' + esc(name) + '</option>';
      }).join('');
    }
    syncStudyCatOptions();

    if (!item) {
      document.getElementById('msSubject').addEventListener('change', function () {
        var sub = state.data.subjects.find(function (s) { return s.id === this.value; }.bind(this));
        if (sub && sub.category) syncStudyCatOptions(sub.category);
      });
    }

    bindInlineCatAdder({
      prefix: 'ms',
      withColor: true,
      arrayKey: 'studyCategories',
      onCreated: function (savedName) {
        syncStudyCatOptions(savedName);
      }
    });

    document.getElementById('modalStudyForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('sl'),
        subjectId: document.getElementById('msSubject').value,
        category: document.getElementById('msCategory').value || 'Geral',
        date: document.getElementById('msDate').value,
        topic: document.getElementById('msTopic').value.trim(),
        minutes: Math.max(1, Number(document.getElementById('msMinutes').value) || 30),
        notes: document.getElementById('msNotes').value.trim()
      };
      if (item) {
        Object.assign(item, payload);
      } else {
        state.data.studyLogs.push(payload);
      }
      closeModal();
      saveAndRender();
      showToast('Sessão de estudo salva!');
    });
  }

  function openSubjectModal(editId) {
    var item = editId ? state.data.subjects.find(function (s) { return s.id === editId; }) : null;
    var html = '<form id="modalSubjectForm" class="form-grid">';
    html += '<div class="form-field full"><label for="msubName">Nome da matéria</label><input class="input" id="msubName" value="' + esc(item ? item.name : '') + '" placeholder="Ex: Física, Espanhol, React..." required></div>';
    html += '<div class="form-field"><label for="msubGoal">Meta semanal (horas)</label><input type="number" min="0.5" step="0.5" class="input" id="msubGoal" value="' + esc(item ? item.weeklyGoalHours : 4) + '" required></div>';
    html += '<div class="form-field"><label for="msubColor">Cor</label><input type="color" class="input" id="msubColor" value="' + esc(item ? item.color : '#3b82f6') + '" style="padding:4px;"></div>';
    html += '<div class="form-field full"><div class="field-label-row"><label for="msubCategory">Categoria padrão</label><button type="button" class="inline-link-btn" id="msubNewCatToggle">+ Nova categoria</button></div><select id="msubCategory"></select>' + renderInlineCatAdder('msub', true, 'Ex: Faculdade, Concurso, Idiomas...') + '</div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar matéria</button></div>';
    html += '</form>';
    openModal(item ? 'Editar matéria' : 'Nova matéria', html);

    function syncSubCatOptions(selectedCat) {
      var sel = document.getElementById('msubCategory');
      var cats = getStudyCategories();
      var target = selectedCat || (item && item.category) || (cats[0] && cats[0].name) || 'Geral';
      var names = cats.map(function (c) { return c.name; });
      if (target && names.indexOf(target) === -1) names.unshift(target);
      sel.innerHTML = names.map(function (name) {
        return '<option value="' + esc(name) + '" ' + (name === target ? 'selected' : '') + '>' + esc(name) + '</option>';
      }).join('');
    }
    syncSubCatOptions();

    bindInlineCatAdder({
      prefix: 'msub',
      withColor: true,
      arrayKey: 'studyCategories',
      onCreated: function (savedName) {
        syncSubCatOptions(savedName);
      }
    });

    document.getElementById('modalSubjectForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('sub'),
        name: document.getElementById('msubName').value.trim(),
        weeklyGoalHours: Math.max(0.5, Number(document.getElementById('msubGoal').value) || 2),
        color: document.getElementById('msubColor').value,
        category: document.getElementById('msubCategory').value || 'Geral'
      };
      if (item) Object.assign(item, payload);
      else state.data.subjects.push(payload);
      closeModal();
      saveAndRender();
      showToast('Matéria salva!');
    });
  }

  function openTransactionModal(editId) {
    var item = editId ? state.data.transactions.find(function (t) { return t.id === editId; }) : null;
    var html = '<form id="modalTxForm" class="form-grid">';
    html += '<div class="form-field"><label for="mtxType">Tipo</label><select id="mtxType"><option value="expense" ' + (!item || item.type === 'expense' ? 'selected' : '') + '>Despesa</option><option value="income" ' + (item && item.type === 'income' ? 'selected' : '') + '>Receita</option></select></div>';
    html += '<div class="form-field"><label for="mtxDate">Data</label><input type="date" class="input" id="mtxDate" value="' + esc(item ? item.date : state.today) + '" required></div>';
    html += '<div class="form-field full"><label for="mtxDesc">Descrição</label><input class="input" id="mtxDesc" value="' + esc(item ? item.description : '') + '" placeholder="Ex: Supermercado, Combustível, Reserva..." required></div>';
    html += '<div class="form-field"><label for="mtxAmount">Valor (R$)</label><input type="number" step="0.01" min="0.01" class="input" id="mtxAmount" value="' + esc(item ? item.amount : '') + '" required></div>';
    html += '<div class="form-field"><div class="field-label-row"><label for="mtxCategory">Categoria</label><button type="button" class="inline-link-btn" id="mtxNewCatToggle">+ Nova categoria</button></div><select id="mtxCategory"></select></div>';
    html += '<div class="form-field full">' + renderInlineCatAdder('mtx', true, 'Ex: Reserva de emergência, Combustível, Seguro...') + '</div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar lançamento</button></div>';
    html += '</form>';
    openModal(item ? 'Editar lançamento' : 'Nova receita ou despesa', html);

    function syncCatOptions(forcedSelected) {
      var tp = document.getElementById('mtxType').value;
      var sel = document.getElementById('mtxCategory');
      var list = (tp === 'income' ? getIncomeCategories() : getExpenseCategories()).map(function (c) { return c.name; });
      var currentVal = forcedSelected || (item && item.category) || sel.value;
      if (item && item.category && list.indexOf(item.category) === -1 && tp === item.type) {
        list = [item.category].concat(list);
      }
      sel.innerHTML = list.map(function (c) {
        return '<option value="' + esc(c) + '" ' + (currentVal === c ? 'selected' : '') + '>' + esc(c) + '</option>';
      }).join('');
    }
    syncCatOptions();
    document.getElementById('mtxType').addEventListener('change', function () {
      syncCatOptions();
    });

    bindInlineCatAdder({
      prefix: 'mtx',
      withColor: true,
      getArrayKey: function () {
        return document.getElementById('mtxType').value === 'income' ? 'incomeCategories' : 'expenseCategories';
      },
      onCreated: function (savedName) {
        syncCatOptions(savedName);
      }
    });

    document.getElementById('modalTxForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('tx'),
        type: document.getElementById('mtxType').value,
        date: document.getElementById('mtxDate').value,
        description: document.getElementById('mtxDesc').value.trim(),
        amount: Math.max(0.01, Number(document.getElementById('mtxAmount').value) || 0),
        category: document.getElementById('mtxCategory').value
      };
      if (item) Object.assign(item, payload);
      else state.data.transactions.push(payload);
      closeModal();
      saveAndRender();
      showToast('Lançamento salvo!');
    });
  }

  function openFinanceGoalModal(editId) {
    var item = editId ? state.data.financeGoals.find(function (f) { return f.id === editId; }) : null;
    var html = '<form id="modalFgForm" class="form-grid">';
    html += '<div class="form-field full"><label>Nome da meta</label><input class="input" id="mfgName" value="' + esc(item ? item.name : '') + '" placeholder="Ex: Reserva de emergência" required></div>';
    html += '<div class="form-field"><label>Valor atual (R$)</label><input type="number" step="0.01" min="0" class="input" id="mfgCurrent" value="' + esc(item ? item.current : 0) + '" required></div>';
    html += '<div class="form-field"><label>Valor alvo (R$)</label><input type="number" step="0.01" min="1" class="input" id="mfgTarget" value="' + esc(item ? item.target : 5000) + '" required></div>';
    html += '<div class="form-field full"><label>Prazo (opcional)</label><input type="date" class="input" id="mfgDeadline" value="' + esc(item ? item.deadline || '' : '') + '"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar meta</button></div>';
    html += '</form>';
    openModal(item ? 'Editar meta financeira' : 'Nova meta financeira', html);

    document.getElementById('modalFgForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('fg'),
        name: document.getElementById('mfgName').value.trim(),
        current: Math.max(0, Number(document.getElementById('mfgCurrent').value) || 0),
        target: Math.max(1, Number(document.getElementById('mfgTarget').value) || 1),
        deadline: document.getElementById('mfgDeadline').value
      };
      if (item) Object.assign(item, payload);
      else state.data.financeGoals.push(payload);
      closeModal();
      saveAndRender();
      showToast('Meta financeira salva!');
    });
  }

  function openHealthDocModal(editId) {
    var item = editId ? state.data.healthDocs.find(function (d) { return d.id === editId; }) : null;
    var html = '<form id="modalHdForm" class="form-grid">';
    html += '<div class="form-field full"><label for="mhdTitle">Título do exame ou consulta</label><input class="input" id="mhdTitle" value="' + esc(item ? item.title : '') + '" placeholder="Ex: Hemograma, Consulta Oftalmo" required></div>';
    html += '<div class="form-field"><div class="field-label-row"><label for="mhdType">Categoria</label><button type="button" class="inline-link-btn" id="mhdNewCatToggle">+ Nova categoria</button></div><select id="mhdType"></select>' + renderInlineCatAdder('mhd', false, 'Ex: Terapia, Laudo, Odonto...') + '</div>';
    html += '<div class="form-field"><label for="mhdDate">Data</label><input type="date" class="input" id="mhdDate" value="' + esc(item ? item.date : state.today) + '" required></div>';
    html += '<div class="form-field full"><label for="mhdProvider">Médico / Clínica / Laboratório</label><input class="input" id="mhdProvider" value="' + esc(item ? item.provider || '' : '') + '" placeholder="Ex: Lab Fleury / Dra. Ana"></div>';
    html += '<div class="form-field full"><label for="mhdLink">Link para Pasta ou Google Drive</label><input class="input" id="mhdLink" value="' + esc(item ? item.link || '' : '') + '" placeholder="https://drive.google.com/... ou caminho da pasta"></div>';
    html += '<div class="form-field full"><label for="mhdNotes">Observações</label><textarea id="mhdNotes" placeholder="Resultados ou próximos passos...">' + esc(item ? item.notes || '' : '') + '</textarea></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar documento</button></div>';
    html += '</form>';
    openModal(item ? 'Editar exame / consulta' : 'Adicionar exame ou consulta', html);

    function syncDocCats(forcedSelected) {
      var sel = document.getElementById('mhdType');
      var list = getHealthDocCategories().slice();
      var target = forcedSelected || (item && item.type) || list[0] || 'Exame';
      if (target && list.indexOf(target) === -1) list.unshift(target);
      sel.innerHTML = list.map(function (t) {
        return '<option value="' + esc(t) + '" ' + (target === t ? 'selected' : '') + '>' + esc(t) + '</option>';
      }).join('');
    }
    syncDocCats();

    bindInlineCatAdder({
      prefix: 'mhd',
      withColor: false,
      arrayKey: 'healthDocCategories',
      onCreated: function (savedName) {
        syncDocCats(savedName);
      }
    });

    document.getElementById('modalHdForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('hd'),
        title: document.getElementById('mhdTitle').value.trim(),
        type: document.getElementById('mhdType').value,
        date: document.getElementById('mhdDate').value,
        provider: document.getElementById('mhdProvider').value.trim(),
        link: document.getElementById('mhdLink').value.trim(),
        notes: document.getElementById('mhdNotes').value.trim()
      };
      if (item) Object.assign(item, payload);
      else state.data.healthDocs.push(payload);
      closeModal();
      saveAndRender();
      showToast('Documento salvo!');
    });
  }

  function openWorkoutModal(editId) {
    var item = editId ? state.data.workoutLogs.find(function (w) { return w.id === editId; }) : null;
    if (!state.data.workoutModalities.length) {
      openModalityModal();
      return;
    }
    var html = '<form id="modalWkForm" class="form-grid">';
    html += '<div class="form-field"><label>Modalidade</label><select id="mwModality">';
    state.data.workoutModalities.forEach(function (m) {
      html += '<option value="' + esc(m.id) + '" ' + (item && item.modalityId === m.id ? 'selected' : '') + '>' + esc(m.name) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-field"><label>Data</label><input type="date" class="input" id="mwDate" value="' + esc(item ? item.date : state.today) + '" required></div>';
    html += '<div class="form-field"><label>Duração (minutos)</label><input type="number" min="5" class="input" id="mwDuration" value="' + esc(item ? item.duration : 45) + '" required></div>';
    html += '<div class="form-field"><label>Observações (opcional)</label><input class="input" id="mwNotes" value="' + esc(item ? item.notes || '' : '') + '" placeholder="Ex: Boa energia, aumentei carga"></div>';
    html += '<div class="form-field full"><label>Atividades / Exercícios realizados</label><textarea id="mwActivities" placeholder="Ex: Supino 4x10, Agachamento 4x8, ou 5 km ritmo leve" required>' + esc(item ? item.activities : '') + '</textarea></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar treino</button></div>';
    html += '</form>';
    openModal(item ? 'Editar sessão de treino' : 'Registrar treino', html);

    document.getElementById('modalWkForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('wl'),
        modalityId: document.getElementById('mwModality').value,
        date: document.getElementById('mwDate').value,
        duration: Math.max(1, Number(document.getElementById('mwDuration').value) || 30),
        activities: document.getElementById('mwActivities').value.trim(),
        notes: document.getElementById('mwNotes').value.trim()
      };
      if (item) Object.assign(item, payload);
      else state.data.workoutLogs.push(payload);
      closeModal();
      saveAndRender();
      showToast('Treino registrado!');
    });
  }

  function openModalityModal() {
    var html = '<form id="modalModForm" class="form-grid">';
    html += '<div class="form-field full"><label>Nome da modalidade</label><input class="input" id="mmName" placeholder="Ex: Pilates, Natação, Muay Thai" required></div>';
    html += '<div class="form-field full"><label>Ícone</label>' + Icons.renderIconPicker('mmIcon', 'dumbbell', Icons.MODALITY_ICON_OPTIONS) + '</div>';
    html += '<div class="form-field full"><label>Cor</label><input type="color" class="input" id="mmColor" value="#0f766e" style="padding:4px;"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Cadastrar</button></div>';
    html += '</form>';
    openModal('Nova modalidade de treino', html);

    document.getElementById('modalModForm').addEventListener('submit', function (e) {
      e.preventDefault();
      state.data.workoutModalities.push({
        id: Store.uid('mod'),
        name: document.getElementById('mmName').value.trim(),
        icon: document.getElementById('mmIcon').value.trim() || 'award',
        color: document.getElementById('mmColor').value
      });
      closeModal();
      saveAndRender();
      showToast('Modalidade adicionada!');
    });
  }

  function openBodyMetricModal() {
    var latest = state.data.bodyMetrics.slice().sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
    var html = '<form id="modalBmForm" class="form-grid">';
    html += '<div class="form-field"><label>Data</label><input type="date" class="input" id="mbmDate" value="' + esc(state.today) + '" required></div>';
    html += '<div class="form-field"><label>Peso (kg)</label><input type="number" step="0.1" class="input" id="mbmWeight" value="' + esc(latest ? latest.weight : '') + '" placeholder="Ex: 72.5"></div>';
    html += '<div class="form-field"><label>% Gordura (opcional)</label><input type="number" step="0.1" class="input" id="mbmFat" value="' + esc(latest ? latest.bodyFat || '' : '') + '" placeholder="Ex: 17.5"></div>';
    html += '<div class="form-field"><label>Cintura (cm, opcional)</label><input type="number" step="0.5" class="input" id="mbmWaist" value="' + esc(latest ? latest.waist || '' : '') + '" placeholder="Ex: 80"></div>';
    html += '<div class="form-field full"><label>Observações</label><input class="input" id="mbmNotes" placeholder="Ex: Em jejum pela manhã"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar medida</button></div>';
    html += '</form>';
    openModal('Registrar evolução corporal', html);

    document.getElementById('modalBmForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var w = parseFloat(document.getElementById('mbmWeight').value);
      var f = parseFloat(document.getElementById('mbmFat').value);
      var wa = parseFloat(document.getElementById('mbmWaist').value);
      if (isNaN(w) && isNaN(f) && isNaN(wa)) {
        showToast('Informe ao menos uma medida.');
        return;
      }
      var metric = {
        id: Store.uid('bm'),
        date: document.getElementById('mbmDate').value,
        weight: isNaN(w) ? '' : w,
        bodyFat: isNaN(f) ? '' : f,
        waist: isNaN(wa) ? '' : wa,
        notes: document.getElementById('mbmNotes').value.trim()
      };
      state.data.bodyMetrics.push(metric);

      // Atualiza automaticamente metas corporais correspondentes
      state.data.bodyGoals.forEach(function (bg) {
        if (bg.metric === 'weight' && !isNaN(w)) bg.current = w;
        if (bg.metric === 'bodyFat' && !isNaN(f)) bg.current = f;
        if (bg.metric === 'waist' && !isNaN(wa)) bg.current = wa;
      });

      closeModal();
      saveAndRender();
      showToast('Medida corporal salva!');
    });
  }

  function openBodyGoalModal(editId) {
    var item = editId ? state.data.bodyGoals.find(function (g) { return g.id === editId; }) : null;
    var html = '<form id="modalBgForm" class="form-grid">';
    html += '<div class="form-field full"><label>Título da meta</label><input class="input" id="mbgTitle" value="' + esc(item ? item.title : '') + '" placeholder="Ex: Alcançar 70 kg" required></div>';
    html += '<div class="form-field"><label>Métrica vinculada</label><select id="mbgMetric"><option value="weight" ' + (item && item.metric === 'weight' ? 'selected' : '') + '>Peso (kg)</option><option value="bodyFat" ' + (item && item.metric === 'bodyFat' ? 'selected' : '') + '>% Gordura (%)</option><option value="waist" ' + (item && item.metric === 'waist' ? 'selected' : '') + '>Cintura (cm)</option><option value="custom" ' + (item && item.metric === 'custom' ? 'selected' : '') + '>Personalizada</option></select></div>';
    html += '<div class="form-field"><label>Unidade</label><input class="input" id="mbgUnit" value="' + esc(item ? item.unit : 'kg') + '" placeholder="kg, %, cm..."></div>';
    html += '<div class="form-field"><label>Valor inicial</label><input type="number" step="0.1" class="input" id="mbgStart" value="' + esc(item ? item.start : 75) + '" required></div>';
    html += '<div class="form-field"><label>Valor atual</label><input type="number" step="0.1" class="input" id="mbgCurrent" value="' + esc(item ? item.current : 74) + '" required></div>';
    html += '<div class="form-field full"><label>Meta alvo</label><input type="number" step="0.1" class="input" id="mbgTarget" value="' + esc(item ? item.target : 70) + '" required></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar meta corporal</button></div>';
    html += '</form>';
    openModal(item ? 'Editar meta corporal' : 'Nova meta corporal', html);

    document.getElementById('modalBgForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('bg'),
        title: document.getElementById('mbgTitle').value.trim(),
        metric: document.getElementById('mbgMetric').value,
        unit: document.getElementById('mbgUnit').value.trim(),
        start: Number(document.getElementById('mbgStart').value),
        current: Number(document.getElementById('mbgCurrent').value),
        target: Number(document.getElementById('mbgTarget').value)
      };
      if (item) Object.assign(item, payload);
      else state.data.bodyGoals.push(payload);
      closeModal();
      saveAndRender();
      showToast('Meta corporal salva!');
    });
  }

  function openQuarterlyGoalModal(editId) {
    var item = editId ? state.data.quarterlyGoals.find(function (g) { return g.id === editId; }) : null;
    var curQ = state.vidaQuarter || Store.getQuarterFromDate(new Date());
    var html = '<form id="modalQgForm" class="form-grid">';
    html += '<div class="form-field full"><label>Título da meta</label><input class="input" id="mqgTitle" value="' + esc(item ? item.title : '') + '" placeholder="Ex: Ler 4 livros técnicos" required></div>';
    html += '<div class="form-field"><label>Área da vida</label><select id="mqgArea">';
    state.data.areas.forEach(function (a) {
      html += '<option value="' + esc(a.id) + '" ' + (item && item.areaId === a.id ? 'selected' : '') + '>' + esc(a.name) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-field"><label>Trimestre (ex: 2026-T4)</label><input class="input" id="mqgQuarter" value="' + esc(item ? item.quarter : curQ) + '" pattern="\\d{4}-T[1-4]" required></div>';
    html += '<div class="form-field full"><label>Forma de acompanhamento</label><select id="mqgType"><option value="steps" ' + (!item || item.type === 'steps' ? 'selected' : '') + '>Por passos / etapas</option><option value="numeric" ' + (item && item.type === 'numeric' ? 'selected' : '') + '>Por números (atual / alvo)</option></select></div>';

    var stepsText = item && item.type === 'steps' ? (item.steps || []).map(function (s) { return s.text; }).join('\n') : '';
    html += '<div class="form-field full" id="mqgStepsBox"><label>Passos (um por linha)</label><textarea id="mqgSteps" placeholder="Etapa 1&#10;Etapa 2&#10;Etapa 3">' + esc(stepsText) + '</textarea></div>';

    html += '<div class="form-field" id="mqgNumCurBox"><label>Valor atual</label><input type="number" step="0.1" class="input" id="mqgCur" value="' + esc(item && item.type === 'numeric' ? item.current : 0) + '"></div>';
    html += '<div class="form-field" id="mqgNumTgtBox"><label>Valor alvo</label><input type="number" step="0.1" class="input" id="mqgTgt" value="' + esc(item && item.type === 'numeric' ? item.target : 10) + '"></div>';
    html += '<div class="form-field full" id="mqgUnitBox"><label>Unidade (ex: livros, horas, R$, treinos)</label><input class="input" id="mqgUnit" value="' + esc(item && item.type === 'numeric' ? item.unit || '' : '') + '"></div>';

    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar meta</button></div>';
    html += '</form>';
    openModal(item ? 'Editar meta trimestral' : 'Nova meta trimestral', html);

    function syncTypeFields() {
      var isSteps = document.getElementById('mqgType').value === 'steps';
      document.getElementById('mqgStepsBox').style.display = isSteps ? 'flex' : 'none';
      document.getElementById('mqgNumCurBox').style.display = isSteps ? 'none' : 'flex';
      document.getElementById('mqgNumTgtBox').style.display = isSteps ? 'none' : 'flex';
      document.getElementById('mqgUnitBox').style.display = isSteps ? 'none' : 'flex';
    }
    syncTypeFields();
    document.getElementById('mqgType').addEventListener('change', syncTypeFields);

    document.getElementById('modalQgForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var tp = document.getElementById('mqgType').value;
      var payload = {
        id: item ? item.id : Store.uid('qg'),
        title: document.getElementById('mqgTitle').value.trim(),
        areaId: document.getElementById('mqgArea').value,
        quarter: document.getElementById('mqgQuarter').value.trim().toUpperCase(),
        type: tp
      };
      if (tp === 'steps') {
        var lines = document.getElementById('mqgSteps').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
        var oldSteps = item && item.steps ? item.steps : [];
        payload.steps = lines.map(function (txt) {
          var prev = oldSteps.find(function (os) { return os.text === txt; });
          return { id: prev ? prev.id : Store.uid('st'), text: txt, done: prev ? prev.done : false };
        });
      } else {
        payload.current = Number(document.getElementById('mqgCur').value) || 0;
        payload.target = Math.max(1, Number(document.getElementById('mqgTgt').value) || 1);
        payload.unit = document.getElementById('mqgUnit').value.trim();
      }
      if (item) Object.assign(item, payload);
      else state.data.quarterlyGoals.push(payload);
      state.vidaQuarter = payload.quarter;
      closeModal();
      saveAndRender();
      showToast('Meta trimestral salva!');
    });
  }

  function openAreaModal(editId) {
    var item = editId ? state.data.areas.find(function (a) { return a.id === editId; }) : null;
    var html = '<form id="modalAreaForm" class="form-grid">';
    html += '<div class="form-field full"><label for="maName">Nome da área da vida</label><input class="input" id="maName" value="' + esc(item ? item.name : '') + '" placeholder="Ex: Criatividade, Espiritualidade, Lazer" required></div>';
    html += '<div class="form-field full"><label>Ícone</label>' + Icons.renderIconPicker('maIcon', item ? item.icon : 'sparkles', Icons.AREA_ICON_OPTIONS) + '</div>';
    html += '<div class="form-field full"><label for="maColor">Cor</label><input type="color" class="input" id="maColor" value="' + esc(item ? item.color : '#8b5cf6') + '" style="padding:4px;"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">' + (item ? 'Salvar área' : 'Criar área') + '</button></div>';
    html += '</form>';
    openModal(item ? 'Editar área da vida' : 'Nova área da vida', html);

    document.getElementById('modalAreaForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var payload = {
        id: item ? item.id : Store.uid('area'),
        name: document.getElementById('maName').value.trim(),
        icon: document.getElementById('maIcon').value.trim() || 'sparkles',
        color: document.getElementById('maColor').value
      };
      if (item) {
        Object.assign(item, payload);
      } else {
        state.data.areas.push(payload);
      }
      closeModal();
      saveAndRender();
      showToast(item ? 'Área da vida atualizada!' : 'Área da vida criada!');
    });
  }

  function openCategoryManagerModal(cfg) {
    var activeTab = 0;

    function currentTabCfg() {
      return cfg.tabs ? cfg.tabs[activeTab] : cfg;
    }

    function renderManager() {
      var tab = currentTabCfg();
      var list = state.data[tab.arrayKey] || [];
      var html = '<div class="stack">';
      if (cfg.subtitle) {
        html += '<p class="text-muted" style="font-size:0.86rem;">' + esc(cfg.subtitle) + '</p>';
      }
      if (cfg.tabs) {
        html += '<div class="auth-tabs" role="tablist">';
        cfg.tabs.forEach(function (t, idx) {
          var isAct = idx === activeTab;
          html += '<button type="button" class="auth-tab ' + (isAct ? 'active' : '') + '" data-cm-tab="' + idx + '" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '">' + esc(t.label) + '</button>';
        });
        html += '</div>';
      }

      html += '<form id="cmAddForm" class="inline-cat-adder" style="margin-top:0;">';
      html += '<input class="input" id="cmAddName" aria-label="Nome da nova categoria" placeholder="' + esc(tab.placeholder || 'Nova categoria...') + '" required>';
      if (tab.withColor) {
        html += '<input type="color" class="input inline-color-input" id="cmAddColor" value="#0f766e" aria-label="Cor da categoria" title="Cor da categoria">';
      }
      html += '<button type="submit" class="btn btn-primary btn-sm">+ Adicionar</button>';
      html += '</form>';

      html += '<div class="stack-sm" style="max-height:340px; overflow-y:auto;">';
      list.forEach(function (item, idx) {
        var name = typeof item === 'string' ? item : item.name;
        var color = (typeof item === 'object' && item.color) ? item.color : '#0f766e';
        html += '<div class="cat-manager-row" data-cm-row="' + idx + '">';
        if (tab.withColor) {
          html += '<input type="color" class="input inline-color-input" data-cm-color="' + idx + '" value="' + esc(color) + '" aria-label="Cor de ' + esc(name) + '">';
        }
        html += '<input type="text" class="input cat-name-inp" data-cm-name="' + idx + '" value="' + esc(name) + '" aria-label="Nome da categoria ' + esc(name) + '">';
        html += '<button type="button" class="btn btn-soft btn-sm" data-cm-save="' + idx + '">Salvar</button>';
        if (list.length > 1) {
          html += '<button type="button" class="icon-btn icon-btn-sm" data-cm-del="' + idx + '" title="Excluir categoria" aria-label="Excluir categoria ' + esc(name) + '">' + Icons.svg('trash', 'ui-ico-sm') + '</button>';
        }
        html += '</div>';
      });
      html += '</div>';

      html += '<div class="modal-actions"><button type="button" class="btn btn-primary" data-close-modal>Concluir</button></div>';
      html += '</div>';
      openModal(cfg.title, html);

      var body = document.getElementById('modalBody');
      body.querySelectorAll('[data-cm-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = Number(btn.getAttribute('data-cm-tab')) || 0;
          renderManager();
        });
      });

      document.getElementById('cmAddForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var nameVal = document.getElementById('cmAddName').value.trim();
        if (!nameVal) return;
        var colVal = tab.withColor ? document.getElementById('cmAddColor').value : '#0f766e';
        var added = addCategoryItem(tab.arrayKey, nameVal, colVal, tab.withColor);
        if (added) {
          saveAndRender();
          renderManager();
          showToast('Categoria "' + added + '" salva!');
        }
      });

      body.querySelectorAll('[data-cm-save]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.getAttribute('data-cm-save'));
          var curList = state.data[tab.arrayKey] || [];
          var oldItem = curList[i];
          if (!oldItem) return;
          var oldName = typeof oldItem === 'string' ? oldItem : oldItem.name;
          var newName = body.querySelector('[data-cm-name="' + i + '"]').value.trim();
          if (!newName) {
            showToast('O nome não pode ficar vazio.');
            return;
          }
          var dup = curList.some(function (it, j) {
            if (j === i) return false;
            var n = typeof it === 'string' ? it : it.name;
            return String(n || '').toLowerCase() === newName.toLowerCase();
          });
          if (dup) {
            showToast('Já existe uma categoria com esse nome.');
            return;
          }
          if (tab.withColor) {
            oldItem.name = newName;
            oldItem.color = body.querySelector('[data-cm-color="' + i + '"]').value;
          } else {
            curList[i] = newName;
          }
          if (oldName !== newName && typeof tab.onRename === 'function') {
            tab.onRename(oldName, newName);
          }
          saveAndRender();
          renderManager();
          showToast('Categoria atualizada!');
        });
      });

      body.querySelectorAll('[data-cm-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var i = Number(btn.getAttribute('data-cm-del'));
          var curList = state.data[tab.arrayKey] || [];
          if (curList.length <= 1) {
            showToast('Mantenha pelo menos uma categoria.');
            return;
          }
          curList.splice(i, 1);
          saveAndRender();
          renderManager();
          showToast('Categoria removida.');
        });
      });
    }

    renderManager();
  }

  function openFinanceCategoriesModal() {
    openCategoryManagerModal({
      title: 'Categorias de Finanças',
      subtitle: 'Crie categorias como Reserva de emergência, Combustível ou Seguro para enxergar tudo separado nos gráficos.',
      tabs: [
        {
          label: 'Despesas',
          arrayKey: 'expenseCategories',
          withColor: true,
          placeholder: 'Ex: Reserva de emergência, Combustível, Seguro...',
          onRename: function (oldName, newName) {
            state.data.transactions.forEach(function (t) {
              if (t.type === 'expense' && t.category === oldName) t.category = newName;
            });
            if (state.financeCategoryFilter === oldName) state.financeCategoryFilter = newName;
          }
        },
        {
          label: 'Receitas',
          arrayKey: 'incomeCategories',
          withColor: true,
          placeholder: 'Ex: Dividendos, Aluguel recebido, Bônus...',
          onRename: function (oldName, newName) {
            state.data.transactions.forEach(function (t) {
              if (t.type === 'income' && t.category === oldName) t.category = newName;
            });
            if (state.financeCategoryFilter === oldName) state.financeCategoryFilter = newName;
          }
        }
      ]
    });
  }

  function openStudyCategoriesModal() {
    openCategoryManagerModal({
      title: 'Categorias de Estudos',
      subtitle: 'Classifique matérias e sessões (ex: Faculdade, Concurso, Idiomas, Prática, Revisão).',
      arrayKey: 'studyCategories',
      withColor: true,
      placeholder: 'Ex: Concurso, Faculdade, Idiomas, Simulado...',
      onRename: function (oldName, newName) {
        state.data.subjects.forEach(function (s) {
          if (s.category === oldName) s.category = newName;
        });
        state.data.studyLogs.forEach(function (l) {
          if (l.category === oldName) l.category = newName;
        });
        if (state.studyFilterCategory === oldName) state.studyFilterCategory = newName;
      }
    });
  }

  function openHealthDocCategoriesModal() {
    openCategoryManagerModal({
      title: 'Categorias de Documentos de Saúde',
      subtitle: 'Personalize os tipos de exames e registros médicos (ex: Terapia, Laudo, Odonto, Oftalmo).',
      arrayKey: 'healthDocCategories',
      withColor: false,
      placeholder: 'Ex: Terapia, Odonto, Laudo médico...',
      onRename: function (oldName, newName) {
        state.data.healthDocs.forEach(function (d) {
          if (d.type === oldName) d.type = newName;
        });
        if (state.healthDocFilter === oldName) state.healthDocFilter = newName;
      }
    });
  }

  function openSymptomCategoriesModal() {
    openCategoryManagerModal({
      title: 'Sintomas Rápidos (Saúde)',
      subtitle: 'Adicione ou edite os atalhos de sintomas exibidos no registro diário de saúde.',
      arrayKey: 'symptomCategories',
      withColor: false,
      placeholder: 'Ex: Enxaqueca, Dor lombar, Cansaço visual...',
      onRename: function (oldName, newName) {
        Object.keys(state.data.wellnessLogs || {}).forEach(function (d) {
          var log = state.data.wellnessLogs[d];
          if (log && Array.isArray(log.symptoms)) {
            log.symptoms = log.symptoms.map(function (s) { return s === oldName ? newName : s; });
          }
        });
      }
    });
  }

  function openCheckinModal() {
    var ck = getOrInitCheckin(state.today);
    var prioritiesTxt = (ck.priorities || []).map(function (p) { return p.text; }).join('\n');
    var html = '<form id="modalCkForm" class="stack">';
    html += '<div class="form-field"><label>Intenção do dia (' + esc(Store.formatDateBR(state.today)) + ')</label><input class="input" id="mckIntention" value="' + esc(ck.intention || '') + '" placeholder="Qual é seu foco principal hoje?"></div>';
    html += '<div class="form-field"><label>Prioridades (uma por linha)</label><textarea id="mckPriorities" placeholder="Prioridade 1&#10;Prioridade 2&#10;Prioridade 3">' + esc(prioritiesTxt) + '</textarea></div>';
    html += '<div class="form-field"><label>Gratidão</label><textarea id="mckGratitude" placeholder="Pelo que você é grato(a) hoje?">' + esc(ck.gratitude || '') + '</textarea></div>';
    html += '<div class="modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar check-in</button></div>';
    html += '</form>';
    openModal('Check-in de hoje', html);

    document.getElementById('modalCkForm').addEventListener('submit', function (e) {
      e.preventDefault();
      ck.intention = document.getElementById('mckIntention').value.trim();
      ck.gratitude = document.getElementById('mckGratitude').value.trim();
      var lines = document.getElementById('mckPriorities').value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
      var old = ck.priorities || [];
      ck.priorities = lines.map(function (txt) {
        var prev = old.find(function (o) { return o.text === txt; });
        return { id: prev ? prev.id : Store.uid('pr'), text: txt, done: prev ? prev.done : false };
      });
      closeModal();
      saveAndRender();
      showToast('Check-in atualizado!');
    });
  }

  function openWellnessModal() {
    var log = getOrInitWellness(state.today);
    var html = '<form id="modalWellForm" class="form-grid">';
    html += '<div class="form-field"><label>Água hoje (ml)</label><input type="number" step="50" min="0" class="input" id="mwlWater" value="' + esc(log.waterMl || 0) + '"></div>';
    html += '<div class="form-field"><label>Sono (horas)</label><input type="number" step="0.1" min="0" max="24" class="input" id="mwlSleep" value="' + esc(log.sleepHours || '') + '" placeholder="7.5"></div>';
    html += '<div class="form-field full"><label>Humor</label><select id="mwlMood"><option value="">Selecione...</option>';
    MOODS.forEach(function (m) {
      html += '<option value="' + esc(m.key) + '" ' + (log.mood === m.key ? 'selected' : '') + '>' + esc(m.label) + '</option>';
    });
    html += '</select></div>';
    html += '<div class="form-field full"><label>Alimentação</label><input class="input" id="mwlDiet" value="' + esc(log.diet || '') + '" placeholder="Resumo das refeições"></div>';
    html += '<div class="form-field full"><label>Sintomas (separados por vírgula)</label><input class="input" id="mwlSym" value="' + esc((log.symptoms || []).join(', ')) + '" placeholder="Ex: Dor de cabeça, fadiga"></div>';
    html += '<div class="form-field full modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Salvar saúde</button></div>';
    html += '</form>';
    openModal('Saúde de hoje (' + Store.formatDateBR(state.today) + ')', html);

    document.getElementById('modalWellForm').addEventListener('submit', function (e) {
      e.preventDefault();
      log.waterMl = Math.max(0, Number(document.getElementById('mwlWater').value) || 0);
      var slp = parseFloat(document.getElementById('mwlSleep').value);
      log.sleepHours = isNaN(slp) ? '' : slp;
      log.mood = document.getElementById('mwlMood').value;
      log.diet = document.getElementById('mwlDiet').value.trim();
      log.symptoms = document.getElementById('mwlSym').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      closeModal();
      saveAndRender();
      showToast('Saúde de hoje salva!');
    });
  }

  function openBankImportModal() {
    var Bank = window.PrumoBankImport;
    if (!Bank) {
      showToast('Módulo de importação indisponível.');
      return;
    }

    var importState = {
      mode: 'file', // 'file' | 'paste'
      parsed: null,
      items: [],
      rawText: '',
      fileName: ''
    };

    var html = '<div class="stack">';
    html += '<p class="text-muted" style="font-size:0.86rem;">Importe arquivos <strong>.OFX</strong> (Itaú, BB, Bradesco, Santander, Nubank, Inter, C6) ou <strong>.CSV</strong>, ou cole as linhas do seu extrato. Tudo é processado localmente no seu navegador antes de salvar na sua conta.</p>';
    html += '<div class="auth-tabs" role="tablist" style="max-width:360px;">';
    html += '<button type="button" class="auth-tab active" id="impTabFile" role="tab" aria-selected="true" aria-controls="impFileBox">Arquivo (.OFX / .CSV)</button>';
    html += '<button type="button" class="auth-tab" id="impTabPaste" role="tab" aria-selected="false" aria-controls="impPasteBox">Colar texto do extrato</button>';
    html += '</div>';

    html += '<div id="impFileBox">';
    html += '<label class="import-dropzone" id="impDropzone">';
    html += '<input type="file" id="impFileInput" accept=".ofx,.csv,.txt,text/csv,application/x-ofx" hidden>';
    html += '<strong style="font-size:0.95rem; display:inline-flex; align-items:center; gap:6px;">' + Icons.svg('folder') + ' Clique para escolher ou arraste seu extrato (.OFX ou .CSV)</strong>';
    html += '<span class="text-muted" style="font-size:0.8rem;">Suporta Nubank (conta e fatura), Inter, Itaú, Bradesco, BB, Santander e C6</span>';
    html += '</label>';
    html += '</div>';

    html += '<div id="impPasteBox" hidden class="stack-sm">';
    html += '<label for="impPasteTextarea" class="sr-only">Texto copiado do extrato bancário</label>';
    html += '<textarea id="impPasteTextarea" placeholder="Cole aqui linhas copiadas do extrato ou fatura (ex: 15/12/2026 Supermercado Extra -189,40)"></textarea>';
    html += '<div><button type="button" class="btn btn-soft btn-sm" id="impParsePasteBtn">Analisar texto colado</button></div>';
    html += '</div>';

    html += '<div id="impMappingBox" hidden class="card" style="box-shadow:none; background:var(--surface-soft); padding:12px;"></div>';
    html += '<div id="impPreviewBox" class="stack-sm"></div>';

    html += '<div class="modal-actions">';
    html += '<button type="button" class="btn" data-close-modal>Cancelar</button>';
    html += '<button type="button" class="btn btn-primary" id="impConfirmBtn" disabled>Importar selecionados (0)</button>';
    html += '</div>';
    html += '</div>';

    openModal('Importar Extrato Bancário', html, true);

    var fileBox = document.getElementById('impFileBox');
    var pasteBox = document.getElementById('impPasteBox');
    var mappingBox = document.getElementById('impMappingBox');
    var previewBox = document.getElementById('impPreviewBox');
    var confirmBtn = document.getElementById('impConfirmBtn');

    function updateConfirmCount() {
      var count = importState.items.filter(function (it) { return it.selected; }).length;
      confirmBtn.disabled = count === 0;
      confirmBtn.textContent = 'Importar selecionados (' + count + ')';
    }

    function renderPreview() {
      mappingBox.hidden = true;
      if (importState.parsed && importState.parsed.needsMapping) {
        var hdrs = importState.parsed.headers || [];
        var dm = importState.parsed.detectedMap || {};
        var mHtml = '<strong>Não reconheci as colunas automaticamente (' + esc(importState.fileName) + '). Escolha abaixo:</strong>';
        mHtml += '<div class="form-grid" style="margin-top:8px;">';
        mHtml += '<div class="form-field"><label>Coluna Data</label><select id="mapColDate">';
        hdrs.forEach(function (h, i) { mHtml += '<option value="' + i + '" ' + (dm.date === i ? 'selected' : '') + '>' + esc(h) + '</option>'; });
        mHtml += '</select></div>';
        mHtml += '<div class="form-field"><label>Coluna Descrição</label><select id="mapColDesc">';
        hdrs.forEach(function (h, i) { mHtml += '<option value="' + i + '" ' + (dm.desc === i ? 'selected' : '') + '>' + esc(h) + '</option>'; });
        mHtml += '</select></div>';
        mHtml += '<div class="form-field"><label>Coluna Valor</label><select id="mapColAmt">';
        hdrs.forEach(function (h, i) { mHtml += '<option value="' + i + '" ' + (dm.amount === i ? 'selected' : '') + '>' + esc(h) + '</option>'; });
        mHtml += '</select></div>';
        mHtml += '<div class="form-field" style="justify-content:flex-end;"><button type="button" class="btn btn-primary btn-sm" id="applyManualMapBtn">Aplicar colunas</button></div>';
        mHtml += '</div>';
        mappingBox.innerHTML = mHtml;
        mappingBox.hidden = false;

        document.getElementById('applyManualMapBtn').addEventListener('click', function () {
          var manualMap = {
            date: Number(document.getElementById('mapColDate').value),
            desc: Number(document.getElementById('mapColDesc').value),
            amount: Number(document.getElementById('mapColAmt').value)
          };
          var reparsed = Bank.parseCSV(importState.rawText, manualMap);
          importState.parsed = reparsed;
          importState.items = Bank.enrichItems(reparsed.items, state.data.transactions, {
            expense: getExpenseCategories(),
            income: getIncomeCategories()
          });
          renderPreview();
        });
        previewBox.innerHTML = '';
        updateConfirmCount();
        return;
      }

      if (!importState.items.length) {
        previewBox.innerHTML = importState.parsed
          ? '<div class="empty-state">Nenhuma movimentação válida encontrada neste arquivo/texto.</div>'
          : '';
        updateConfirmCount();
        return;
      }

      var expCats = getExpenseCategories().map(function (c) { return c.name; });
      var incCats = getIncomeCategories().map(function (c) { return c.name; });
      var dupCount = importState.items.filter(function (i) { return i.isDuplicate; }).length;
      var billCount = importState.items.filter(function (i) { return i.isBillPayment; }).length;

      var pHtml = '<div class="toolbar">';
      pHtml += '<div class="filter-group"><span class="pill pill-info">' + esc(importState.parsed.bankLabel) + '</span>';
      pHtml += '<span class="pill">' + importState.items.length + ' itens</span>';
      if (dupCount) pHtml += '<span class="pill pill-warning">' + dupCount + ' duplicata(s) desmarcada(s)</span>';
      if (billCount) pHtml += '<span class="pill">' + billCount + ' pagto fatura/interno desmarcado</span>';
      pHtml += '</div>';
      pHtml += '<div class="card-actions"><button type="button" class="btn btn-soft btn-sm" id="impToggleNewCatBtn">+ Nova categoria</button><button type="button" class="btn btn-sm" id="impSelectAllBtn">Marcar novos</button><button type="button" class="btn btn-sm" id="impSelectNoneBtn">Desmarcar tudo</button></div>';
      pHtml += '</div>';

      pHtml += '<div class="inline-cat-adder" id="impNewCatBox" hidden>';
      pHtml += '<select id="impNewCatType" aria-label="Tipo da nova categoria" style="width:auto; min-height:36px;"><option value="expense">Despesa</option><option value="income">Receita</option></select>';
      pHtml += '<input class="input" id="impNewCatName" placeholder="Ex: Reserva de emergência, Combustível, Seguro...">';
      pHtml += '<input type="color" class="input inline-color-input" id="impNewCatColor" value="#0f766e" aria-label="Cor da categoria">';
      pHtml += '<button type="button" class="btn btn-soft btn-sm" id="impNewCatSave">Criar</button>';
      pHtml += '</div>';

      pHtml += '<div class="import-list">';
      importState.items.forEach(function (it, idx) {
        var cats = (it.type === 'income' ? incCats : expCats).slice();
        if (it.category && cats.indexOf(it.category) === -1) cats.unshift(it.category);
        pHtml += '<div class="import-row ' + (!it.selected ? 'ignored' : '') + '" data-imp-row="' + idx + '">';
        pHtml += '<div class="import-row-top">';
        pHtml += '<input type="checkbox" data-imp-check="' + idx + '" aria-label="Selecionar lançamento ' + esc(it.description) + '" ' + (it.selected ? 'checked' : '') + '>';
        pHtml += '<div style="flex:1; min-width:0;">';
        pHtml += '<strong>' + esc(Store.formatDateBR(it.date)) + '</strong> • ';
        pHtml += '<strong class="' + (it.type === 'income' ? 'text-success' : 'text-danger') + '">' + (it.type === 'income' ? '+' : '-') + esc(Store.formatBRL(it.amount)) + '</strong>';
        if (it.isDuplicate) pHtml += ' <span class="pill pill-warning">Já importado</span>';
        if (it.isBillPayment) pHtml += ' <span class="pill">Fatura / Interno</span>';
        pHtml += '</div></div>';

        pHtml += '<div class="import-row-controls">';
        pHtml += '<select data-imp-type="' + idx + '" aria-label="Tipo do lançamento ' + (idx + 1) + '"><option value="expense" ' + (it.type === 'expense' ? 'selected' : '') + '>Despesa</option><option value="income" ' + (it.type === 'income' ? 'selected' : '') + '>Receita</option></select>';
        pHtml += '<input class="input" data-imp-desc="' + idx + '" aria-label="Descrição do lançamento ' + (idx + 1) + '" value="' + esc(it.description) + '">';
        pHtml += '<select data-imp-cat="' + idx + '" aria-label="Categoria do lançamento ' + (idx + 1) + '">';
        cats.forEach(function (c) {
          pHtml += '<option value="' + esc(c) + '" ' + (it.category === c ? 'selected' : '') + '>' + esc(c) + '</option>';
        });
        pHtml += '</select></div>';
        pHtml += '</div>';
      });
      pHtml += '</div>';
      previewBox.innerHTML = pHtml;

      document.getElementById('impToggleNewCatBtn').addEventListener('click', function () {
        var box = document.getElementById('impNewCatBox');
        box.hidden = !box.hidden;
        if (!box.hidden) document.getElementById('impNewCatName').focus();
      });
      document.getElementById('impNewCatSave').addEventListener('click', function () {
        var tp = document.getElementById('impNewCatType').value;
        var nm = document.getElementById('impNewCatName').value.trim();
        var col = document.getElementById('impNewCatColor').value;
        if (!nm) {
          showToast('Digite o nome da categoria.');
          return;
        }
        var arrKey = tp === 'income' ? 'incomeCategories' : 'expenseCategories';
        var added = addCategoryItem(arrKey, nm, col, true);
        showToast('Categoria "' + added + '" disponível!');
        renderPreview();
      });
      document.getElementById('impNewCatName').addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.getElementById('impNewCatSave').click();
        }
      });

      document.getElementById('impSelectAllBtn').addEventListener('click', function () {
        importState.items.forEach(function (it) {
          it.selected = !it.isDuplicate && !it.isBillPayment;
        });
        renderPreview();
      });
      document.getElementById('impSelectNoneBtn').addEventListener('click', function () {
        importState.items.forEach(function (it) { it.selected = false; });
        renderPreview();
      });

      previewBox.querySelectorAll('[data-imp-check]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var i = Number(cb.getAttribute('data-imp-check'));
          importState.items[i].selected = cb.checked;
          var rowEl = previewBox.querySelector('[data-imp-row="' + i + '"]');
          if (rowEl) rowEl.classList.toggle('ignored', !cb.checked);
          updateConfirmCount();
        });
      });

      previewBox.querySelectorAll('[data-imp-desc]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var i = Number(inp.getAttribute('data-imp-desc'));
          importState.items[i].description = inp.value;
        });
      });

      previewBox.querySelectorAll('[data-imp-type]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var i = Number(sel.getAttribute('data-imp-type'));
          importState.items[i].type = sel.value;
          importState.items[i].category = 'Outros';
          renderPreview();
        });
      });

      previewBox.querySelectorAll('[data-imp-cat]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var i = Number(sel.getAttribute('data-imp-cat'));
          importState.items[i].category = sel.value;
        });
      });

      updateConfirmCount();
    }

    function processFile(file) {
      if (!file) return;
      importState.fileName = file.name || '';
      var reader = new FileReader();
      reader.onload = function () {
        var text = Bank.decodeFileBuffer(reader.result);
        importState.rawText = text;
        importState.parsed = Bank.detectAndParse(text, file.name);
        importState.items = Bank.enrichItems(importState.parsed.items, state.data.transactions, {
          expense: getExpenseCategories(),
          income: getIncomeCategories()
        });
        renderPreview();
      };
      reader.readAsArrayBuffer(file);
    }

    document.getElementById('impTabFile').addEventListener('click', function () {
      document.getElementById('impTabFile').classList.add('active');
      document.getElementById('impTabFile').setAttribute('aria-selected', 'true');
      document.getElementById('impTabPaste').classList.remove('active');
      document.getElementById('impTabPaste').setAttribute('aria-selected', 'false');
      fileBox.hidden = false;
      pasteBox.hidden = true;
    });

    document.getElementById('impTabPaste').addEventListener('click', function () {
      document.getElementById('impTabPaste').classList.add('active');
      document.getElementById('impTabPaste').setAttribute('aria-selected', 'true');
      document.getElementById('impTabFile').classList.remove('active');
      document.getElementById('impTabFile').setAttribute('aria-selected', 'false');
      fileBox.hidden = true;
      pasteBox.hidden = false;
    });

    document.getElementById('impFileInput').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) processFile(e.target.files[0]);
    });

    var dropzone = document.getElementById('impDropzone');
    dropzone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', function () {
      dropzone.classList.remove('dragover');
    });
    dropzone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        processFile(e.dataTransfer.files[0]);
      }
    });

    document.getElementById('impParsePasteBtn').addEventListener('click', function () {
      var txt = document.getElementById('impPasteTextarea').value;
      importState.rawText = txt;
      importState.parsed = Bank.parsePastedText(txt);
      importState.items = Bank.enrichItems(importState.parsed.items, state.data.transactions, {
        expense: getExpenseCategories(),
        income: getIncomeCategories()
      });
      renderPreview();
    });

    confirmBtn.addEventListener('click', function () {
      var chosen = importState.items.filter(function (it) { return it.selected; });
      if (!chosen.length) return;
      chosen.forEach(function (it) {
        state.data.transactions.push({
          id: Store.uid('tx'),
          type: it.type,
          description: (it.description || '').trim() || 'Lançamento',
          category: it.category || 'Outros',
          amount: Number(it.amount) || 0,
          date: it.date,
          externalId: it.externalId || ''
        });
      });
      var latestMonth = chosen.map(function (c) { return c.date.slice(0, 7); }).sort().reverse()[0];
      if (latestMonth) state.financeMonth = latestMonth;

      closeModal();
      saveAndRender();
      showToast(chosen.length + ' lançamento(s) importado(s) com sucesso!');
    });
  }

  function dispatchModal(type, id) {
    switch (type) {
      case 'study': openStudyModal(id); break;
      case 'subject': openSubjectModal(id); break;
      case 'studyCategories': openStudyCategoriesModal(); break;
      case 'transaction': openTransactionModal(id); break;
      case 'financeCategories': openFinanceCategoriesModal(); break;
      case 'bankImport': openBankImportModal(); break;
      case 'financeGoal': openFinanceGoalModal(id); break;
      case 'healthDoc': openHealthDocModal(id); break;
      case 'healthDocCategories': openHealthDocCategoriesModal(); break;
      case 'symptomCategories': openSymptomCategoriesModal(); break;
      case 'workout': openWorkoutModal(id); break;
      case 'modality': openModalityModal(); break;
      case 'bodyMetric': openBodyMetricModal(); break;
      case 'bodyGoal': openBodyGoalModal(id); break;
      case 'quarterlyGoal': openQuarterlyGoalModal(id); break;
      case 'area': openAreaModal(id); break;
      case 'checkin': openCheckinModal(); break;
      case 'wellness': openWellnessModal(); break;
    }
  }

    return {
      openModal: openModal,
      closeModal: closeModal,
      openConfirmModal: openConfirmModal,
      openPromptModal: openPromptModal,
      openQuickMenu: openQuickMenu,
      dispatchModal: dispatchModal
    };
  };
})(window);