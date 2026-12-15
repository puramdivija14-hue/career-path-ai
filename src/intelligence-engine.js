(function (global) {
  'use strict';

  const { CAREER_ROLES, DISCOVERY_QUESTIONS, VERIFIED_RESOURCES, RESOURCE_UPDATES_FEED } = global.CareerPath.Catalog;

  function normalizeSkillName(name) {
    return String(name || '').trim().toLowerCase();
  }

  function buildSkillEvidenceMap(profile, trackingEvents = []) {
    const map = {};
    const ensure = (skill) => {
      const key = normalizeSkillName(skill);
      if (!key) return null;
      if (!map[key]) {
        map[key] = {
          skill: skill.trim(),
          selfReported: false,
          projects: [],
          certificates: [],
          hackathons: [],
          internships: [],
          assessmentVerified: false,
          completedMilestones: []
        };
      }
      return map[key];
    };

    (profile.selfReportedSkills || []).forEach((s) => {
      const entry = ensure(s);
      if (entry) entry.selfReported = true;
    });

    (profile.projects || []).forEach((p) => {
      (p.technologies || []).forEach((t) => {
        const entry = ensure(t);
        if (entry) entry.projects.push(p.title || 'Completed Project');
      });
    });

    (profile.certifications || []).forEach((c) => {
      (c.skills || []).forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.certificates.push(c.name || 'Certification');
      });
    });

    (profile.hackathons || []).forEach((h) => {
      (h.skills || []).forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.hackathons.push(h.name || 'Hackathon');
      });
    });

    (profile.internships || []).forEach((i) => {
      (i.skills || []).forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.internships.push(i.role || i.company || 'Internship');
      });
    });

    if (profile.assessmentResults && profile.assessmentResults.taken) {
      (profile.assessmentResults.verifiedSkills || []).forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.assessmentVerified = true;
      });
    }

    (trackingEvents || []).forEach((ev) => {
      (ev.skills || []).forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.completedMilestones.push(ev.title || ev.type);
      });
    });

    // Derive evidence tier and calibrated proficiency (never inflate pure self-claims)
    Object.values(map).forEach((item) => {
      let score = 0;
      let tier = 'self_reported';
      const evidenceSources = [];

      if (item.selfReported) {
        score = 45;
        evidenceSources.push('Self-reported');
      }
      if (item.certificates.length > 0) {
        score = Math.max(score, 58) + Math.min(12, item.certificates.length * 8);
        tier = 'certificate_backed';
        evidenceSources.push(`Certificate (${item.certificates.length})`);
      }
      if (item.projects.length > 0 || item.hackathons.length > 0) {
        const practicalCount = item.projects.length + item.hackathons.length;
        score = Math.max(score, 68) + Math.min(18, practicalCount * 8);
        tier = 'project_demonstrated';
        if (item.projects.length) evidenceSources.push(`Projects (${item.projects.length})`);
        if (item.hackathons.length) evidenceSources.push(`Hackathons (${item.hackathons.length})`);
      }
      if (item.internships.length > 0) {
        score = Math.max(score, 78) + 8;
        tier = 'project_demonstrated';
        evidenceSources.push(`Internship (${item.internships.length})`);
      }
      if (item.completedMilestones.length > 0) {
        score = Math.max(score, 74) + Math.min(14, item.completedMilestones.length * 7);
        if (tier === 'self_reported') tier = 'project_demonstrated';
        evidenceSources.push(`Roadmap Completed (${item.completedMilestones.length})`);
      }
      if (item.assessmentVerified) {
        const assessBoost = Math.round((profile.assessmentResults.scorePct || 75) * 0.15);
        score = Math.max(score, 74) + assessBoost;
        tier = 'assessment_verified';
        evidenceSources.push(`Assessment (${profile.assessmentResults.scorePct || 75}%)`);
      }

      item.proficiencyPct = Math.min(96, score);
      item.evidenceTier = tier;
      item.evidenceNotes = evidenceSources.join(' • ') || 'Mentioned in profile';
      item.estimatedLevel =
        item.proficiencyPct >= 82
          ? 'Strong'
          : item.proficiencyPct >= 68
          ? 'Intermediate'
          : item.evidenceTier === 'self_reported'
          ? 'Unverified'
          : 'Developing';
    });

    return map;
  }

  function analyzePhase1Profile(profile, trackingEvents = []) {
    const evidenceMap = buildSkillEvidenceMap(profile, trackingEvents);
    const verifiedCapabilities = Object.values(evidenceMap).sort((a, b) => b.proficiencyPct - a.proficiencyPct);

    const checks = [
      Boolean(profile.academics.college && profile.academics.branch),
      (profile.selfReportedSkills || []).length >= 3,
      (profile.projects || []).length >= 1,
      (profile.certifications || []).length >= 1 || (profile.hackathons || []).length >= 1,
      profile.careerMode !== 'undecided' || Boolean(profile.preferredDomain),
      Boolean(profile.assessmentResults && profile.assessmentResults.taken)
    ];
    const completeness = Math.round((checks.filter(Boolean).length / checks.length) * 100);

    const missingCriticalInfo = [];
    if ((profile.projects || []).length === 0) missingCriticalInfo.push('Add at least 1 completed project so claimed skills can be treated as demonstrated.');
    if ((profile.certifications || []).length === 0) missingCriticalInfo.push('Add relevant certifications (NPTEL, Coursera, AWS, etc.) if any.');
    if (!profile.assessmentResults || !profile.assessmentResults.taken) missingCriticalInfo.push('Complete Phase 2 Assessment to convert self-reported skills into verified proficiency.');
    if (!profile.academics.branch) missingCriticalInfo.push('Specify degree and branch details.');

    const projectSkillsCount = verifiedCapabilities.filter((c) => c.evidenceTier === 'project_demonstrated' || c.evidenceTier === 'assessment_verified').length;

    return {
      studentSummary: `${profile.academics.name || 'Student'} (${profile.academics.degree || 'Engineering'} – ${profile.academics.branch || 'Branch not specified'}) has ${verifiedCapabilities.length} tracked skills, with ${projectSkillsCount} backed by projects, hackathons, or assessments.`,
      profileCompletenessPct: completeness,
      verifiedCapabilities,
      evidenceBreakdown: {
        projectsCount: (profile.projects || []).length,
        certificationsCount: (profile.certifications || []).length,
        hackathonsCount: (profile.hackathons || []).length,
        internshipsCount: (profile.internships || []).length
      },
      missingCriticalInfo
    };
  }

  function analyzePhase2Discovery(profile) {
    const domainScores = { web: 0, data: 0, ai: 0, security: 0, cloud: 0, systems: 0 };
    const answers = profile.discoveryAnswers || {};
    DISCOVERY_QUESTIONS.forEach((q) => {
      domainScores[q.domain] = Number(answers[q.id] || 3);
    });

    const sortedDomains = Object.entries(domainScores)
      .sort((a, b) => b[1] - a[1])
      .map(([d, score]) => ({ domain: d, score }));

    const topDomains = sortedDomains.filter((d) => d.score >= 4).map((d) => d.domain);
    const activeDomains = topDomains.length ? topDomains : [sortedDomains[0].domain, sortedDomains[1].domain];

    const suggestedDirections = CAREER_ROLES.filter((r) => r.domains.some((d) => activeDomains.includes(d)))
      .slice(0, 4)
      .map((r) => ({
        role: r.role,
        plainDescription: r.plainDescription,
        whyItFits: `Matches your interest in ${r.domains.filter((d) => activeDomains.includes(d)).join(' & ')} work.`
      }));

    const assess = profile.assessmentResults || { taken: false, scorePct: 0, categoryScores: {} };
    return {
      assessmentSummary: assess.taken
        ? `Completed skill & aptitude check with an overall score of ${assess.scorePct}%. Verified: ${(assess.verifiedSkills || []).join(', ') || 'General fundamentals'}.`
        : 'Diagnostic assessment not yet completed. Complete the 6-question check below to verify problem-solving and fundamentals.',
      abilityScores: assess.categoryScores || {},
      dominantDomains: activeDomains,
      suggestedDirections,
      plainLanguageExplanation:
        'CareerPath AI uses plain-language work preferences alongside your verified aptitude so undecided students can explore roles without guessing unfamiliar titles.'
    };
  }

  function generatePhase3Recommendations(profile, trackingEvents = []) {
    const evidenceMap = buildSkillEvidenceMap(profile, trackingEvents);
    const discovery = profile.discoveryAnswers || {};

    const scored = CAREER_ROLES.map((roleDef) => {
      let weightedSkillEarned = 0;
      let weightedSkillTotal = 0;
      const existingRelevantSkills = [];
      const missingSkills = [];

      roleDef.coreSkills.forEach((req) => {
        weightedSkillTotal += req.weight;
        const ev = evidenceMap[normalizeSkillName(req.skill)];
        if (ev) {
          const ratio = Math.min(1, ev.proficiencyPct / req.minTarget);
          weightedSkillEarned += req.weight * ratio;
          if (ev.proficiencyPct >= 55) {
            existingRelevantSkills.push(`${req.skill} (${ev.proficiencyPct}% • ${ev.evidenceTier.replace('_', ' ')})`);
          } else {
            missingSkills.push(`${req.skill} (claimed only — needs project/test proof)`);
          }
        } else {
          missingSkills.push(req.skill);
        }
      });

      const skillMatchPct = (weightedSkillEarned / weightedSkillTotal) * 100;

      // Interest alignment from discovery sliders + explicit preference
      const domainValues = roleDef.domains.map((d) => {
        const matchQ = DISCOVERY_QUESTIONS.find((q) => q.domain === d);
        return matchQ ? Number(discovery[matchQ.id] || 3) : 3;
      });
      const avgInterest = domainValues.reduce((a, b) => a + b, 0) / domainValues.length;
      let interestScore = (avgInterest / 5) * 100;

      if (profile.careerMode === 'known_role' && normalizeSkillName(profile.preferredRole) === normalizeSkillName(roleDef.role)) {
        interestScore = Math.min(100, interestScore + 25);
      } else if (profile.preferredDomain && roleDef.domains.some((d) => normalizeSkillName(profile.preferredDomain).includes(d))) {
        interestScore = Math.min(100, interestScore + 12);
      }

      const practicalBonus = Math.min(12, (profile.projects || []).length * 4 + (profile.hackathons || []).length * 2 + (profile.internships || []).length * 5);
      const totalScore = Math.round(Math.min(98, skillMatchPct * 0.62 + interestScore * 0.28 + practicalBonus));

      const alignmentLabel =
        totalScore >= 78 ? 'Strong Alignment' : totalScore >= 58 ? 'High Potential Match' : 'Exploratory Option';

      const crossBranch =
        profile.academics.branch && !roleDef.typicalBranches.some((b) => normalizeSkillName(b) === normalizeSkillName(profile.academics.branch))
          ? `Recommended across branch boundaries — your ${profile.academics.branch} background does not restrict this path.`
          : '';

      return {
        role: roleDef.role,
        suitabilityScore: totalScore,
        alignmentLabel,
        whyItMatches: `${roleDef.plainDescription} ${existingRelevantSkills.length ? `Backed by ${existingRelevantSkills.length} relevant skills.` : 'Matches your stated work preferences.'} ${crossBranch}`.trim(),
        existingRelevantSkills,
        missingSkills,
        careerRequirements: roleDef.coreSkills.map((c) => `${c.skill} (${c.level})`),
        futureLearningDirection: missingSkills.slice(0, 4).join(', ') || 'Production-scale architecture & system polish',
        projectSuggestions: roleDef.projectIdeas
      };
    });

    scored.sort((a, b) => b.suitabilityScore - a.suitabilityScore);

    return {
      crossBranchNote:
        'Recommendations evaluate demonstrated skills, completed projects, hackathons, and interests — never restricted solely by your degree branch.',
      recommendations: scored.slice(0, 5).map((item, idx) => ({ rank: idx + 1, ...item }))
    };
  }

  function generatePhase4SkillGap(profile, targetRoleName, trackingEvents = []) {
    const roleDef = CAREER_ROLES.find((r) => normalizeSkillName(r.role) === normalizeSkillName(targetRoleName)) || CAREER_ROLES[0];
    const evidenceMap = buildSkillEvidenceMap(profile, trackingEvents);

    const skippedBeginnerTopics = [];
    const uncertaintyNotes = [];
    const skills = [];

    roleDef.coreSkills.forEach((req) => {
      const ev = evidenceMap[normalizeSkillName(req.skill)];
      let proficiencyPct = 0;
      let status = 'Not yet learned';
      let confidenceSource = 'No evidence found in profile or assessments';
      let priority = req.weight >= 1.15 ? 'Critical' : 'High';
      let reason = `Required for ${roleDef.role} (${req.level}).`;

      if (ev) {
        proficiencyPct = ev.proficiencyPct;
        confidenceSource = ev.evidenceNotes;

        if (ev.evidenceTier === 'self_reported') {
          status = 'Needs improvement';
          reason = `Self-reported only (${proficiencyPct}% estimated). Needs a project or assessment score before treating as strong.`;
          uncertaintyNotes.push(`${req.skill}: listed as self-reported without project or assessment verification.`);
        } else if (proficiencyPct >= req.minTarget + 5 || (ev.evidenceTier === 'assessment_verified' && proficiencyPct >= req.minTarget)) {
          status = 'Already demonstrated';
          priority = 'Skipped';
          reason = `Verified via ${ev.evidenceNotes}. Beginner/core learning skipped.`;
          skippedBeginnerTopics.push(req.skill);
        } else if (proficiencyPct >= req.minTarget - 6) {
          status = 'Strong';
          priority = 'Medium';
          reason = `Solid practical foundation via ${ev.evidenceNotes}; focus only on advanced edge cases.`;
          if (req.level === 'Foundation') skippedBeginnerTopics.push(req.skill);
        } else {
          status = 'Intermediate';
          priority = req.weight >= 1.1 ? 'High' : 'Medium';
          reason = `Partial evidence (${ev.evidenceNotes}); push towards target ${req.minTarget}% with applied work.`;
        }
      } else {
        status = 'Not yet learned';
        proficiencyPct = 10;
        priority = req.weight >= 1.15 ? 'Critical' : req.weight >= 0.9 ? 'High' : 'Medium';
        reason = `Missing core competency for ${roleDef.role} (${req.level}).`;
      }

      skills.push({
        skill: req.skill,
        level: req.level,
        targetPct: req.minTarget,
        status,
        proficiencyPct,
        confidenceSource,
        priority,
        reason
      });
    });

    const readiness = Math.round(
      skills.reduce((sum, s) => sum + Math.min(1, s.proficiencyPct / s.targetPct), 0) / Math.max(1, skills.length) * 100
    );

    const priorityRank = { Critical: 0, High: 1, Medium: 2, Skipped: 3 };
    skills.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || a.proficiencyPct - b.proficiencyPct);

    return {
      targetRole: roleDef.role,
      overallReadinessPct: readiness,
      skippedBeginnerTopics: [...new Set(skippedBeginnerTopics)],
      uncertaintyNotes,
      priorityOrder: skills.filter((s) => s.priority !== 'Skipped').map((s) => s.skill),
      skills
    };
  }

  function generatePhase5Roadmap(profile, targetRoleName, trackingEvents = [], completedMilestoneIds = []) {
    const gapReport = generatePhase4SkillGap(profile, targetRoleName, trackingEvents);
    const levelOrder = ['Foundation', 'Intermediate', 'Advanced', 'Industry Application'];

    const skippedLevels = [];
    levelOrder.forEach((lvl) => {
      const itemsAtLevel = gapReport.skills.filter((s) => s.level === lvl);
      if (itemsAtLevel.length > 0 && itemsAtLevel.every((s) => s.status === 'Already demonstrated' || s.status === 'Strong')) {
        skippedLevels.push(`${lvl} (${itemsAtLevel.map((s) => s.skill).join(', ')})`);
      }
    });

    const missingSkills = gapReport.skills.filter((s) => s.status !== 'Already demonstrated' && s.priority !== 'Skipped');

    const milestones = missingSkills.map((s, idx) => {
      const id = `ms-${normalizeSkillName(gapReport.targetRole).replace(/[^a-z0-9]+/g, '-')}-${normalizeSkillName(s.skill).replace(/[^a-z0-9]+/g, '-')}`;
      const nextSkill = missingSkills[idx + 1] ? missingSkills[idx + 1].skill : `End-to-End ${gapReport.targetRole} Capstone Deployment`;
      const resources = VERIFIED_RESOURCES[s.skill] || [`Official ${s.skill} Documentation & Reference Guides`];

      return {
        id,
        completed: completedMilestoneIds.includes(id),
        level: s.level,
        skillToLearn: s.skill,
        whyRequired: s.reason,
        currentProficiency: `${s.proficiencyPct}% (${s.status})`,
        targetProficiency: `${s.targetPct}% (Industry-ready)`,
        resources,
        practicalExercises: [
          `Build a focused ${s.skill} sandbox solving a realistic ${gapReport.targetRole} sub-problem`,
          `Write automated validation/test cases verifying edge-case behaviour in ${s.skill}`
        ],
        miniProject: `Implement a verifiable ${s.skill} module integrated into a public GitHub repository with README & benchmarks.`,
        completionCriteria: `Repository pushed with clean code, tests passing, and ability to explain design trade-offs in a mock interview.`,
        assessmentQuestions: [
          `What is the main failure mode or bottleneck when applying ${s.skill} in production?`,
          `How would you evaluate or benchmark your ${s.skill} implementation against alternatives?`
        ],
        nextMilestone: nextSkill
      };
    });

    // Relevant resource update alerts
    const missingNames = new Set(missingSkills.map((m) => normalizeSkillName(m.skill)));
    const resourceUpdateAlerts = RESOURCE_UPDATES_FEED.filter((u) =>
      u.skills.some((sk) => missingNames.has(normalizeSkillName(sk)) || normalizeSkillName(sk) === normalizeSkillName(gapReport.targetRole))
    );

    return {
      targetRole: gapReport.targetRole,
      skippedLevels,
      milestones,
      resourceUpdateAlerts: resourceUpdateAlerts.length ? resourceUpdateAlerts : RESOURCE_UPDATES_FEED.slice(0, 2)
    };
  }

  function analyzePhase6Project({ title, description, githubUrl, codeSnippet }, profile) {
    const text = `${title || ''}\n${description || ''}\n${codeSnippet || ''}`;
    const hasCode = Boolean(codeSnippet && codeSnippet.trim().length > 15);
    const hasDesc = Boolean(description && description.trim().length > 10);

    const techCatalog = ['Python', 'React', 'JavaScript', 'TypeScript', 'Node.js', 'SQL', 'MongoDB', 'FastAPI', 'Flask', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'Docker', 'HTML', 'CSS', 'OpenAI', 'Gemini', 'fetch', 'axios'];
    const identifiedTechnologies = techCatalog.filter((t) => new RegExp(`\\b${t.replace('.', '\\.')}\\b`, 'i').test(text));

    const verifiedIssues = [];
    const needsManualCheck = [];

    if (hasCode) {
      if (/(api_key|apikey|secret|password|token)\s*[:=]\s*['"][^'"]{6,}['"]/i.test(codeSnippet)) {
        verifiedIssues.push('Verified in snippet: Possible hardcoded API key or credential literal — move secrets to environment variables.');
      }
      if (/fetch\(|requests\.(get|post)|axios\.|open\(/i.test(codeSnippet) && !/try\s*[:{]|except\b|catch\s*\(/i.test(codeSnippet)) {
        verifiedIssues.push('Verified in snippet: Network or file I/O call detected without visible try/catch or error handling.');
      }
      if (/SELECT\s+.*(\+|\$\{|%s|f['"])/i.test(codeSnippet)) {
        verifiedIssues.push('Verified in snippet: Dynamic string interpolation in SQL query — verify parameterised queries are used to prevent SQL injection.');
      }
      if (/console\.log\(|print\(/i.test(codeSnippet)) {
        verifiedIssues.push('Verified in snippet: Debug print/console.log statements present — replace with structured logging for production.');
      }
      if (verifiedIssues.length === 0) {
        verifiedIssues.push('No obvious secret leaks or missing error blocks detected in the pasted snippet itself.');
      }
    } else {
      verifiedIssues.push('No source code snippet was pasted — static code inspection was not performed.');
    }

    if (githubUrl && !hasCode) {
      needsManualCheck.push(`External repository (${githubUrl}) was not fetched directly; paste key files or README to verify implementation details.`);
    }
    if (!/test|pytest|jest|vitest|unittest/i.test(text)) {
      needsManualCheck.push('Automated tests were not mentioned or shown — check whether unit/integration tests exist.');
    }
    if (!/readme|documentation|swagger|openapi/i.test(text)) {
      needsManualCheck.push('Verify that README setup instructions, architecture diagram, and sample outputs are documented.');
    }

    const improvements = [
      'Add explicit input validation and graceful error messages for invalid user inputs or API timeouts.',
      'Include performance/accuracy benchmarks and clear setup commands in README.md.',
      'Containerise with a minimal Dockerfile so recruiters can reproduce the project reliably.'
    ];

    const recommendedFeatures = [
      `Align next iteration with your target role (${profile.preferredRole || 'Software / AI Engineering'}): add telemetry, automated tests, and live evaluation metrics.`,
      'Add visual output / dashboard trend view or API contract documentation (OpenAPI/Swagger).'
    ];

    return {
      projectPurpose: hasDesc ? description.trim() : `Project "${title || 'Untitled Project'}" submitted for technical review.`,
      identifiedTechnologies: identifiedTechnologies.length ? identifiedTechnologies : ['Not explicitly detected in provided text'],
      architectureSummary: hasCode
        ? 'Analyzed directly from your submitted code snippet and description.'
        : 'Based only on your project description (full architecture requires inspecting source files).',
      verifiedIssues,
      needsManualCheck,
      improvements,
      recommendedFeatures,
      industryRelevance: `Strengthens portfolio evidence when paired with tests, clean secret management, and clear problem-impact metrics for ${profile.preferredRole || 'engineering'} interviews.`
    };
  }

  function generatePhase7ResumeAndJDMatch(profile, jdText) {
    const missingInfo = [];
    if (!profile.academics.name) missingInfo.push('Full Name');
    if (!profile.academics.college) missingInfo.push('College / University');
    if ((profile.projects || []).length < 2) missingInfo.push('At least 2 detailed projects with problem, stack, and measurable impact');
    if (!(profile.projects || []).some((p) => p.githubUrl)) missingInfo.push('GitHub repository links for projects');

    const jd = (jdText || '').trim();
    let jdMatchReport = null;
    if (jd) {
      const evidenceMap = buildSkillEvidenceMap(profile);
      const { ALL_SKILLS } = global.CareerPath.Catalog;
      const requiredFromJD = ALL_SKILLS.filter((sk) => new RegExp(`\\b${sk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(jd));
      const matched = [];
      const missingFromJD = [];
      requiredFromJD.forEach((sk) => {
        const ev = evidenceMap[normalizeSkillName(sk)];
        if (ev && ev.proficiencyPct >= 50) matched.push(`${sk} (${ev.evidenceTier.replace('_', ' ')})`);
        else missingFromJD.push(sk);
      });
      const matchPct = requiredFromJD.length ? Math.round((matched.length / requiredFromJD.length) * 100) : 0;
      jdMatchReport = {
        detectedKeywords: requiredFromJD,
        matchedSkills: matched,
        missingSkills: missingFromJD,
        matchPct,
        note: requiredFromJD.length
          ? 'Matched strictly against your verified/recorded profile without inventing experience.'
          : 'Paste a job description mentioning specific technical skills to compute keyword alignment.'
      };
    }

    return {
      resumeData: {
        header: {
          name: profile.academics.name || '[Your Name]',
          education: `${profile.academics.degree || 'B.Tech'} in ${profile.academics.branch || 'CSE'} — ${profile.academics.college || '[College]'}`,
          meta: [profile.academics.yearSemester, profile.academics.cgpa ? `CGPA: ${profile.academics.cgpa}` : ''].filter(Boolean).join(' • ')
        },
        skills: profile.selfReportedSkills || [],
        projects: profile.projects || [],
        certifications: profile.certifications || [],
        hackathons: profile.hackathons || [],
        internships: profile.internships || []
      },
      missingInfo,
      jdMatchReport
    };
  }

  function generateMockInterviewQuestions(roleName, type) {
    const role = roleName || 'AI Engineer';
    const bank = {
      Technical: [
        `Walk me through one project on your profile and explain the hardest technical bottleneck you solved.`,
        `For a ${role} role, how do you validate that your solution works reliably on edge-case inputs?`,
        `Compare two technologies from your own stack (e.g., SQL vs NoSQL, or traditional ML vs LLMs) and when you would avoid each.`
      ],
      Coding: [
        `Given an array of integers and a target sum, how do you find two indices in O(n) time, and what happens with duplicates?`,
        `How would you design an LRU Cache or rate limiter with O(1) average lookup and eviction?`,
        `Write or explain a function that safely retries a failing API call with exponential backoff and a max retry cap.`
      ],
      HR: [
        `Tell me about a time in a hackathon or team project where priorities changed mid-way. How did you adapt?`,
        `Why are you targeting ${role}, and what gap are you actively working on right now?`,
        `Describe a technical mistake you made in a project and what process change prevented it from happening again.`
      ]
    };
    return bank[type] || bank.Technical;
  }

  function evaluateMockInterviewAnswer(question, answer) {
    const text = (answer || '').trim();
    const words = text.split(/\s+/).filter(Boolean).length;
    const hasConcreteDetail = /because|therefore|latency|complexity|O\(|accuracy|metric|database|api|test|trade-off|result|built|implemented/i.test(text);
    const hasStructure = words >= 35;

    let score = 4;
    if (words >= 20) score += 2;
    if (hasStructure) score += 2;
    if (hasConcreteDetail) score += 2;
    score = Math.min(10, score);

    const feedback = [];
    if (words < 20) feedback.push('Too brief: expand with context, action taken, and measurable outcome.');
    else feedback.push(`Good response length (${words} words).`);

    if (hasConcreteDetail) feedback.push('Strong use of concrete technical reasoning or metrics.');
    else feedback.push('Add specific technical mechanisms, complexity/latency numbers, or project evidence.');

    return {
      scoreOutOf10: score,
      feedback: feedback.join(' '),
      followUpQuestion:
        score >= 8
          ? 'Strong answer. Follow-up: If traffic or dataset size grew 100x, what part of your design would break first?'
          : 'Follow-up: Can you give one concrete example from your own project or coursework to back up your answer?'
    };
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.Engine = {
    buildSkillEvidenceMap,
    analyzePhase1Profile,
    analyzePhase2Discovery,
    generatePhase3Recommendations,
    generatePhase4SkillGap,
    generatePhase5Roadmap,
    analyzePhase6Project,
    generatePhase7ResumeAndJDMatch,
    generateMockInterviewQuestions,
    evaluateMockInterviewAnswer
  };
})(window);
