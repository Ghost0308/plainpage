# PlainPage Changelog

## Unreleased (2026-12-12)

- The extractor now skips text a stylesheet hides (collapsed menus, closed dialogs, cookie banners), not only inline `display:none`, and its SVG check actually matches.
- Closing the overlay from the popup also removes its Escape key listener.
- The content script only acts on known messages from PlainPage itself, and caps a selection at 12,000 characters.
- Stored preferences are checked and clamped before use.
- Added a stricter CSP for the extension pages, and the manifest test now pins the exact permissions.
- Upgraded to Vitest 5 and Vite 8, which clears two critical advisories in the old Vitest (tinypool and the mocker).
- Tests now cover the overlay, messaging and storage, with coverage thresholds, and CI checks the built extension and uploads it.
- Added security scanning, Dependabot, SECURITY.md and an MIT license. Removed `.env.example`, which nothing read.

## 0.1.0 - 2026-12-01

- Initial Day-1 vertical slice for PlainPage (Chrome Extension MV3 + TypeScript + Vite).
- Deterministic readability analyzer (Flesch-Kincaid Grade Level, syllable counter, sentence stats) and plain-language simplifier (`gentle` and `concise` modes, 80+ jargon rules, key-points extractor).
- Least-privilege MV3 manifest (`activeTab`, `storage`, `scripting`, `contextMenus`), background context-menu trigger, popup controls, Shadow DOM page overlay, and standalone paste sandbox (`sandbox.html`).
- Vitest + jsdom test suite (`readability`, `simplify`, `extract`, `manifest`) and GitHub Actions CI workflow.
