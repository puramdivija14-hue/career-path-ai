(function (global) {
  'use strict';

  const { SKILL_GROUPS, CAREER_ROLES, DISCOVERY_QUESTIONS, ASSESSMENT_BANK } = global.CareerPath.Catalog;
  const {
    analyzePhase1Profile,
    analyzePhase2Discovery,
    generatePhase3Recommendations,
    generatePhase4SkillGap
  } = global.CareerPath.Engine;
  const { escapeHtml } = global.CareerPath.State;

  function tierBadge(tier) {
    const labels = {
      assessment_verified: ['Assessment Verified', 'badge-verified'],
      project_demonstrated: ['Project Demonstrated', 'badge-project'],
      certificate_backed: ['Certificate Backed', 'badge-cert'],
      self_reported: ['Self-Reported', 'badge-self']
    };
    const [text, cls] = labels[tier] || ['Self-Reported', 'badge-self'];
    return `<span class="badge ${cls}">${text}</span>`;
  }

  function statusBadge(status) {
    const map = {
      'Already demonstrated': 'badge-verified',
      Strong: 'badge-project',
      Intermediate: 'badge-cert',
      'Needs improvement': 'badge-warn',
      'Not yet learned': 'badge-danger'
    };
    return `<span class="badge ${map[status] || 'badge-self'}">${escapeHtml(status)}</span>`;
  }

  function renderPhase1(container, state, actions) {
    const p = state.profile;
    const analysis = analyzePhase1Profile(p, state.trackingEvents);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 01 • Student Achievement Profile</span>
          <h2>Detailed Engineering Student Profile</h2>
          <p class="muted">Captures academics, skills, completed projects, hackathons, certifications, and goals—distinguishing claimed skills from demonstrated evidence.</p>
        </div>
        <div class="stat-pill">
          <strong>${analysis.profileCompletenessPct}%</strong>
          <span>Profile Completeness</span>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>A. Academic Details</h3>
          <div class="form-grid">
            <label>Student Name
              <input type="text" id="p1-name" value="${escapeHtml(p.academics.name)}" placeholder="e.g., Aarav Sharma">
            </label>
            <label>College / University
              <input type="text" id="p1-college" value="${escapeHtml(p.academics.college)}" placeholder="College name">
            </label>
            <label>Degree
              <input type="text" id="p1-degree" value="${escapeHtml(p.academics.degree)}" placeholder="B.Tech / B.E.">
            </label>
            <label>Branch
              <select id="p1-branch">
                ${['CSE', 'CSE (AI & ML)', 'CSE (Data Science)', 'IT', 'Cybersecurity', 'ECE', 'Other']
                  .map((b) => `<option value="${escapeHtml(b)}" ${p.academics.branch === b ? 'selected' : ''}>${escapeHtml(b)}</option>`)
                  .join('')}
              </select>
            </label>
            <label>Year & Semester
              <input type="text" id="p1-year" value="${escapeHtml(p.academics.yearSemester)}" placeholder="e.g., 3rd Year / 6th Sem">
            </label>
            <label>CGPA & Backlogs
              <div class="inline-inputs">
                <input type="text" id="p1-cgpa" value="${escapeHtml(p.academics.cgpa)}" placeholder="CGPA">
                <input type="text" id="p1-backlogs" value="${escapeHtml(p.academics.backlogs)}" placeholder="Backlogs">
              </div>
            </label>
          </div>
          <label class="mt-sm">Subjects Studied & Interests
            <input type="text" id="p1-subjects" value="${escapeHtml(p.academics.subjects)}" placeholder="DSA, DBMS, OS, Machine Learning...">
          </label>
          <div class="actions-row mt-sm">
            <button class="btn btn-primary" id="p1-save-academics">Save Academic & Career Intent</button>
          </div>
        </section>

        <section class="card">
          <h3>E. Future Career Intent</h3>
          <p class="muted small">You do not have to pick a rigid job title upfront.</p>
          <label>Preference Mode
            <select id="p1-career-mode">
              <option value="known_role" ${p.careerMode === 'known_role' ? 'selected' : ''}>I already know my preferred job role</option>
              <option value="known_domain" ${p.careerMode === 'known_domain' ? 'selected' : ''}>I know my preferred domain, not the exact title</option>
              <option value="undecided" ${p.careerMode === 'undecided' ? 'selected' : ''}>I am confused and need career guidance</option>
            </select>
          </label>
          <div class="form-grid mt-sm">
            <label>Preferred Role (if known)
              <select id="p1-preferred-role">
                <option value="">-- Not decided yet --</option>
                ${CAREER_ROLES.map((r) => `<option value="${escapeHtml(r.role)}" ${p.preferredRole === r.role ? 'selected' : ''}>${escapeHtml(r.role)}</option>`).join('')}
              </select>
            </label>
            <label>Preferred Technical Domain
              <input type="text" id="p1-preferred-domain" value="${escapeHtml(p.preferredDomain)}" placeholder="e.g., AI & LLMs, Web, Data, Cloud">
            </label>
          </div>

          <div class="summary-box mt-md">
            <strong>Capability Summary:</strong> ${escapeHtml(analysis.studentSummary)}
            ${analysis.missingCriticalInfo.length ? `<ul class="warn-list mt-xs">${analysis.missingCriticalInfo.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>` : ''}
          </div>
        </section>
      </div>

      <section class="card mt-md">
        <h3>B. Technical Skills (Toggle Your Known Skills)</h3>
        <p class="muted small">Claimed skills start as <em>Self-Reported</em> until backed by projects, certificates, or assessments.</p>
        <div class="skill-groups">
          ${Object.entries(SKILL_GROUPS)
            .map(
              ([grp, skills]) => `
            <div class="skill-group-box">
              <div class="group-title">${escapeHtml(grp)}</div>
              <div class="chip-wrap">
                ${skills
                  .map((sk) => {
                    const active = (p.selfReportedSkills || []).includes(sk);
                    return `<button type="button" class="chip ${active ? 'chip-active' : ''}" data-toggle-skill="${escapeHtml(sk)}">${escapeHtml(sk)}</button>`;
                  })
                  .join('')}
              </div>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <div class="grid-2 mt-md">
        <section class="card">
          <h3>C. Completed Projects & GitHub Work (${p.projects.length})</h3>
          <div class="list-stack">
            ${
              p.projects.length
                ? p.projects
                    .map(
                      (proj) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${escapeHtml(proj.title)}</strong>
                  <button class="btn-icon" data-del-project="${escapeHtml(proj.id)}" title="Remove project">✕</button>
                </div>
                <p class="small muted">${escapeHtml(proj.problem)}</p>
                <p class="small"><strong>Contribution:</strong> ${escapeHtml(proj.contribution)}</p>
                <div class="chip-wrap mt-xs">${(proj.technologies || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}</div>
              </div>`
                    )
                    .join('')
                : '<p class="muted small">No projects added yet.</p>'
            }
          </div>
          <div class="divider"></div>
          <h4>Add Project</h4>
          <div class="form-stack">
            <input type="text" id="new-proj-title" placeholder="Project title">
            <input type="text" id="new-proj-problem" placeholder="Problem solved">
            <input type="text" id="new-proj-tech" placeholder="Technologies (comma-separated, e.g., Python, React, SQL)">
            <input type="text" id="new-proj-contrib" placeholder="Your contribution">
            <input type="text" id="new-proj-url" placeholder="GitHub URL (optional)">
            <button class="btn btn-secondary" id="add-proj-btn">+ Add Project</button>
          </div>
        </section>

        <section class="card">
          <h3>D. Certifications, Hackathons & Internships</h3>
          <div class="list-stack">
            ${p.certifications
              .map(
                (c) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${escapeHtml(c.name)} <span class="muted">(${escapeHtml(c.provider)})</span></strong>
                  <button class="btn-icon" data-del-cert="${escapeHtml(c.id)}">✕</button>
                </div>
                <div class="chip-wrap mt-xs">${(c.skills || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}</div>
              </div>`
              )
              .join('')}
            ${p.hackathons
              .map(
                (h) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>🏆 ${escapeHtml(h.name)} <span class="muted">(${escapeHtml(h.outcome)})</span></strong>
                  <button class="btn-icon" data-del-hack="${escapeHtml(h.id)}">✕</button>
                </div>
                <div class="chip-wrap mt-xs">${(h.skills || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}</div>
              </div>`
              )
              .join('')}
            ${p.internships
              .map(
                (i) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>💼 ${escapeHtml(i.role)} @ ${escapeHtml(i.company)}</strong>
                  <button class="btn-icon" data-del-intern="${escapeHtml(i.id)}">✕</button>
                </div>
                <div class="chip-wrap mt-xs">${(i.skills || []).map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join('')}</div>
              </div>`
              )
              .join('')}
          </div>
          <div class="divider"></div>
          <h4>Add Certificate / Hackathon / Internship</h4>
          <div class="form-stack">
            <select id="new-ach-type">
              <option value="cert">Technical Certification (NPTEL, Coursera, AWS...)</option>
              <option value="hack">Hackathon / Competition</option>
              <option value="intern">Internship / Work Experience</option>
            </select>
            <input type="text" id="new-ach-title" placeholder="Title / Role">
            <input type="text" id="new-ach-org" placeholder="Provider / Outcome / Company">
            <input type="text" id="new-ach-skills" placeholder="Demonstrated skills (comma-separated, e.g., Python, SQL)">
            <button class="btn btn-secondary" id="add-ach-btn">+ Add Achievement</button>
          </div>
        </section>
      </div>

      <section class="card mt-md">
        <h3>Evidence-Verified Capability Matrix</h3>
        <p class="muted small">How CareerPath AI currently weighs your capabilities before recommending careers or roadmaps.</p>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Skill</th><th>Evidence Tier</th><th>Estimated Level</th><th>Calibrated %</th><th>Evidence Sources</th></tr>
            </thead>
            <tbody>
              ${analysis.verifiedCapabilities
                .map(
                  (c) => `
                <tr>
                  <td><strong>${escapeHtml(c.skill)}</strong></td>
                  <td>${tierBadge(c.evidenceTier)}</td>
                  <td>${escapeHtml(c.estimatedLevel)}</td>
                  <td>${c.proficiencyPct}%</td>
                  <td class="small muted">${escapeHtml(c.evidenceNotes)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    // Event bindings
    container.querySelector('#p1-save-academics').addEventListener('click', () => {
      p.academics.name = container.querySelector('#p1-name').value.trim();
      p.academics.college = container.querySelector('#p1-college').value.trim();
      p.academics.degree = container.querySelector('#p1-degree').value.trim();
      p.academics.branch = container.querySelector('#p1-branch').value;
      p.academics.yearSemester = container.querySelector('#p1-year').value.trim();
      p.academics.cgpa = container.querySelector('#p1-cgpa').value.trim();
      p.academics.backlogs = container.querySelector('#p1-backlogs').value.trim();
      p.academics.subjects = container.querySelector('#p1-subjects').value.trim();
      p.careerMode = container.querySelector('#p1-career-mode').value;
      p.preferredRole = container.querySelector('#p1-preferred-role').value;
      p.preferredDomain = container.querySelector('#p1-preferred-domain').value.trim();
      if (p.preferredRole) state.selectedTargetRole = p.preferredRole;
      actions.commit('Saved academic details and career intent.');
    });

    container.querySelectorAll('[data-toggle-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sk = btn.getAttribute('data-toggle-skill');
        const list = p.selfReportedSkills || [];
        p.selfReportedSkills = list.includes(sk) ? list.filter((x) => x !== sk) : [...list, sk];
        actions.commit();
      });
    });

    container.querySelector('#add-proj-btn').addEventListener('click', () => {
      const title = container.querySelector('#new-proj-title').value.trim();
      if (!title) return;
      const tech = container
        .querySelector('#new-proj-tech')
        .value.split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      p.projects.push({
        id: 'proj-' + Date.now(),
        title,
        problem: container.querySelector('#new-proj-problem').value.trim() || 'Practical engineering problem',
        technologies: tech,
        contribution: container.querySelector('#new-proj-contrib').value.trim() || 'Core implementation',
        githubUrl: container.querySelector('#new-proj-url').value.trim()
      });
      actions.logTrackingEvent('Project Added', title, tech);
      actions.commit(`Added project "${title}".`);
    });

    container.querySelector('#add-ach-btn').addEventListener('click', () => {
      const type = container.querySelector('#new-ach-type').value;
      const title = container.querySelector('#new-ach-title').value.trim();
      const org = container.querySelector('#new-ach-org').value.trim();
      const skills = container
        .querySelector('#new-ach-skills')
        .value.split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      if (!title) return;
      if (type === 'cert') {
        p.certifications.push({ id: 'cert-' + Date.now(), name: title, provider: org || 'Verified Provider', skills, link: '' });
        actions.logTrackingEvent('Certification Earned', title, skills);
      } else if (type === 'hack') {
        p.hackathons.push({ id: 'hack-' + Date.now(), name: title, outcome: org || 'Participant', skills });
        actions.logTrackingEvent('Hackathon Completed', title, skills);
      } else {
        p.internships.push({ id: 'intern-' + Date.now(), role: title, company: org || 'Tech Company', skills });
        actions.logTrackingEvent('Internship Added', `${title} @ ${org}`, skills);
      }
      actions.commit(`Added "${title}".`);
    });

    container.querySelectorAll('[data-del-project]').forEach((b) =>
      b.addEventListener('click', () => {
        p.projects = p.projects.filter((x) => x.id !== b.getAttribute('data-del-project'));
        actions.commit();
      })
    );
    container.querySelectorAll('[data-del-cert]').forEach((b) =>
      b.addEventListener('click', () => {
        p.certifications = p.certifications.filter((x) => x.id !== b.getAttribute('data-del-cert'));
        actions.commit();
      })
    );
    container.querySelectorAll('[data-del-hack]').forEach((b) =>
      b.addEventListener('click', () => {
        p.hackathons = p.hackathons.filter((x) => x.id !== b.getAttribute('data-del-hack'));
        actions.commit();
      })
    );
    container.querySelectorAll('[data-del-intern]').forEach((b) =>
      b.addEventListener('click', () => {
        p.internships = p.internships.filter((x) => x.id !== b.getAttribute('data-del-intern'));
        actions.commit();
      })
    );
  }

  function renderPhase2(container, state, actions) {
    const p = state.profile;
    const report = analyzePhase2Discovery(p);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 02 • Assessment & Interest Discovery</span>
          <h2>Aptitude, Knowledge Verification & Career Discovery</h2>
          <p class="muted">Helps undecided students discover roles through plain-language questions, while verifying technical claims through diagnostic checks.</p>
        </div>
        <div class="stat-pill">
          <strong>${p.assessmentResults?.taken ? p.assessmentResults.scorePct + '%' : 'Not Taken'}</strong>
          <span>Diagnostic Score</span>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>Plain-Language Interest Discovery</h3>
          <p class="muted small">Rate each statement from 1 (Not interested) to 5 (Really enjoy it). No unfamiliar job titles required.</p>
          <div class="form-stack mt-sm">
            ${DISCOVERY_QUESTIONS.map((q) => {
              const val = Number((p.discoveryAnswers && p.discoveryAnswers[q.id]) || 3);
              return `
              <div class="slider-row">
                <div class="slider-head">
                  <span>${escapeHtml(q.text)}</span>
                  <strong>${val}/5</strong>
                </div>
                <input type="range" min="1" max="5" value="${val}" data-disc-q="${q.id}">
              </div>`;
            }).join('')}
          </div>
          <div class="summary-box mt-md">
            <strong>Discovered Domains:</strong> ${report.dominantDomains.map((d) => `<span class="mini-tag">${escapeHtml(d.toUpperCase())}</span>`).join(' ')}
            <div class="mt-xs small muted">${escapeHtml(report.plainLanguageExplanation)}</div>
          </div>
        </section>

        <section class="card">
          <h3>Suggested Directions for Your Interests</h3>
          <div class="list-stack">
            ${report.suggestedDirections
              .map(
                (d) => `
              <div class="item-card">
                <strong>${escapeHtml(d.role)}</strong>
                <p class="small mt-xs">${escapeHtml(d.plainDescription)}</p>
                <p class="small muted">${escapeHtml(d.whyItFits)}</p>
              </div>`
              )
              .join('')}
          </div>
        </section>
      </div>

      <section class="card mt-md">
        <h3>Technical & Logical Reasoning Diagnostic</h3>
        <p class="muted small">Correct answers upgrade matching skills to <strong>Assessment Verified</strong> in your capability profile.</p>
        <div class="quiz-list mt-sm">
          ${ASSESSMENT_BANK.map(
            (q, idx) => `
            <div class="quiz-card">
              <div class="small muted">${escapeHtml(q.category)} • Verifies: <strong>${escapeHtml(q.skill)}</strong></div>
              <p class="mt-xs"><strong>Q${idx + 1}.</strong> ${escapeHtml(q.question)}</p>
              <div class="quiz-options">
                ${q.options
                  .map(
                    (opt, oIdx) => `
                  <label class="radio-option">
                    <input type="radio" name="quiz-${q.id}" value="${oIdx}">
                    <span>${escapeHtml(opt)}</span>
                  </label>`
                  )
                  .join('')}
              </div>
            </div>`
          ).join('')}
        </div>
        <div class="actions-row mt-md">
          <button class="btn btn-primary" id="submit-assessment-btn">Submit Assessment & Verify Skills</button>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-disc-q]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const valEl = inp.closest('.slider-row')?.querySelector('.slider-head strong');
        if (valEl) valEl.textContent = `${inp.value}/5`;
      });
      inp.addEventListener('change', () => {
        p.discoveryAnswers[inp.getAttribute('data-disc-q')] = Number(inp.value);
        actions.commit();
      });
    });

    container.querySelector('#submit-assessment-btn').addEventListener('click', () => {
      let correct = 0;
      const verifiedSkills = [];
      const catScores = {};

      ASSESSMENT_BANK.forEach((q) => {
        const checked = container.querySelector(`input[name="quiz-${q.id}"]:checked`);
        const isCorrect = checked && Number(checked.value) === q.correctIndex;
        if (isCorrect) {
          correct += 1;
          verifiedSkills.push(q.skill);
        }
        catScores[q.category] = isCorrect ? 100 : 40;
      });

      const scorePct = Math.round((correct / ASSESSMENT_BANK.length) * 100);
      p.assessmentResults = {
        taken: true,
        scorePct,
        verifiedSkills,
        categoryScores: catScores
      };
      actions.logTrackingEvent('Assessment Completed', `Scored ${scorePct}% (${correct}/${ASSESSMENT_BANK.length})`, verifiedSkills);
      actions.commit(`Assessment scored ${scorePct}%. Verified: ${verifiedSkills.join(', ') || 'None yet'}.`);
    });
  }

  function renderPhase3(container, state, actions) {
    const recReport = generatePhase3Recommendations(state.profile, state.trackingEvents);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 03 • Intelligent Career Recommendation</span>
          <h2>Ranked Career Matches</h2>
          <p class="muted">${escapeHtml(recReport.crossBranchNote)}</p>
        </div>
        <button class="btn btn-secondary" id="p3-ai-refresh">Run Live AI Re-ranking</button>
      </div>

      <div class="list-stack">
        ${recReport.recommendations
          .map(
            (rec) => `
          <article class="card rec-card ${state.selectedTargetRole === rec.role ? 'rec-selected' : ''}">
            <div class="rec-top">
              <div>
                <span class="rank-pill">#${rec.rank}</span>
                <strong class="rec-title">${escapeHtml(rec.role)}</strong>
                <span class="badge badge-project">${escapeHtml(rec.alignmentLabel)}</span>
              </div>
              <div class="rec-score">${rec.suitabilityScore}% match</div>
            </div>
            <p class="mt-xs">${escapeHtml(rec.whyItMatches)}</p>
            <div class="grid-2 mt-sm">
              <div>
                <div class="small muted"><strong>Existing Relevant Skills</strong></div>
                <ul class="compact-list">${(rec.existingRelevantSkills.length ? rec.existingRelevantSkills : ['Foundation in progress']).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
              </div>
              <div>
                <div class="small muted"><strong>Missing Skills / Next Focus</strong></div>
                <ul class="compact-list">${rec.missingSkills.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
              </div>
            </div>
            <div class="mt-sm small"><strong>Suggested Portfolio Projects:</strong> ${rec.projectSuggestions.map((pr) => escapeHtml(pr)).join(' • ')}</div>
            <div class="actions-row mt-sm">
              <button class="btn btn-primary" data-select-role="${escapeHtml(rec.role)}">
                ${state.selectedTargetRole === rec.role ? '✓ Selected Target Career' : 'Analyse Skill Gap for This Career →'}
              </button>
            </div>
          </article>`
          )
          .join('')}
      </div>
    `;

    container.querySelectorAll('[data-select-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedTargetRole = btn.getAttribute('data-select-role');
        state.profile.preferredRole = state.selectedTargetRole;
        state.activePhase = 'phase4';
        actions.commit(`Selected target career: ${state.selectedTargetRole}.`);
      });
    });

    container.querySelector('#p3-ai-refresh').addEventListener('click', () => {
      actions.runLiveAITask('phase3_career_recommendations', { targetBranch: state.profile.academics.branch }, recReport);
    });
  }

  function renderPhase4(container, state, actions) {
    const gap = generatePhase4SkillGap(state.profile, state.selectedTargetRole, state.trackingEvents);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 04 • Advanced Skill Gap Analysis</span>
          <h2>Skill Gap Report: ${escapeHtml(gap.targetRole)}</h2>
          <p class="muted">Focuses strictly on missing or unverified competencies—never repeating beginner topics you have already demonstrated.</p>
        </div>
        <div class="header-controls">
          <select id="p4-role-switch">
            ${CAREER_ROLES.map((r) => `<option value="${escapeHtml(r.role)}" ${r.role === gap.targetRole ? 'selected' : ''}>${escapeHtml(r.role)}</option>`).join('')}
          </select>
          <div class="stat-pill">
            <strong>${gap.overallReadinessPct}%</strong>
            <span>Role Readiness</span>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="summary-box">
          <strong>Skipped Beginner / Demonstrated Topics:</strong>
          <div class="chip-wrap mt-xs">
            ${
              gap.skippedBeginnerTopics.length
                ? gap.skippedBeginnerTopics.map((s) => `<span class="badge badge-verified">✓ ${escapeHtml(s)}</span>`).join(' ')
                : '<span class="muted small">None yet — add projects or pass assessment to skip beginner modules.</span>'
            }
          </div>
        </div>
        <div class="summary-box">
          <strong>Uncertainty & Evidence Notes:</strong>
          <ul class="compact-list mt-xs">
            ${
              gap.uncertaintyNotes.length
                ? gap.uncertaintyNotes.map((u) => `<li>${escapeHtml(u)}</li>`).join('')
                : '<li>All tracked role skills have clear evidence status.</li>'
            }
          </ul>
        </div>
      </div>

      <section class="card mt-md">
        <h3>Competency Breakdown (Sorted by Priority)</h3>
        <div class="gap-list mt-sm">
          ${gap.skills
            .map(
              (s) => `
            <div class="gap-row">
              <div class="gap-meta">
                <div>
                  <strong>${escapeHtml(s.skill)}</strong>
                  <span class="mini-tag">${escapeHtml(s.level)}</span>
                  ${statusBadge(s.status)}
                  <span class="priority-pill priority-${s.priority.toLowerCase()}">${escapeHtml(s.priority)}</span>
                </div>
                <div class="small muted">${s.proficiencyPct}% / target ${s.targetPct}% • Source: ${escapeHtml(s.confidenceSource)}</div>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${Math.min(100, s.proficiencyPct)}%"></div>
              </div>
              <div class="small muted mt-xs">${escapeHtml(s.reason)}</div>
            </div>`
            )
            .join('')}
        </div>
        <div class="actions-row mt-md">
          <button class="btn btn-primary" id="p4-go-roadmap">Generate Dynamic Learning Roadmap →</button>
        </div>
      </section>
    `;

    container.querySelector('#p4-role-switch').addEventListener('change', (e) => {
      state.selectedTargetRole = e.target.value;
      actions.commit(`Switched gap analysis to ${state.selectedTargetRole}.`);
    });

    container.querySelector('#p4-go-roadmap').addEventListener('click', () => {
      state.activePhase = 'phase5';
      actions.commit();
    });
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.UIPhases1to4 = {
    renderPhase1,
    renderPhase2,
    renderPhase3,
    renderPhase4
  };
})(window);
