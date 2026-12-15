# CareerPath AI

**Know your journey. Find your direction. Become industry-ready.**

CareerPath AI is an 8-module personalised career guidance and student development platform built around an evidence-based LLM Master System Prompt so students are never pushed back to beginner topics they have already demonstrated.

## Architecture

- `llm/master_system_prompt.md` — Core CareerPath AI LLM Master System Prompt.
- `llm/schemas.json` — JSON output schemas for Phases 1–8.
- `src/llm-core.js` — Prompt builder, schema-enforced Gemini/OpenAI API client, and deterministic fallback integration.
- `src/data-catalog.js` — Engineering branches, 12 technology career role matrices, plain-language discovery questions, diagnostic assessments, verified official documentation catalog, and CSE (AI & ML) sample persona.
- `src/intelligence-engine.js` — Evidence-tier weighting (`assessment_verified`, `project_demonstrated`, `certificate_backed`, `self_reported`), branch-independent career ranking, skill gap classification, dynamic roadmap skipping demonstrated levels, project/code inspection, resume & JD matcher, and mock interview evaluator.
- `src/state.js` & `src/ui-phases-*.js` & `src/app.js` — Complete 8-phase interactive web interface with `localStorage` persistence and JSON export.

## Running Locally

1. **Direct open (no server required):** Open `index.html` in Chrome or Microsoft Edge.
2. **Or via PowerShell local server:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start-server.ps1
   ```
   Then visit `http://localhost:8080/`.
3. **Optional Live LLM mode:** Click **LLM Settings** in the top bar and select **Live LLM API** with a Gemini or OpenAI API key. Without a key, all 8 phases run via the local Evidence Engine.
