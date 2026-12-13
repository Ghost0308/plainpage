# PlainPage Backlog

## Shipped

- MV3 manifest (`activeTab`, `storage`, `scripting`, `contextMenus`) and PNG icons.
- Deterministic readability scoring and plain-language simplifier (`gentle` and `concise` modes).
- Shadow DOM reader overlay with typography controls, highlight toggles, hover focus band, and Escape-to-restore.
- Popup controls, right-click selection context menu, and standalone paste sandbox.
- Unit, DOM, and manifest security tests + CI workflow.
- Redesign: tracked-change marks, a reading-level scale, the Atkinson Hyperlegible Next font, a proper modal overlay and a live sandbox.

## Next

1. Optional opt-in local Ollama paraphrasing (`http://127.0.0.1:11434`) behind explicit user toggle.
2. Inline acronym glossary tooltips for common civic/health abbreviations.
3. Custom user jargon dictionary stored in `chrome.storage.local`.
4. Keyboard shortcut (`commands` in `manifest.json`) to toggle the overlay.
5. Better replacements for a few rules that read oddly in context: "the aforementioned X" becomes "the mentioned above X", and "hereby" becomes "by this" where it should just go.
