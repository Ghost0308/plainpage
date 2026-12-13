# PlainPage Changelog

## Unreleased (2026-12-13)

- New look, based on how an editor marks up a draft: a white sheet with a pale blue margin rule, and changes shown like tracked edits, with the old phrase struck through and the plain one written in after it in blue. "Show changes" turns the marks off for plain reading.
- Text is set in Atkinson Hyperlegible Next, made by the Braille Institute for readers with low vision. The overlay loads it from bytes bundled in the extension, so it works even on pages whose Content-Security-Policy blocks fonts, and nothing is fetched.
- The result leads with a plain answer ("Easier to read: grade 14 down to 8") and a reading-level scale with the new level sliding into place. It also says how many phrases changed and how many long sentences were split.
- The overlay is a proper dialog. Tab stays inside it, the page behind stops scrolling, focus goes back where it was when it closes, and clicking the dimmed page closes it (a text selection dragged out of the sheet doesn't). Text size buttons switch off at their limits, and there's a "Copy text" button.
- The popup has one obvious main button, plain-language choices instead of drop-downs, a four-step text size picker and switches for the two reading aids.
- The sandbox updates as you type, side by side with your text, and can copy the result or preview it as the page overlay.
- The pencil icon in the overlay is built with DOM calls, so the extension still has no `innerHTML` anywhere.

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
