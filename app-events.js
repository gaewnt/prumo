(function (global) {
  'use strict';

  global.PrumoModules = global.PrumoModules || {};

  global.PrumoModules.appEvents = function (ctx) {
    var state = ctx.state;
    var Store = ctx.Store;
    var showToast = ctx.showToast;
    var saveAndRender = ctx.saveAndRender;
    var persistData = ctx.persistData;
    var getOrInitWellness = ctx.getOrInitWellness;
    var getOrInitCheckin = ctx.getOrInitCheckin;
    var openPromptModal = ctx.openPromptModal;
    var openConfirmModal = ctx.openConfirmModal;
    var setView = ctx.setView;
    var applyTheme = ctx.applyTheme;
    var renderVida = ctx.renderVida;
    var closeModal = ctx.closeModal;
    var openQuickMenu = ctx.openQuickMenu;
    var dispatchModal = ctx.dispatchModal;

    function bindGlobalEvents() {
      document.addEventListener('click', function (e) {
        var target = e.target;

        // Navigation buttons
        var navBtn = target.closest('[data-view], [data-view-jump], [data-jump]');
        if (navBtn) {
          var dest = navBtn.getAttribute('data-view') || navBtn.getAttribute('data-view-jump') || navBtn.getAttribute('data-jump');
          setView(dest);
          return;
        }

        // Close modal
        if (target.closest('[data-close-modal]') || target.id === 'modalBackdrop' || target.closest('#modalCloseBtn')) {
          closeModal();
          return;
        }

        // Open modal
        var modalTrigger = target.closest('[data-open-modal]');
        if (modalTrigger) {
          dispatchModal(modalTrigger.getAttribute('data-open-modal'));
          return;
        }

        // Quick water on Home
        var waterBtn = target.closest('[data-add-water]');
        if (waterBtn) {
          var delta = Number(waterBtn.getAttribute('data-add-water')) || 0;
          var log = getOrInitWellness(state.today);
          log.waterMl = Math.max(0, (Number(log.waterMl) || 0) + delta);
          saveAndRender();
          showToast('+' + delta + 'ml de água registrados!');
          return;
        }

        // Water buttons on Saúde form (update in place so unsaved form inputs are preserved)
        var wWaterBtn = target.closest('[data-w-water]');
        if (wWaterBtn) {
          var dWater = Number(wWaterBtn.getAttribute('data-w-water')) || 0;
          var inp = document.getElementById('wWaterInput');
          var cur = Math.max(0, (Number(inp.value) || 0) + dWater);
          inp.value = cur;
          var logW = getOrInitWellness(state.wellnessDate);
          logW.waterMl = cur;
          persistData(false);
          var wGoal = Number(state.data.profile.waterGoalMl) || 2500;
          var wPct = Math.min(100, Math.round((cur / wGoal) * 100));
          var disp = document.getElementById('wWaterDisplay');
          var metaEl = document.getElementById('wWaterMeta');
          var fillEl = document.getElementById('wWaterFill');
          if (disp) disp.textContent = String(cur);
          if (metaEl) metaEl.textContent = 'Meta: ' + wGoal + ' ml (' + wPct + '%)';
          if (fillEl) fillEl.style.width = wPct + '%';
          return;
        }

        // Mood pills on Saúde
        var moodBtn = target.closest('[data-select-mood]');
        if (moodBtn) {
          var moodKey = moodBtn.getAttribute('data-select-mood');
          var logM = getOrInitWellness(state.wellnessDate);
          logM.mood = moodKey;
          persistData(false);
          document.querySelectorAll('[data-select-mood]').forEach(function (b) {
            var isSel = b.getAttribute('data-select-mood') === moodKey;
            b.classList.toggle('selected', isSel);
            b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
          });
          return;
        }

        // Symptom pills toggle on Saúde
        var symBtn = target.closest('[data-toggle-symptom]');
        if (symBtn) {
          symBtn.classList.toggle('selected');
          symBtn.setAttribute('aria-pressed', symBtn.classList.contains('selected') ? 'true' : 'false');
          return;
        }

        // Icon picker buttons inside modals
        var pickIconBtn = target.closest('[data-pick-icon]');
        if (pickIconBtn) {
          var iconKey = pickIconBtn.getAttribute('data-pick-icon');
          var targetId = pickIconBtn.getAttribute('data-target');
          var hiddenInp = document.getElementById(targetId);
          if (hiddenInp) hiddenInp.value = iconKey;
          var group = pickIconBtn.closest('[data-icon-picker-for]');
          if (group) {
            group.querySelectorAll('[data-pick-icon]').forEach(function (b) {
              var isSel = b === pickIconBtn;
              b.classList.toggle('selected', isSel);
              b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
            });
          }
          return;
        }

        // Copy local path on Saúde docs
        var copyBtn = target.closest('[data-copy-link]');
        if (copyBtn) {
          var linkText = copyBtn.getAttribute('data-copy-link');
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(linkText).then(function () {
              showToast('Caminho copiado!');
            });
          } else {
            openPromptModal({
              title: 'Caminho do documento',
              label: 'Copie o caminho abaixo:',
              value: linkText,
              confirmLabel: 'Fechar'
            });
          }
          return;
        }

        // Vida area filter
        var areaChip = target.closest('[data-vida-area]');
        if (areaChip) {
          state.vidaAreaFilter = areaChip.getAttribute('data-vida-area');
          renderVida();
          return;
        }

        // Check-in history open
        var ckBtn = target.closest('[data-select-checkin-date]');
        if (ckBtn) {
          state.checkinDate = ckBtn.getAttribute('data-select-checkin-date');
          renderVida();
          return;
        }

        // Delete priority
        var delPr = target.closest('[data-del-priority]');
        if (delPr) {
          var prId = delPr.getAttribute('data-del-priority');
          var prDate = delPr.getAttribute('data-date');
          var ck = getOrInitCheckin(prDate);
          ck.priorities = ck.priorities.filter(function (p) { return p.id !== prId; });
          saveAndRender();
          return;
        }

        // Quarterly goal numeric increments
        var incQg = target.closest('[data-inc-qgoal]');
        if (incQg) {
          var qid = incQg.getAttribute('data-inc-qgoal');
          var qd = Number(incQg.getAttribute('data-delta')) || 1;
          var qg = state.data.quarterlyGoals.find(function (g) { return g.id === qid; });
          if (qg) {
            qg.current = Math.max(0, (Number(qg.current) || 0) + qd);
            saveAndRender();
          }
          return;
        }

        var setQg = target.closest('[data-set-qgoal-val]');
        if (setQg) {
          var sqid = setQg.getAttribute('data-set-qgoal-val');
          var sqg = state.data.quarterlyGoals.find(function (g) { return g.id === sqid; });
          if (sqg) {
            openPromptModal({
              title: 'Atualizar progresso',
              label: 'Valor atual para "' + sqg.title + '" (Meta: ' + sqg.target + ')',
              value: sqg.current,
              type: 'number',
              step: '0.1',
              min: 0,
              confirmLabel: 'Atualizar',
              onConfirm: function (nv) {
                var num = parseFloat(nv);
                if (!isNaN(num)) {
                  sqg.current = Math.max(0, num);
                  saveAndRender();
                }
              }
            });
          }
          return;
        }

        // Finance goal deposit
        var depFg = target.closest('[data-deposit-fgoal]');
        if (depFg) {
          var fgId = depFg.getAttribute('data-deposit-fgoal');
          var fg = state.data.financeGoals.find(function (f) { return f.id === fgId; });
          if (fg) {
            openPromptModal({
              title: 'Novo aporte na meta',
              label: 'Quanto deseja aportar em "' + fg.name + '" (R$)?',
              value: '200',
              type: 'number',
              step: '0.01',
              min: 0.01,
              confirmLabel: 'Registrar aporte',
              onConfirm: function (valStr) {
                var val = parseFloat(valStr);
                if (!isNaN(val) && val > 0) {
                  fg.current = (Number(fg.current) || 0) + val;
                  saveAndRender();
                  showToast('Aporte de ' + Store.formatBRL(val) + ' registrado!');
                }
              }
            });
          }
          return;
        }

        // Edit handlers
        var editMaps = [
          ['data-edit-study', 'study'],
          ['data-edit-subject', 'subject'],
          ['data-edit-tx', 'transaction'],
          ['data-edit-fgoal', 'financeGoal'],
          ['data-edit-hdoc', 'healthDoc'],
          ['data-edit-workout', 'workout'],
          ['data-edit-bgoal', 'bodyGoal'],
          ['data-edit-qgoal', 'quarterlyGoal'],
          ['data-edit-area', 'area']
        ];
        for (var i = 0; i < editMaps.length; i++) {
          var btnE = target.closest('[' + editMaps[i][0] + ']');
          if (btnE) {
            dispatchModal(editMaps[i][1], btnE.getAttribute(editMaps[i][0]));
            return;
          }
        }

        // Delete área da vida (exige manter ao menos 1 área)
        var btnDelArea = target.closest('[data-del-area]');
        if (btnDelArea) {
          var delAreaId = btnDelArea.getAttribute('data-del-area');
          if ((state.data.areas || []).length <= 1) {
            showToast('Mantenha pelo menos uma área da vida.');
            return;
          }
          openConfirmModal({
            title: 'Remover área da vida',
            message: 'Deseja remover esta área? Metas ligadas a ela continuarão salvas como "Geral".',
            confirmLabel: 'Remover',
            danger: true,
            onConfirm: function () {
              state.data.areas = state.data.areas.filter(function (a) { return a.id !== delAreaId; });
              if (state.vidaAreaFilter === delAreaId) state.vidaAreaFilter = 'all';
              saveAndRender();
              showToast('Área removida.');
            }
          });
          return;
        }

        // Delete handlers
        var delMap = [
          ['data-del-study', 'studyLogs', 'Sessão excluída.'],
          ['data-del-subject', 'subjects', 'Matéria excluída.'],
          ['data-del-tx', 'transactions', 'Lançamento excluído.'],
          ['data-del-fgoal', 'financeGoals', 'Meta financeira excluída.'],
          ['data-del-hdoc', 'healthDocs', 'Documento excluído.'],
          ['data-del-workout', 'workoutLogs', 'Treino excluído.'],
          ['data-del-modality', 'workoutModalities', 'Modalidade removida.'],
          ['data-del-bmetric', 'bodyMetrics', 'Medida excluída.'],
          ['data-del-bgoal', 'bodyGoals', 'Meta corporal excluída.'],
          ['data-del-qgoal', 'quarterlyGoals', 'Meta trimestral excluída.']
        ];
        for (var j = 0; j < delMap.length; j++) {
          var btnD = target.closest('[' + delMap[j][0] + ']');
          if (btnD) {
            (function (attrKey, arrKey, doneMsg) {
              var delId = btnD.getAttribute(attrKey);
              openConfirmModal({
                title: 'Excluir registro',
                message: 'Deseja realmente excluir este item?',
                confirmLabel: 'Excluir',
                danger: true,
                onConfirm: function () {
                  state.data[arrKey] = state.data[arrKey].filter(function (x) { return x.id !== delId; });
                  saveAndRender();
                  showToast(doneMsg);
                }
              });
            })(delMap[j][0], delMap[j][1], delMap[j][2]);
            return;
          }
        }
      });

      // Checkbox change delegation (priorities & quarterly steps)
      document.addEventListener('change', function (e) {
        var t = e.target;
        if (t.matches('[data-toggle-priority]')) {
          var prId = t.getAttribute('data-toggle-priority');
          var d = t.getAttribute('data-date');
          var ck = getOrInitCheckin(d);
          var pr = (ck.priorities || []).find(function (p) { return p.id === prId; });
          if (pr) {
            pr.done = t.checked;
            saveAndRender();
          }
        } else if (t.matches('[data-toggle-qstep]')) {
          var stId = t.getAttribute('data-toggle-qstep');
          var qid = t.getAttribute('data-qgoal');
          var qg = state.data.quarterlyGoals.find(function (g) { return g.id === qid; });
          if (qg && qg.steps) {
            var st = qg.steps.find(function (s) { return s.id === stId; });
            if (st) {
              st.done = t.checked;
              saveAndRender();
            }
          }
        }
      });

      document.getElementById('quickAddBtn').addEventListener('click', openQuickMenu);

      document.getElementById('themeToggleBtn').addEventListener('click', function () {
        var current = document.documentElement.getAttribute('data-theme') || 'light';
        applyTheme(current === 'dark' ? 'light' : 'dark');
      });

      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeModal();
      });
    }

    return {
      bindGlobalEvents: bindGlobalEvents
    };
  };
})(window);
