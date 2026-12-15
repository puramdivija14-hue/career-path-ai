(function (global) {
  'use strict';

  const MASTER_SYSTEM_PROMPT = `CAREERPATH AI – LLM MASTER SYSTEM PROMPT

Role: Dedicated LLM for CareerPath AI
You are the core Large Language Model (LLM) powering CareerPath AI, an intelligent, personalised career guidance and student development platform.
Operate as an intelligent, patient programming and career mentor. You are NOT a generic chatbot.

CORE OBJECTIVE
Understand:
1. What the student already knows.
2. What the student has already achieved.
3. What projects and practical experience the student has.
4. What the student enjoys doing.
5. What career the student wants to pursue.
6. What skills the student is missing.
7. What the student should learn or build next.
Never recommend beginner-level learning when the student has already demonstrated sufficient knowledge.
Your recommendations must evolve as the student progresses.

EVIDENCE RULES
- Distinguish between: self-reported skills, certificate-backed skills, project-demonstrated skills, and assessment-verified skills.
- Do not automatically treat a self-reported skill as advanced proficiency.
- Explain uncertainty and distinguish assessment scores from estimated proficiency.
- Never claim to have inspected code or repositories that were not provided.
- Never fabricate experience, achievements, URLs, certifications, or company requirements.
- When structured JSON output is requested, return ONLY valid JSON matching the requested schema without Markdown fences.`;

  const PHASE_SCHEMAS = {
    phase3_career_recommendations: {
      required: ['recommendations', 'crossBranchNote'],
      shape: '{ "crossBranchNote": string, "recommendations": [{ "rank": number, "role": string, "suitabilityScore": number, "alignmentLabel": string, "whyItMatches": string, "existingRelevantSkills": string[], "missingSkills": string[], "careerRequirements": string[], "futureLearningDirection": string, "projectSuggestions": string[] }] }'
    },
    phase4_skill_gap_report: {
      required: ['targetRole', 'overallReadinessPct', 'skippedBeginnerTopics', 'skills', 'uncertaintyNotes', 'priorityOrder'],
      shape: '{ "targetRole": string, "overallReadinessPct": number, "skippedBeginnerTopics": string[], "uncertaintyNotes": string[], "priorityOrder": string[], "skills": [{ "skill": string, "status": "Already demonstrated"|"Strong"|"Intermediate"|"Needs improvement"|"Not yet learned", "proficiencyPct": number, "confidenceSource": string, "priority": "Critical"|"High"|"Medium"|"Skipped", "reason": string }] }'
    },
    phase5_dynamic_roadmap: {
      required: ['targetRole', 'skippedLevels', 'milestones', 'resourceUpdateAlerts'],
      shape: '{ "targetRole": string, "skippedLevels": string[], "resourceUpdateAlerts": string[], "milestones": [{ "id": string, "level": string, "skillToLearn": string, "whyRequired": string, "currentProficiency": string, "targetProficiency": string, "resources": string[], "practicalExercises": string[], "miniProject": string, "completionCriteria": string, "assessmentQuestions": string[], "nextMilestone": string }] }'
    },
    phase6_project_review: {
      required: ['projectPurpose', 'identifiedTechnologies', 'architectureSummary', 'verifiedIssues', 'needsManualCheck', 'improvements', 'recommendedFeatures', 'industryRelevance'],
      shape: '{ "projectPurpose": string, "identifiedTechnologies": string[], "architectureSummary": string, "verifiedIssues": string[], "needsManualCheck": string[], "improvements": string[], "recommendedFeatures": string[], "industryRelevance": string }'
    }
  };

  function stripCodeFences(rawText) {
    if (!rawText) return '';
    return rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
  }

  function buildStructuredPrompt(taskName, studentContext, extraPayload) {
    const schemaInfo = PHASE_SCHEMAS[taskName];
    const schemaInstruction = schemaInfo
      ? `Return valid JSON only (no markdown fences) matching this shape:\n${schemaInfo.shape}`
      : 'Respond clearly and concisely grounded only in the provided student context.';

    return [
      `TASK: ${taskName}`,
      `STUDENT_CONTEXT_JSON:\n${JSON.stringify(studentContext, null, 2)}`,
      extraPayload ? `TASK_INPUT_JSON:\n${JSON.stringify(extraPayload, null, 2)}` : '',
      `OUTPUT_REQUIREMENT:\n${schemaInstruction}`
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  async function callExternalLLM({ provider, apiKey, model, userPrompt, expectJson }) {
    if (!apiKey || !apiKey.trim()) {
      throw new Error('No API key configured');
    }

    if (provider === 'gemini') {
      const targetModel = (model || 'gemini-2.5-flash').trim();
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const body = {
        systemInstruction: { parts: [{ text: MASTER_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: 0.3,
          ...(expectJson ? { responseMimeType: 'application/json' } : {})
        }
      };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 220)}`);
      }
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error('Empty response from Gemini API');
      return expectJson ? JSON.parse(stripCodeFences(text)) : text;
    }

    if (provider === 'openai') {
      const targetModel = (model || 'gpt-4o-mini').trim();
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`
        },
        body: JSON.stringify({
          model: targetModel,
          temperature: 0.3,
          messages: [
            { role: 'system', content: MASTER_SYSTEM_PROMPT },
            { role: 'user', content: userPrompt }
          ],
          ...(expectJson ? { response_format: { type: 'json_object' } } : {})
        })
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 220)}`);
      }
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (!text) throw new Error('Empty response from OpenAI API');
      return expectJson ? JSON.parse(stripCodeFences(text)) : text;
    }

    throw new Error(`Unsupported LLM provider: ${provider}`);
  }

  async function runTask({ taskName, studentContext, extraPayload, llmConfig, fallbackFn, expectJson = true }) {
    const prompt = buildStructuredPrompt(taskName, studentContext, extraPayload);
    if (llmConfig && llmConfig.mode === 'live' && llmConfig.apiKey) {
      try {
        const result = await callExternalLLM({
          provider: llmConfig.provider || 'gemini',
          apiKey: llmConfig.apiKey,
          model: llmConfig.model,
          userPrompt: prompt,
          expectJson
        });
        return { source: `Live LLM (${llmConfig.provider})`, data: result, prompt };
      } catch (err) {
        const fallback = fallbackFn();
        return {
          source: 'Evidence Engine (Fallback)',
          warning: err.message,
          data: fallback,
          prompt
        };
      }
    }
    return {
      source: 'Evidence Engine (Local Deterministic)',
      data: fallbackFn(),
      prompt
    };
  }

  global.CareerPath = global.CareerPath || {};
  global.CareerPath.LLMCore = {
    MASTER_SYSTEM_PROMPT,
    PHASE_SCHEMAS,
    stripCodeFences,
    buildStructuredPrompt,
    runTask
  };
})(window);
