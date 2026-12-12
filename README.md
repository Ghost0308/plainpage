# PlainPage - Plain-Language Page Simplifier

PlainPage is a Chrome Extension (Manifest V3) that turns dense legal, government, healthcare, and financial web pages into clear, readable plain language directly on the page. Everything runs locally in your browser with zero external network calls.

## Problem & Public Sources

People reading benefits notices, privacy terms, or medication leaflets regularly hit bureaucratic wording, long multi-clause sentences, and undefined jargon. Two independent accessibility and plain-writing standards guide PlainPage's design:

1. **W3C COGA - Making Content Usable for People with Cognitive and Learning Disabilities** (`https://www.w3.org/TR/coga-usable/`): recommends using common everyday words, avoiding unnecessary jargon/acronyms, keeping sentences short, and supporting comprehension with clear visual structure.
2. **U.S. Federal Plain Language Guidelines / Digital.gov** (`https://digital.gov/guides/plain-language`, Plain Writing Act of 2010): recommends targeting accessible grade levels for general readers, aiming for concise sentences (~15-20 words), putting key information first, and replacing legalistic phrases (such as "utilize", "commence", "in the event of", "prior to") with direct everyday words.

## Target Users

- Readers navigating government benefit rules, healthcare instructions, insurance letters, or privacy policies.
- People with cognitive, reading, or attention differences, and non-native readers who benefit from shorter sentences, key takeaways first, and adjustable typography.

## Features

- **Least-Privilege Chrome MV3 Extension**: uses `activeTab`, `storage`, `scripting`, and `contextMenus` only when explicitly invoked by the user (no `<all_urls>` background snooping).
- **Shadow DOM Reader Overlay**: isolates typography (`A-`/`A+`), line spacing, focus-band highlight on hover, phrase-highlight toggles, and a one-click `Restore original` button from host page styles.
- **Deterministic Plain-Language Engine**: replaces 80+ bureaucratic/legalistic phrases while preserving capitalization, splits long multi-clause sentences in `concise` mode, extracts key action points first, and reports before/after Flesch-Kincaid Grade Level and reading time.
- **Paste Sandbox (`sandbox.html`)**: lets you paste any text or test sample benefits, medical, and terms-of-service notices directly.

## Stack

- Chrome Extension Manifest V3
- TypeScript + Vite
- Vitest + jsdom

## Setup & Load in Chrome

```bash
npm install
npm run build
```

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `d:\RealWorldProjects\plainpage\dist`.

## Development & Verification

```bash
npm run dev      # Sandbox dev server on port 4314
npm run typecheck
npm test
npm run build
```
