(function (global) {
  'use strict';

  const STORAGE_KEY = 'careerpath_ai_state_v1';
  const { createSampleStudentProfile, createEmptyStudentProfile } = global.CareerPath.Catalog;

  function createDefaultState(user) {
    const isDemo = user && user.id === 'usr_demo_aarav';
    const profile = isDemo ? createSampleStudentProfile() : createEmptyStudentProfile();
    if (!isDemo && user && user.name) {
      profile.academics.name = user.name;
    }

    return {
      activePhase: 'phase1',
      profile,
      llmConfig: {
        mode: 'local', // 'local' | 'live'
        provider: 'gemini',
        apiKey: '',
        model: 'gemini-2.5-flash'
      },
      selectedTargetRole: isDemo ? 'AI Engineer' : 'Software Engineer',
      completedMilestones: [],
      mentorChat: [
        {
          role: 'assistant',
          text: 'Welcome to CareerPath AI. Complete or load your student profile—ask me to compare career roles, review a project, explain a technical concept, or adjust your roadmap without repeating basics you have already demonstrated.'
        }
      ],
      projectReviewInput: {
        title: 'Weather Forecasting CLI & API',
        githubUrl: '',
        description: 'Fetches live weather forecast data and prints temperature summary.',
        codeSnippet: `const API_KEY = "sk-demo-123456789";\nasync function getWeather(city) {\n  const res = await fetch("https://api.example.com/weather?q=" + city + "&key=" + API_KEY);\n  const data = await res.json();\n  console.log(data);\n}`
      },
      lastProjectReview: null,
      placement: {
        jdText: '',
        companyTrack: 'AI / ML Engineering Track',
        checkedItems: {},
        interviewType: 'Technical',
        interviewQuestionIdx: 0,
        interviewAnswer: '',
        lastInterviewFeedback: null
      },
      trackingEvents: isDemo
        ? [
            {
              id: 'ev-init',
              date: '2026-12-01',
              type: 'Profile Initialised',
              title: 'Initialised CSE (AI & ML) profile with 2 projects, 2 certs, 2 hackathons',
              skills: ['Python', 'SQL', 'Machine Learning', 'React'],
              targetRole: 'AI Engineer'
            }
          ]
        : []
    };
  }

  function hydrateState(parsed, user) {
    const base = createDefaultState(user);
    if (!parsed) return base;
    return {
      ...base,
      ...parsed,
      profile: { ...createEmptyStudentProfile(), ...(parsed.profile || {}) },
      llmConfig: { ...base.llmConfig, ...(parsed.llmConfig || {}) },
      placement: { ...base.placement, ...(parsed.placement || {}) }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return hydrateState(JSON.parse(raw));
    } catch (_) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota errors gracefully
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.State = {
    STORAGE_KEY,
    createDefaultState,
    hydrateState,
    loadState,
    saveState,
    escapeHtml
  };
})(window);
