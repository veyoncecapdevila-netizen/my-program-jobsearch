# Filing — Command Center

A personal productivity platform covering job search, deadlines, contacts, weekly goals, a daily log, and personal finances — all in one place. Runs entirely in your browser, installable as a real app on desktop and mobile.

**[Live demo](#)** — replace with your GitHub Pages link once deployed

![Dashboard](screenshots/dashboard.png)

## Why I built this

I got tired of tracking my job search across sticky notes, random spreadsheets, and memory. So I designed and directed the build of a system that does it properly: application tracking with auto-flagging for stale applications, AI-generated interview prep personalized to my own accomplishments, contact follow-up reminders, a weekly goal tracker, a running daily log that turns into resume bullets, and a simple ledger — all self-hosted, no subscription, no third party holding my data.

## Features

- **Applications** — tracked alphabetically, grouped by status (Applied, Interview, 2nd Interview, Offer, Denied), auto-flags anything with no response after 2+ weeks
- **Interview Prep** — auto-generates likely questions and answer approaches personalized to your logged accomplishments the moment an application moves to "Interview"
- **Contacts** — professional network tracking with follow-up reminders sorted by urgency
- **Deadlines** — tracks anything time-sensitive, with one click to add it straight to Google Calendar with reminders
- **Goals** — a weekly application target with live progress, plus a simple task checklist
- **Daily Log** — free-form journaling (typed or voice-dictated) that you can selectively turn into resume bullets, interview feedback, or new skills
- **Ledger** — income/expense tracking with a running balance
- **Self-checking notifications** — the app checks itself for upcoming deadlines, overdue follow-ups, and goal progress, and notifies you directly through the browser
- **Direct Google integration** — connect your own account to see your calendar and inbox right on the dashboard, no AI involved
- **Installable** — add it to your home screen or desktop as a real app (PWA)

![Navigation](screenshots/navigation.png)

## Setup

1. Clone or download this repo
2. *(Optional)* Get a free Anthropic API key at [console.anthropic.com](https://console.anthropic.com) to enable AI-generated interview prep, resume bullets, and grammar cleanup — add it in the app's Settings tab
3. *(Optional)* Set up a free Google OAuth Client ID at [console.cloud.google.com](https://console.cloud.google.com) (enable the Calendar and Gmail APIs) to connect your calendar and inbox — add it in Settings
4. Open `index.html` in a browser, or host it via GitHub Pages for the full installable-app experience

Nothing is required to use the core tracking features — the API keys only unlock the AI and Google-connected extras.

![Settings](screenshots/settings.png)

## Tech

- Vanilla HTML, CSS, and JavaScript — no framework, no build step, no dependencies
- `localStorage` for data persistence (everything stays in your browser)
- Anthropic API for AI-generated content (optional, user-supplied key)
- Google Identity Services + Calendar/Gmail APIs for direct calendar/email access (optional, user-supplied credentials)
- Browser Notifications API for self-checking reminders
- Progressive Web App (installable, offline-capable via service worker)

## Project structure

```
index.html                — markup
style.css                  — all styling
manifest.json          — PWA manifest
service-worker.js  — offline caching
icon-192.png / icon-512.png — app icons

js/
  state.js               — shared state and utility helpers
  storage.js           — localStorage persistence
  navigation.js       — tab switching and dropdown menus
  applications.js    — job application tracking
  deadlines.js         — deadline tracking + Google Calendar export
  daily-log.js          — journaling, voice dictation, grammar cleanup
  bullet-bank.js      — AI-categorized resume bullets and feedback
  interview-prep.js — auto-generated interview prep
  contacts.js           — professional network + follow-ups
  goals.js                — weekly targets and task checklist
  ledger.js               — income/expense tracking
  dashboard.js         — Today view, stats, and summary export
  google-integration.js — direct Calendar/Gmail via OAuth
  notifications.js   — self-checking browser notifications
  settings.js            — API key and Google Client ID wiring
  main.js                 — entry point, loaded last
```

Split into one file per feature area for readability — each module owns its own render/add/edit/delete logic. Loaded as plain `<script>` tags (not ES modules) so the app still runs by simply opening `index.html` directly, with no local server required.

## Development note

I directed every product and design decision in this project — feature scope, UX, information architecture, bug fixes found through testing — across dozens of iterations. Implementation was done with AI assistance (Claude, Anthropic). I consider this a legitimate and increasingly common way to build software, and I'm upfront about the split: I own the "what" and "why," Claude helped execute the "how."

## License

MIT — see [LICENSE](LICENSE)
