(function (global) {
  'use strict';

  global.PrumoModules = global.PrumoModules || {};

  global.PrumoModules.appAuth = function (ctx) {
    var state = ctx.state;
    var Store = ctx.Store;
    var updateSyncUI = ctx.updateSyncUI;
    var setView = ctx.setView;
    var showToast = ctx.showToast;
    var pushCloudNow = ctx.pushCloudNow;
    var persistData = ctx.persistData;
    var renderCurrentView = ctx.renderCurrentView;
    var openModal = ctx.openModal;
    var closeModal = ctx.closeModal;
    var openConfirmModal = ctx.openConfirmModal;
    var openPromptModal = ctx.openPromptModal;
    var openSyncConflictModal = ctx.openSyncConflictModal;
    var clearCloudSaveTimer = ctx.clearCloudSaveTimer;

    function translateAuthError(msg) {
      if (!msg) return 'Ocorreu um erro. Tente novamente.';
      var lower = String(msg).toLowerCase();
      if (lower.indexOf('invalid login credentials') !== -1) return 'E-mail ou senha incorretos.';
      if (lower.indexOf('email not confirmed') !== -1) return 'Confirme seu e-mail pelo link enviado antes de entrar.';
      if (lower.indexOf('user already registered') !== -1) return 'Este e-mail já está cadastrado. Tente entrar na sua conta.';
      if (lower.indexOf('password should be at least') !== -1) return 'A senha deve ter pelo menos 6 caracteres.';
      if (lower.indexOf('unable to validate email') !== -1) return 'Informe um endereço de e-mail válido.';
      if (lower.indexOf('rate limit') !== -1) return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente de novo.';
      return msg;
    }

    function setAuthAlert(msg, isSuccess) {
      var el = document.getElementById('authAlert');
      if (!el) return;
      if (!msg) {
        el.hidden = true;
        el.textContent = '';
        el.classList.remove('success');
        return;
      }
      el.textContent = msg;
      el.classList.toggle('success', !!isSuccess);
      el.hidden = false;
    }

    function switchAuthTab(tab) {
      var isLogin = tab === 'login';
      var loginTab = document.getElementById('tabLoginBtn');
      var signupTab = document.getElementById('tabSignupBtn');
      loginTab.classList.toggle('active', isLogin);
      loginTab.setAttribute('aria-selected', isLogin ? 'true' : 'false');
      signupTab.classList.toggle('active', !isLogin);
      signupTab.setAttribute('aria-selected', !isLogin ? 'true' : 'false');
      document.getElementById('loginForm').hidden = !isLogin;
      document.getElementById('signupForm').hidden = isLogin;
      setAuthAlert('');
    }

    function showAuthScreen() {
      state.mode = 'auth';
      document.getElementById('authScreen').hidden = false;
      document.getElementById('appShell').hidden = true;
      setAuthAlert('');
    }

    function showAppShell() {
      document.getElementById('authScreen').hidden = true;
      document.getElementById('appShell').hidden = false;
      updateSyncUI();
      setView(state.view || 'home');
    }

    function enterLocalMode() {
      state.mode = 'local';
      state.user = null;
      state.syncStatus = 'local';
      state.data = Store.loadData();
      showAppShell();
    }

    function loadCloudSession(user) {
      state.mode = 'cloud';
      state.user = user;
      var cached = Store.loadUserCache(user.id);
      var syncMeta = Store.loadSyncMeta(user.id);
      if (cached) {
        state.data = cached;
        if (navigator.onLine === false) {
          state.syncStatus = 'offline';
        } else {
          state.syncStatus = syncMeta.pendingSync ? 'saving' : 'synced';
        }
        showAppShell();
      }

      if (navigator.onLine === false) {
        if (!cached) {
          state.data = Store.createEmptyData();
          state.syncStatus = 'offline';
          showAppShell();
        }
        showToast('Sem internet no momento. Seus dados ficam salvos neste aparelho.');
        return;
      }

      Store.fetchCloudWorkspace(user.id).then(function (res) {
        if (res && res.error) {
          console.error('Erro ao buscar workspace na nuvem:', res.error);
          if (!cached) {
            state.data = Store.createEmptyData();
            var fallbackName = (user.user_metadata && user.user_metadata.full_name) || (user.email ? user.email.split('@')[0] : 'Você');
            state.data.profile.name = fallbackName;
          }
          state.syncStatus = navigator.onLine === false ? 'offline' : 'error';
          showAppShell();
          showToast('Não foi possível sincronizar agora. Usando cache local.');
          return;
        }

        if (res && res.data && res.data.data) {
          var cloudData = Store.normalizeData(res.data.data);
          var cloudUpdatedAt = (cloudData._meta && cloudData._meta.updatedAt) || res.data.updated_at || '';
          var cloudDevice = cloudData._meta && cloudData._meta.deviceId;
          var cloudTs = Date.parse(cloudUpdatedAt) || 0;
          var lastSyncTs = Date.parse(syncMeta.lastSyncedAt || '') || 0;

          if (cached && syncMeta.pendingSync) {
            if (cloudDevice && cloudDevice !== Store.getDeviceId() && cloudTs > lastSyncTs) {
              state.data = cached;
              state.syncStatus = 'conflict';
              showAppShell();
              openSyncConflictModal(user, cached, cloudData, cloudUpdatedAt);
            } else {
              state.data = cached;
              state.syncStatus = 'saving';
              showAppShell();
              pushCloudNow(user.id);
            }
            return;
          }

          state.data = cloudData;
          Store.saveUserCache(user.id, state.data);
          var rev = (state.data._meta && state.data._meta.rev) || 1;
          Store.setCloudSyncedMeta(user.id, cloudUpdatedAt || new Date().toISOString(), rev);
          state.syncStatus = 'synced';
          showAppShell();
        } else if (cached && syncMeta.pendingSync) {
          state.data = cached;
          state.syncStatus = 'saving';
          showAppShell();
          pushCloudNow(user.id);
        } else {
          // Primeiro acesso desta conta na nuvem
          var fresh = Store.createEmptyData();
          var displayName = (user.user_metadata && user.user_metadata.full_name) || (user.email ? user.email.split('@')[0] : 'Você');
          fresh.profile.name = displayName;
          Store.stampMeta(fresh);
          state.data = fresh;
          Store.saveUserCache(user.id, state.data);
          state.syncStatus = 'saving';
          showAppShell();
          pushCloudNow(user.id);

          if (Store.hasLocalSavedData()) {
            openConfirmModal({
              title: 'Importar dados do modo local?',
              message: 'Encontramos registros salvos localmente neste navegador. Deseja importá-los para a sua nova conta?',
              confirmLabel: 'Importar meus dados',
              cancelLabel: 'Começar conta vazia',
              onConfirm: function () {
                state.data = Store.loadData();
                state.data.profile.name = state.data.profile.name || displayName;
                persistData(true);
                renderCurrentView();
                showToast('Dados locais importados para sua conta!');
              }
            });
          }
        }
      }).catch(function (err) {
        console.error(err);
        if (!cached) state.data = Store.createEmptyData();
        state.syncStatus = navigator.onLine === false ? 'offline' : 'error';
        showAppShell();
      });
    }

    function signOutUser() {
      var sb = Store.getSupabase();
      clearCloudSaveTimer();
      if (sb) {
        sb.auth.signOut().then(function () {
          state.user = null;
          state.data = Store.createEmptyData();
          showAuthScreen();
          showToast('Você saiu da sua conta.');
        });
      } else {
        state.user = null;
        showAuthScreen();
      }
    }

    function openUpdatePasswordModal() {
      var html = '<form id="modalPassForm" class="stack">';
      html += '<div class="form-field"><label>Nova senha (mín. 6 caracteres)</label><input type="password" class="input" id="mpNewPass" minlength="6" required></div>';
      html += '<div class="modal-actions"><button type="button" class="btn" data-close-modal>Cancelar</button><button type="submit" class="btn btn-primary">Atualizar senha</button></div>';
      html += '</form>';
      openModal('Definir nova senha', html);

      document.getElementById('modalPassForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var sb = Store.getSupabase();
        var newPassword = document.getElementById('mpNewPass').value;
        if (!sb) return;
        sb.auth.updateUser({ password: newPassword }).then(function (res) {
          if (res.error) {
            showToast(translateAuthError(res.error.message));
            return;
          }
          closeModal();
          showToast('Senha atualizada com sucesso!');
        });
      });
    }

    function bindAuthEvents() {
      document.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchAuthTab(btn.getAttribute('data-auth-tab'));
        });
      });

      document.getElementById('localModeBtn').addEventListener('click', enterLocalMode);

      document.getElementById('loginForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var sb = Store.getSupabase();
        if (!sb) {
          setAuthAlert('Biblioteca de conexão indisponível. Verifique sua internet ou use o modo local.');
          return;
        }
        var email = document.getElementById('loginEmail').value.trim();
        var password = document.getElementById('loginPassword').value;
        var btn = document.getElementById('loginSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Entrando...';
        setAuthAlert('');

        sb.auth.signInWithPassword({ email: email, password: password }).then(function (res) {
          btn.disabled = false;
          btn.textContent = 'Entrar na minha conta';
          if (res.error) {
            setAuthAlert(translateAuthError(res.error.message));
            return;
          }
          if (res.data && res.data.user) {
            loadCloudSession(res.data.user);
          }
        }).catch(function () {
          btn.disabled = false;
          btn.textContent = 'Entrar na minha conta';
          setAuthAlert('Erro de conexão ao tentar entrar.');
        });
      });

      document.getElementById('signupForm').addEventListener('submit', function (e) {
        e.preventDefault();
        var sb = Store.getSupabase();
        if (!sb) {
          setAuthAlert('Biblioteca de conexão indisponível. Verifique sua internet ou use o modo local.');
          return;
        }
        var name = document.getElementById('signupName').value.trim();
        var email = document.getElementById('signupEmail').value.trim();
        var password = document.getElementById('signupPassword').value;
        var btn = document.getElementById('signupSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Criando conta...';
        setAuthAlert('');

        var redirectUrl = window.location.protocol.indexOf('http') === 0 ? window.location.origin : undefined;
        sb.auth.signUp({
          email: email,
          password: password,
          options: {
            data: { full_name: name },
            emailRedirectTo: redirectUrl
          }
        }).then(function (res) {
          btn.disabled = false;
          btn.textContent = 'Criar conta gratuita';
          if (res.error) {
            setAuthAlert(translateAuthError(res.error.message));
            return;
          }
          if (res.data && res.data.session && res.data.user) {
            loadCloudSession(res.data.user);
            showToast('Conta criada! Bem-vindo(a) ao Prumo.');
          } else {
            switchAuthTab('login');
            setAuthAlert('Conta criada! Confirme seu e-mail pelo link enviado para ' + email + ' e faça login.', true);
          }
        }).catch(function () {
          btn.disabled = false;
          btn.textContent = 'Criar conta gratuita';
          setAuthAlert('Erro de conexão ao criar conta.');
        });
      });

      document.getElementById('forgotPasswordBtn').addEventListener('click', function () {
        var sb = Store.getSupabase();
        if (!sb) return;
        var sendReset = function (targetEmail) {
          if (!targetEmail) return;
          var redirectUrl = window.location.protocol.indexOf('http') === 0 ? window.location.origin : undefined;
          sb.auth.resetPasswordForEmail(targetEmail.trim(), { redirectTo: redirectUrl }).then(function (res) {
            if (res.error) {
              setAuthAlert(translateAuthError(res.error.message));
            } else {
              setAuthAlert('Se o e-mail estiver cadastrado, enviamos um link de recuperação para ' + targetEmail.trim() + '.', true);
            }
          });
        };
        var typedEmail = document.getElementById('loginEmail').value.trim();
        if (typedEmail) {
          sendReset(typedEmail);
        } else {
          openPromptModal({
            title: 'Recuperar senha',
            label: 'Digite o e-mail da sua conta:',
            type: 'email',
            placeholder: 'voce@exemplo.com',
            confirmLabel: 'Enviar link',
            onConfirm: sendReset
          });
        }
      });
    }

    return {
      showAuthScreen: showAuthScreen,
      showAppShell: showAppShell,
      enterLocalMode: enterLocalMode,
      loadCloudSession: loadCloudSession,
      signOutUser: signOutUser,
      openUpdatePasswordModal: openUpdatePasswordModal,
      bindAuthEvents: bindAuthEvents
    };
  };
})(window);
