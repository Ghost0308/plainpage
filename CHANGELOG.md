# PlainPage Changelog

## 0.1.0 - 2026-12-01

- Initial Day-1 vertical slice for PlainPage (Chrome Extension MV3 + TypeScript + Vite).
- Deterministic readability analyzer (Flesch-Kincaid Grade Level, syllable counter, sentence stats) and plain-language simplifier (`gentle` and `concise` modes, 80+ jargon rules, key-points extractor).
- Least-privilege MV3 manifest (`activeTab`, `storage`, `scripting`, `contextMenus`), background context-menu trigger, popup controls, Shadow DOM page overlay, and standalone paste sandbox (`sandbox.html`).
- Vitest + jsdom test suite (`readability`, `simplify`, `extract`, `manifest`) and GitHub Actions CI workflow.
