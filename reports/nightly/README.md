# Nightly playtest reports

One file per night, written by a scheduled Claude session that plays two of Clover's careers with
`tests/play-career.js` (different strategies, one computer and one phone) and runs `npm test`.

Each report has: what was played and how it went, bugs (with steps to reproduce), and suggested
features (options and trade-offs, for Eli to decide). The `.json` files next to each report are the
raw run summaries. These reports live on the `claude/nightly-playtest` branch only.
