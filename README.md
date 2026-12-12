# PlainPage

PlainPage is a Chrome extension that rewrites dense pages (benefit rules, insurance letters, privacy policies, medicine leaflets) in plainer words, right on the page. It runs entirely in your browser. No text leaves your machine and there's no server or API key.

## Why

Official pages are full of phrases like "prior to", "in accordance with" and "notwithstanding", and sentences that run past 40 words. Two sets of guidance shaped what PlainPage does:

- W3C's [Making Content Usable for People with Cognitive and Learning Disabilities](https://www.w3.org/TR/coga-usable/) asks for common words, fewer acronyms, short sentences and clear structure.
- The US [Federal Plain Language Guidelines](https://digital.gov/guides/plain-language) suggest sentences of about 15 to 20 words, the key information first, and everyday words in place of legal ones.

## What it does

- Click the toolbar button to simplify the whole page, or right-click a selection and pick "Simplify selection with PlainPage".
- It swaps 80+ bureaucratic phrases for everyday words, keeping capitals intact. In concise mode it also splits long sentences at safe clause boundaries.
- The result opens in an overlay with the key points first, the reading grade level and reading time before and after, and highlights on every changed phrase (hover one to see the original).
- You can change the text size, turn highlights off, or turn on a focus band that follows the paragraph under your mouse. "Restore original" or Escape closes it.
- `sandbox.html` lets you paste any text and try it without a web page.

It's a set of fixed rules, not an AI model, so it won't make things up. It also won't catch every hard phrase.

## Install it from source

You need Node 22.12 or newer.

```bash
npm ci
npm run build
```

Then open `chrome://extensions`, turn on Developer mode, click "Load unpacked" and pick the `dist` folder. Each CI run also uploads a built `dist` as an artifact called `plainpage-extension`.

## Permissions

PlainPage asks for as little as it can. `activeTab` and `scripting` let it read the current tab only when you click the button or the menu item. It has no host permissions and no content scripts that run on their own. `contextMenus` adds the right-click item, and `storage` keeps your reader preferences. See [SECURITY.md](SECURITY.md) for more.

## Development

```bash
npm run dev            # the paste sandbox on http://localhost:4314
npm run typecheck
npm run test:coverage  # fails below the thresholds in vite.config.ts
npm run build
```

CI runs those on Node 22 and 24, checks the built extension, and runs `npm audit`, `npm audit signatures`, zizmor on the workflows and gitleaks, plus CodeQL and OpenSSF Scorecard once the repo is public.

## License

MIT
