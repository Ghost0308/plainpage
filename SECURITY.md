# Security policy

## What PlainPage touches

The text of the page you ask it to simplify, and nothing else. It reads that text inside the tab, simplifies it there, and shows the result in an overlay on the same page. Nothing is sent anywhere: the extension has no network code, no analytics and no remote configuration. The only thing it stores is your reader preferences (mode, text size, highlights, focus band) in `chrome.storage.local`. "Copy text" writes the simplified text to the clipboard only when you press it.

## Threat model

| Risk | What PlainPage does |
|---|---|
| An extension that can read every site | No host permissions and no always-on content scripts. `activeTab` gives access to one tab, only after you click the button or the menu item |
| Page text turning into markup | The overlay is built with `textContent` and `createElement` only. Nothing in the extension's code uses `innerHTML`, `eval` or `new Function`, and a test feeds it `<img onerror>` and `<script>` text |
| The page's styles or scripts interfering with the overlay | It lives in a Shadow DOM with its own styles. Its font is loaded from bytes bundled in the extension, so the page's CSP can't block it and nothing is fetched |
| Other extensions or pages sending it commands | The content script only acts on known message types sent by PlainPage itself, and ignores everything else |
| Odd values in storage | Preferences are checked and clamped when loaded, before the text size reaches a style property |
| Script injection into the extension's own pages | The extension pages' CSP is `script-src 'self'; object-src 'none'; base-uri 'none'` |
| A tampered build dependency | There are no runtime dependencies. The only third-party file in the build is the Atkinson Hyperlegible Next font (SIL Open Font License, copy in `licenses/`), taken from a pinned `@fontsource` package. Build tools come from a committed lockfile, CI installs with `npm ci --ignore-scripts` and runs `npm audit` and `npm audit signatures`, and Dependabot waits 7 days before new releases |

Out of scope: a page that is itself malicious can see the overlay (it's in the page) and the "PlainPage Reader" font it adds to the page's font list, and anything else that already has access to your browser profile.

## Reporting a problem

Please don't open a public issue for a security problem. Once the repository is public, report it privately through GitHub instead:

https://github.com/Ghost0308/plainpage/security/advisories/new

I'll reply within 7 days, and if the report checks out I'll aim to ship a fix within 90 days, usually much sooner, and credit you if you'd like that.
