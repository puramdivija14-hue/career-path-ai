(function (global) {
  'use strict';

  const { createSampleStudentProfile, createEmptyStudentProfile } = global.CareerPath.Catalog;
  const { createDefaultState, hydrateState, escapeHtml } = global.CareerPath.State;
  const { generatePhase3Recommendations, generatePhase4SkillGap, generatePhase5Roadmap } = global.CareerPath.Engine;
  const { renderPhase1, renderPhase2, renderPhase3, renderPhase4 } = global.CareerPath.UIPhases1to4;
  const { renderPhase5, renderPhase6, renderPhase7, renderPhase8 } = global.CareerPath.UIPhases5to8;
  const { runTask } = global.CareerPath.LLMCore;
  const Auth = global.CareerPath.Auth;

  const PHASES = [
    { id: 'phase1', num: '01', label: 'Student Profile', render: renderPhase1 },
    { id: 'phase2', num: '02', label: 'Assessment & Discovery', render: renderPhase2 },
    { id: 'phase3', num: '03', label: 'Career Match', render: renderPhase3 },
    { id: 'phase4', num: '04', label: 'Skill Gap Analysis', render: renderPhase4 },
    { id: 'phase5', num: '05', label: 'Dynamic Roadmap', render: renderPhase5 },
    { id: 'phase6', num: '06', label: 'AI Mentor & Review', render: renderPhase6 },
    { id: 'phase7', num: '07', label: 'Placement Centre', render: renderPhase7 },
    { id: 'phase8', num: '08', label: 'Continuous Tracking', render: renderPhase8 }
  ];

  let currentUser = null;
  let state = createDefaultState();
  let toastTimeout = null;
  let saveTimer = null;

  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.add('toast-show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => el.classList.remove('toast-show'), 3200);
  }

  function persistCurrentUserState() {
    if (!currentUser) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      Auth.saveUserState(currentUser.id, state);
    }, 150);
  }

  function logTrackingEvent(type, title, skills = []) {
    state.trackingEvents.push({
      id: 'ev-' + Date.now(),
      date: new Date().toISOString().slice(0, 10),
      type,
      title,
      skills,
      targetRole: state.selectedTargetRole
    });
  }

  function buildGroundedMentorReply(question) {
    const q = question.toLowerCase();
    const gap = generatePhase4SkillGap(state.profile, state.selectedTargetRole, state.trackingEvents);
    const recs = generatePhase3Recommendations(state.profile, state.trackingEvents);
    const roadmap = generatePhase5Roadmap(state.profile, state.selectedTargetRole, state.trackingEvents, state.completedMilestones);

    if (q.includes('compare') || q.includes('career') || q.includes('role')) {
      const top2 = recs.recommendations.slice(0, 2);
      return top2
        .map((r) => `${r.role} (${r.suitabilityScore}% match): Fits via ${r.existingRelevantSkills.slice(0, 3).join(', ') || 'your interests'}. Missing: ${r.missingSkills.slice(0, 3).join(', ')}.`)
        .join('\n\n');
    }

    if (q.includes('next') || q.includes('learn') || q.includes('roadmap') || q.includes('build')) {
      const next = roadmap.milestones.find((m) => !m.completed);
      if (!next) return `You have completed all core milestones for ${gap.targetRole}. Focus on mock interviews and deploying an end-to-end capstone.`;
      return `For ${gap.targetRole} (currently ${gap.overallReadinessPct}% ready), skip ${gap.skippedBeginnerTopics.join(', ') || 'nothing yet'} since you already demonstrated them. Focus next on ${next.skillToLearn}: ${next.miniProject}`;
    }

    return `Based on your ${state.profile.academics.branch} profile targeting ${gap.targetRole} (${gap.overallReadinessPct}% ready), your priority missing skills are: ${gap.priorityOrder.slice(0, 4).join(', ') || 'none'}. Ask me to compare roles, suggest a project, or inspect code on the right.`;
  }

  async function askMentor(question) {
    render();
    const result = await runTask({
      taskName: 'phase6_career_mentor_chat',
      studentContext: {
        profile: state.profile,
        targetRole: state.selectedTargetRole,
        trackingEvents: state.trackingEvents.slice(-5)
      },
      extraPayload: { question },
      llmConfig: state.llmConfig,
      expectJson: false,
      fallbackFn: () => buildGroundedMentorReply(question)
    });
    state.mentorChat.push({ role: 'assistant', text: typeof result.data === 'string' ? result.data : JSON.stringify(result.data) });
    if (result.warning) showToast(`Used local engine: ${result.warning}`);
    commit();
  }

  async function runLiveAITask(taskName, extraPayload, fallbackData) {
    const res = await runTask({
      taskName,
      studentContext: { profile: state.profile, targetRole: state.selectedTargetRole },
      extraPayload,
      llmConfig: state.llmConfig,
      expectJson: true,
      fallbackFn: () => fallbackData
    });
    if (res.warning) {
      showToast(`Live LLM fallback (${res.warning})`);
    } else {
      showToast(`Completed via ${res.source}`);
    }
  }

  function commit(toastMessage) {
    persistCurrentUserState();
    render();
    if (toastMessage) showToast(toastMessage);
  }

  function renderNav() {
    const nav = document.getElementById('phase-nav');
    nav.innerHTML = PHASES.map(
      (ph) => `
      <button class="nav-item ${state.activePhase === ph.id ? 'nav-active' : ''}" data-phase="${ph.id}">
        <span class="nav-num">${ph.num}</span>
        <span>${escapeHtml(ph.label)}</span>
      </button>`
    ).join('');

    nav.querySelectorAll('[data-phase]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activePhase = btn.getAttribute('data-phase');
        commit();
      });
    });
  }

  function renderTopBar() {
    const pill = document.getElementById('active-student-badge');
    const authPill = document.getElementById('auth-user-pill');
    const modeLabel = state.llmConfig.mode === 'live' && state.llmConfig.apiKey
      ? `Live LLM (${state.llmConfig.provider})`
      : 'Local Evidence Engine';
    pill.textContent = `${state.profile.academics.name || currentUser?.name || 'Student'} • ${state.selectedTargetRole} • ${modeLabel}`;
    if (authPill && currentUser) {
      authPill.textContent = `${currentUser.name} (${currentUser.email})`;
    }
  }

  function render() {
    if (!currentUser) return;
    renderNav();
    renderTopBar();
    const main = document.getElementById('main-content');
    const current = PHASES.find((p) => p.id === state.activePhase) || PHASES[0];
    current.render(main, state, {
      commit,
      logTrackingEvent,
      askMentor,
      runLiveAITask
    });
  }

  async function enterAuthenticatedApp(user) {
    currentUser = user;
    const saved = await Auth.loadUserState(user.id);
    state = hydrateState(saved, user);
    document.getElementById('auth-gate').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    render();
  }

  function showAuthGate() {
    currentUser = null;
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('auth-gate').classList.remove('hidden');
  }

  function bindAuthControls() {
    const authError = document.getElementById('auth-error');
    const loginTab = document.getElementById('tab-login');
    const regTab = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    const modeNote = document.getElementById('auth-storage-note');

    modeNote.textContent = Auth.isServerMode()
      ? 'Connected to local CareerPath AI server (PBKDF2-SHA256 + HttpOnly session cookie).'
      : 'Running in offline file mode (local browser storage authentication).';

    function setError(msg) {
      authError.textContent = msg || '';
      authError.classList.toggle('hidden', !msg);
    }

    loginTab.addEventListener('click', () => {
      loginTab.classList.add('auth-tab-active');
      regTab.classList.remove('auth-tab-active');
      loginForm.classList.remove('hidden');
      regForm.classList.add('hidden');
      setError('');
    });

    regTab.addEventListener('click', () => {
      regTab.classList.add('auth-tab-active');
      loginTab.classList.remove('auth-tab-active');
      regForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
      setError('');
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('');
      try {
        const user = await Auth.login({
          email: document.getElementById('login-email').value,
          password: document.getElementById('login-password').value
        });
        await enterAuthenticatedApp(user);
        showToast(`Signed in as ${user.name}.`);
      } catch (err) {
        setError(err.message);
      }
    });

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('');
      const pw = document.getElementById('reg-password').value;
      const confirm = document.getElementById('reg-confirm').value;
      if (pw !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      try {
        const user = await Auth.register({
          name: document.getElementById('reg-name').value,
          email: document.getElementById('reg-email').value,
          password: pw
        });
        await enterAuthenticatedApp(user);
        showToast(`Account created for ${user.name}.`);
      } catch (err) {
        setError(err.message);
      }
    });

    document.getElementById('demo-login-btn').addEventListener('click', async () => {
      setError('');
      try {
        const user = await Auth.login({
          email: 'aarav@careerpath.edu',
          password: 'Demo@1234'
        });
        await enterAuthenticatedApp(user);
        showToast('Signed in with CSE (AI & ML) demo student account.');
      } catch (err) {
        setError(err.message);
      }
    });

    document.getElementById('logout-btn').addEventListener('click', async () => {
      await Auth.logout();
      showAuthGate();
      showToast('Signed out.');
    });
  }

  function bindGlobalControls() {
    document.getElementById('load-sample-btn').addEventListener('click', () => {
      state.profile = createSampleStudentProfile();
      state.selectedTargetRole = 'AI Engineer';
      state.completedMilestones = [];
      commit('Loaded CSE (AI & ML) sample student profile.');
    });

    document.getElementById('reset-profile-btn').addEventListener('click', () => {
      state.profile = createEmptyStudentProfile();
      if (currentUser && currentUser.name) state.profile.academics.name = currentUser.name;
      state.completedMilestones = [];
      state.trackingEvents = [];
      state.activePhase = 'phase1';
      commit('Started fresh blank student profile.');
    });

    document.getElementById('export-json-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'careerpath-ai-profile.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Exported profile & tracking JSON.');
    });

    const modal = document.getElementById('llm-modal');
    document.getElementById('open-llm-settings-btn').addEventListener('click', () => {
      document.getElementById('llm-mode').value = state.llmConfig.mode;
      document.getElementById('llm-provider').value = state.llmConfig.provider;
      document.getElementById('llm-model').value = state.llmConfig.model;
      document.getElementById('llm-apikey').value = state.llmConfig.apiKey;
      modal.classList.add('modal-open');
    });

    document.getElementById('close-llm-modal').addEventListener('click', () => modal.classList.remove('modal-open'));
    document.getElementById('save-llm-settings').addEventListener('click', () => {
      state.llmConfig = {
        mode: document.getElementById('llm-mode').value,
        provider: document.getElementById('llm-provider').value,
        model: document.getElementById('llm-model').value.trim() || 'gemini-2.5-flash',
        apiKey: document.getElementById('llm-apikey').value.trim()
      };
      modal.classList.remove('modal-open');
      commit('Saved LLM engine configuration.');
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    bindAuthControls();
    bindGlobalControls();
    const existing = await Auth.getCurrentUser();
    if (existing) {
      await enterAuthenticatedApp(existing);
    } else {
      showAuthGate();
    }
  });
})(window);
