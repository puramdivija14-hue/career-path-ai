(function (global) {
  'use strict';

  const { COMPANY_PREP_PRESETS, CAREER_ROLES } = global.CareerPath.Catalog;
  const {
    generatePhase4SkillGap,
    generatePhase5Roadmap,
    analyzePhase6Project,
    generatePhase7ResumeAndJDMatch,
    generateMockInterviewQuestions,
    evaluateMockInterviewAnswer
  } = global.CareerPath.Engine;
  const { escapeHtml } = global.CareerPath.State;

  function renderPhase5(container, state, actions) {
    const roadmap = generatePhase5Roadmap(
      state.profile,
      state.selectedTargetRole,
      state.trackingEvents,
      state.completedMilestones
    );

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 05 • Dynamic AI Learning Roadmap</span>
          <h2>Evolving Roadmap: ${escapeHtml(roadmap.targetRole)}</h2>
          <p class="muted">Skips topics already demonstrated and updates milestones as you complete skills or projects.</p>
        </div>
        <div class="stat-pill">
          <strong>${roadmap.milestones.filter((m) => m.completed).length} / ${roadmap.milestones.length}</strong>
          <span>Milestones Done</span>
        </div>
      </div>

      ${
        roadmap.skippedLevels.length
          ? `<div class="summary-box"><strong>Skipped Levels (Already Demonstrated):</strong> ${roadmap.skippedLevels.map((l) => `<span class="badge badge-verified">✓ ${escapeHtml(l)}</span>`).join(' ')}</div>`
          : ''
      }

      <section class="card mt-md">
        <h3>Learning Resource Updater Feed</h3>
        <p class="muted small">Verified documentation & industry practice updates relevant to your target roadmap.</p>
        <div class="grid-2 mt-sm">
          ${roadmap.resourceUpdateAlerts
            .map(
              (u) => `
            <div class="item-card">
              <span class="badge badge-cert">Resource Update</span>
              <strong class="d-block mt-xs">${escapeHtml(u.title)}</strong>
              <div class="small muted">${escapeHtml(u.source)}</div>
              <p class="small mt-xs">${escapeHtml(u.note)}</p>
            </div>`
            )
            .join('')}
        </div>
      </section>

      <div class="list-stack mt-md">
        ${
          roadmap.milestones.length
            ? roadmap.milestones
                .map(
                  (m, idx) => `
          <article class="card milestone-card ${m.completed ? 'milestone-done' : ''}">
            <div class="rec-top">
              <div>
                <span class="rank-pill">${idx + 1}</span>
                <strong>${escapeHtml(m.skillToLearn)}</strong>
                <span class="mini-tag">${escapeHtml(m.level)}</span>
              </div>
              <button class="btn ${m.completed ? 'btn-secondary' : 'btn-primary'}" data-complete-ms="${escapeHtml(m.id)}" data-ms-skill="${escapeHtml(m.skillToLearn)}">
                ${m.completed ? '✓ Completed (Recalculated)' : 'Mark Milestone Complete'}
              </button>
            </div>
            <p class="small mt-xs"><strong>Why required:</strong> ${escapeHtml(m.whyRequired)}</p>
            <div class="grid-2 mt-sm small">
              <div><strong>Current → Target:</strong> ${escapeHtml(m.currentProficiency)} → ${escapeHtml(m.targetProficiency)}</div>
              <div><strong>Next Milestone:</strong> ${escapeHtml(m.nextMilestone)}</div>
            </div>
            <div class="grid-2 mt-sm small">
              <div>
                <strong>Verified Resources:</strong>
                <ul class="compact-list">${m.resources.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
              </div>
              <div>
                <strong>Practical Exercises:</strong>
                <ul class="compact-list">${m.practicalExercises.map((ex) => `<li>${escapeHtml(ex)}</li>`).join('')}</ul>
              </div>
            </div>
            <p class="small mt-xs"><strong>Mini-Project:</strong> ${escapeHtml(m.miniProject)}</p>
            <p class="small"><strong>Completion Criteria:</strong> ${escapeHtml(m.completionCriteria)}</p>
            <div class="small muted mt-xs"><strong>Self-Check Questions:</strong> ${m.assessmentQuestions.map((q) => escapeHtml(q)).join(' | ')}</div>
          </article>`
                )
                .join('')
            : `<div class="card"><p>All core competencies for <strong>${escapeHtml(roadmap.targetRole)}</strong> are already demonstrated! Move to Phase 6 (Project Review) or Phase 7 (Placement Prep).</p></div>`
        }
      </div>
    `;

    container.querySelectorAll('[data-complete-ms]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-complete-ms');
        const skill = btn.getAttribute('data-ms-skill');
        if (!state.completedMilestones.includes(id)) {
          state.completedMilestones.push(id);
          actions.logTrackingEvent('Milestone Completed', `Completed ${skill} milestone for ${state.selectedTargetRole}`, [skill]);
          actions.commit(`Milestone "${skill}" marked complete—skill gap & roadmap recalculated.`);
        } else {
          state.completedMilestones = state.completedMilestones.filter((x) => x !== id);
          actions.commit(`Re-opened "${skill}" milestone.`);
        }
      });
    });
  }

  function renderPhase6(container, state, actions) {
    const revInput = state.projectReviewInput;
    const review = state.lastProjectReview || analyzePhase6Project(revInput, state.profile);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 06 • AI Career & Project Assistant</span>
          <h2>Personalised Mentor & GitHub/Code Reviewer</h2>
          <p class="muted">Grounded strictly in your profile and submitted code—never claims to inspect unprovided files.</p>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>Profile-Aware Career Mentor</h3>
          <div class="chat-box" id="mentor-chat-log">
            ${state.mentorChat
              .map(
                (msg) => `
              <div class="chat-msg ${msg.role === 'user' ? 'chat-user' : 'chat-ai'}">
                <div class="small muted">${msg.role === 'user' ? 'You' : 'CareerPath AI'}</div>
                <div>${escapeHtml(msg.text)}</div>
              </div>`
              )
              .join('')}
          </div>
          <div class="chat-input-row mt-sm">
            <input type="text" id="mentor-input" placeholder="Ask e.g., Compare AI Engineer vs Full Stack for my profile, or what should I build next?">
            <button class="btn btn-primary" id="mentor-send-btn">Ask</button>
          </div>
        </section>

        <section class="card">
          <h3>Project & Code Review</h3>
          <div class="form-stack">
            <input type="text" id="rev-title" value="${escapeHtml(revInput.title)}" placeholder="Project title">
            <input type="text" id="rev-url" value="${escapeHtml(revInput.githubUrl)}" placeholder="GitHub repo URL (optional)">
            <textarea id="rev-desc" rows="2" placeholder="What does the project do?">${escapeHtml(revInput.description)}</textarea>
            <textarea id="rev-code" rows="6" class="code-input" placeholder="Paste code snippet or README excerpt for verified inspection...">${escapeHtml(revInput.codeSnippet)}</textarea>
            <button class="btn btn-primary" id="run-review-btn">Inspect Project & Code</button>
          </div>

          <div class="summary-box mt-md">
            <div><strong>Detected Stack:</strong> ${review.identifiedTechnologies.map((t) => `<span class="mini-tag">${escapeHtml(t)}</span>`).join(' ')}</div>
            <div class="mt-xs"><strong>Verified Issues (from provided code/text):</strong>
              <ul class="compact-list">${review.verifiedIssues.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
            </div>
            <div class="mt-xs"><strong>Needs Manual Check (not directly inspected):</strong>
              <ul class="compact-list">${review.needsManualCheck.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
            </div>
            <div class="mt-xs"><strong>Recommended Improvements & Features:</strong>
              <ul class="compact-list">${[...review.improvements, ...review.recommendedFeatures].map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
            </div>
          </div>
        </section>
      </div>
    `;

    container.querySelector('#mentor-send-btn').addEventListener('click', () => {
      const inp = container.querySelector('#mentor-input');
      const q = inp.value.trim();
      if (!q) return;
      state.mentorChat.push({ role: 'user', text: q });
      inp.value = '';
      actions.askMentor(q);
    });

    container.querySelector('#mentor-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') container.querySelector('#mentor-send-btn').click();
    });

    container.querySelector('#run-review-btn').addEventListener('click', () => {
      state.projectReviewInput = {
        title: container.querySelector('#rev-title').value.trim(),
        githubUrl: container.querySelector('#rev-url').value.trim(),
        description: container.querySelector('#rev-desc').value.trim(),
        codeSnippet: container.querySelector('#rev-code').value
      };
      state.lastProjectReview = analyzePhase6Project(state.projectReviewInput, state.profile);
      actions.commit('Completed project & code inspection.');
    });
  }

  function renderPhase7(container, state, actions) {
    const pl = state.placement;
    const resumeBundle = generatePhase7ResumeAndJDMatch(state.profile, pl.jdText);
    const checklistItems = COMPANY_PREP_PRESETS[pl.companyTrack] || COMPANY_PREP_PRESETS['Product Engineering (SDE / Full Stack)'];
    const checkedCount = checklistItems.filter((item) => pl.checkedItems[`${pl.companyTrack}::${item}`]).length;
    const prepPct = Math.round((checkedCount / checklistItems.length) * 100);

    const questions = generateMockInterviewQuestions(state.selectedTargetRole, pl.interviewType);
    const currentQ = questions[pl.interviewQuestionIdx % questions.length];

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 07 • Placement Preparation Centre</span>
          <h2>Resume Intelligence, Mock Interviews & Company Prep</h2>
          <p class="muted">Builds resumes strictly from verified profile entries—never fabricates experience or credentials.</p>
        </div>
        <div class="stat-pill">
          <strong>${prepPct}%</strong>
          <span>Prep Checklist</span>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <div class="item-top">
            <h3>A. Smart Resume Preview & JD Match</h3>
            <button class="btn btn-secondary" id="print-resume-btn">Print / Save PDF</button>
          </div>
          <div class="resume-sheet mt-sm" id="resume-sheet">
            <h4>${escapeHtml(resumeBundle.resumeData.header.name)}</h4>
            <div class="small muted">${escapeHtml(resumeBundle.resumeData.header.education)}</div>
            <div class="small muted">${escapeHtml(resumeBundle.resumeData.header.meta)}</div>
            <hr>
            <div><strong>Verified & Listed Skills:</strong> ${escapeHtml(resumeBundle.resumeData.skills.join(', ') || 'None added yet')}</div>
            <div class="mt-xs"><strong>Projects:</strong>
              <ul class="compact-list">${resumeBundle.resumeData.projects.map((p) => `<li><strong>${escapeHtml(p.title)}</strong> (${escapeHtml((p.technologies || []).join(', '))}) — ${escapeHtml(p.contribution)}</li>`).join('') || '<li>No projects added yet</li>'}</ul>
            </div>
            <div class="mt-xs"><strong>Certifications & Hackathons:</strong>
              <ul class="compact-list">
                ${resumeBundle.resumeData.certifications.map((c) => `<li>${escapeHtml(c.name)} (${escapeHtml(c.provider)})</li>`).join('')}
                ${resumeBundle.resumeData.hackathons.map((h) => `<li>${escapeHtml(h.name)} — ${escapeHtml(h.outcome)}</li>`).join('')}
              </ul>
            </div>
          </div>

          ${
            resumeBundle.missingInfo.length
              ? `<div class="summary-box mt-sm"><strong>Missing Resume Evidence:</strong> ${resumeBundle.missingInfo.map((m) => escapeHtml(m)).join(' • ')}</div>`
              : ''
          }

          <div class="mt-md">
            <label>Paste Job Description (JD) to Analyse Fit
              <textarea id="jd-input" rows="3" placeholder="Paste target job description here...">${escapeHtml(pl.jdText)}</textarea>
            </label>
            <button class="btn btn-secondary mt-xs" id="analyze-jd-btn">Analyse Resume vs JD</button>
            ${
              resumeBundle.jdMatchReport
                ? `<div class="summary-box mt-sm small">
                    <strong>JD Keyword Match: ${resumeBundle.jdMatchReport.matchPct}%</strong><br>
                    <strong>Matched:</strong> ${escapeHtml(resumeBundle.jdMatchReport.matchedSkills.join(', ') || 'None')}<br>
                    <strong>Missing from Profile:</strong> ${escapeHtml(resumeBundle.jdMatchReport.missingSkills.join(', ') || 'None')}
                  </div>`
                : ''
            }
          </div>
        </section>

        <section class="card">
          <h3>B. AI Mock Interview (${escapeHtml(state.selectedTargetRole)})</h3>
          <div class="actions-row mt-xs">
            ${['Technical', 'Coding', 'HR']
              .map(
                (t) => `<button class="chip ${pl.interviewType === t ? 'chip-active' : ''}" data-int-type="${t}">${t}</button>`
              )
              .join('')}
          </div>
          <div class="summary-box mt-sm">
            <div class="small muted">Question ${(pl.interviewQuestionIdx % questions.length) + 1} of ${questions.length}</div>
            <p class="mt-xs"><strong>${escapeHtml(currentQ)}</strong></p>
          </div>
          <textarea id="interview-answer" rows="4" class="mt-sm" placeholder="Write your structured answer (include context, technical mechanism, trade-offs, and metrics)...">${escapeHtml(pl.interviewAnswer)}</textarea>
          <div class="actions-row mt-xs">
            <button class="btn btn-primary" id="eval-answer-btn">Evaluate Answer</button>
            <button class="btn btn-secondary" id="next-question-btn">Next Question →</button>
          </div>
          ${
            pl.lastInterviewFeedback
              ? `<div class="summary-box mt-sm small">
                  <strong>Score: ${pl.lastInterviewFeedback.scoreOutOf10}/10</strong>
                  <p class="mt-xs">${escapeHtml(pl.lastInterviewFeedback.feedback)}</p>
                  <p class="mt-xs muted"><strong>${escapeHtml(pl.lastInterviewFeedback.followUpQuestion)}</strong></p>
                </div>`
              : ''
          }

          <div class="divider"></div>
          <h3>C. Company / Role Preparation Checklist</h3>
          <select id="company-track-select">
            ${Object.keys(COMPANY_PREP_PRESETS)
              .map((k) => `<option value="${escapeHtml(k)}" ${pl.companyTrack === k ? 'selected' : ''}>${escapeHtml(k)}</option>`)
              .join('')}
          </select>
          <div class="checklist mt-sm">
            ${checklistItems
              .map((item) => {
                const key = `${pl.companyTrack}::${item}`;
                const checked = Boolean(pl.checkedItems[key]);
                return `
                <label class="check-row">
                  <input type="checkbox" data-prep-key="${escapeHtml(key)}" ${checked ? 'checked' : ''}>
                  <span>${escapeHtml(item)}</span>
                </label>`;
              })
              .join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#print-resume-btn').addEventListener('click', () => window.print());

    container.querySelector('#analyze-jd-btn').addEventListener('click', () => {
      pl.jdText = container.querySelector('#jd-input').value;
      actions.commit('Updated JD skill match analysis.');
    });

    container.querySelectorAll('[data-int-type]').forEach((b) =>
      b.addEventListener('click', () => {
        pl.interviewType = b.getAttribute('data-int-type');
        pl.interviewQuestionIdx = 0;
        pl.lastInterviewFeedback = null;
        actions.commit();
      })
    );

    container.querySelector('#eval-answer-btn').addEventListener('click', () => {
      pl.interviewAnswer = container.querySelector('#interview-answer').value;
      pl.lastInterviewFeedback = evaluateMockInterviewAnswer(currentQ, pl.interviewAnswer);
      actions.commit('Evaluated mock interview response.');
    });

    container.querySelector('#next-question-btn').addEventListener('click', () => {
      pl.interviewQuestionIdx += 1;
      pl.interviewAnswer = '';
      pl.lastInterviewFeedback = null;
      actions.commit();
    });

    container.querySelector('#company-track-select').addEventListener('change', (e) => {
      pl.companyTrack = e.target.value;
      actions.commit();
    });

    container.querySelectorAll('[data-prep-key]').forEach((cb) =>
      cb.addEventListener('change', () => {
        pl.checkedItems[cb.getAttribute('data-prep-key')] = cb.checked;
        actions.commit();
      })
    );
  }

  function renderPhase8(container, state, actions) {
    const gap = generatePhase4SkillGap(state.profile, state.selectedTargetRole, state.trackingEvents);
    const roadmap = generatePhase5Roadmap(state.profile, state.selectedTargetRole, state.trackingEvents, state.completedMilestones);
    const nextPriority = roadmap.milestones.find((m) => !m.completed);

    container.innerHTML = `
      <div class="phase-header">
        <div>
          <span class="eyebrow">Phase 08 • Continuous Career Tracking</span>
          <h2>Evolving Career Progress & Milestones</h2>
          <p class="muted">Every completed course, project, certification, or career pivot recalculates your readiness and next logical step.</p>
        </div>
        <div class="stat-pill">
          <strong>${gap.overallReadinessPct}%</strong>
          <span>${escapeHtml(gap.targetRole)} Readiness</span>
        </div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h3>Log New Progress / Career Update</h3>
          <div class="form-stack">
            <select id="trk-type">
              <option value="Course Completed">Completed Course / Module</option>
              <option value="Project Finished">Finished Project</option>
              <option value="Certification Earned">Earned Certification</option>
              <option value="Internship Gained">Gained Internship Experience</option>
              <option value="Career Pivot">Changed Target Career</option>
            </select>
            <input type="text" id="trk-title" placeholder="e.g., Built FastAPI + RAG Document Assistant">
            <input type="text" id="trk-skills" placeholder="Newly acquired/applied skills (comma-separated, e.g., Deep Learning, RAG)">
            <select id="trk-role">
              <option value="">Keep current target (${escapeHtml(state.selectedTargetRole)})</option>
              ${CAREER_ROLES.map((r) => `<option value="${escapeHtml(r.role)}">Switch target to: ${escapeHtml(r.role)}</option>`).join('')}
            </select>
            <button class="btn btn-primary" id="log-progress-btn">Log Update & Recalculate Career Path</button>
          </div>

          <div class="summary-box mt-md">
            <strong>Next Logical Milestone:</strong>
            ${
              nextPriority
                ? `<p class="mt-xs">${escapeHtml(nextPriority.skillToLearn)} (${escapeHtml(nextPriority.level)}) — ${escapeHtml(nextPriority.miniProject)}</p>`
                : '<p class="mt-xs">All tracked milestones for this role are complete—focus on mock interviews & production portfolio polish.</p>'
            }
          </div>
        </section>

        <section class="card">
          <h3>Evolution Timeline (${state.trackingEvents.length} events)</h3>
          <div class="list-stack">
            ${[...state.trackingEvents]
              .reverse()
              .map(
                (ev) => `
              <div class="item-card">
                <div class="item-top">
                  <strong>${escapeHtml(ev.type)}</strong>
                  <span class="small muted">${escapeHtml(ev.date)}</span>
                </div>
                <p class="small mt-xs">${escapeHtml(ev.title)}</p>
                <div class="chip-wrap mt-xs">${(ev.skills || []).map((s) => `<span class="mini-tag">${escapeHtml(s)}</span>`).join('')}</div>
              </div>`
              )
              .join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelector('#log-progress-btn').addEventListener('click', () => {
      const type = container.querySelector('#trk-type').value;
      const title = container.querySelector('#trk-title').value.trim();
      const skills = container
        .querySelector('#trk-skills')
        .value.split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      const newRole = container.querySelector('#trk-role').value;
      if (!title && !newRole) return;

      if (newRole) state.selectedTargetRole = newRole;
      skills.forEach((sk) => {
        if (!state.profile.selfReportedSkills.includes(sk)) state.profile.selfReportedSkills.push(sk);
      });
      actions.logTrackingEvent(type, title || `Pivoted career focus to ${newRole}`, skills);
      actions.commit('Logged progress and recalculated skill gaps & roadmap.');
    });
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.UIPhases5to8 = {
    renderPhase5,
    renderPhase6,
    renderPhase7,
    renderPhase8
  };
})(window);
