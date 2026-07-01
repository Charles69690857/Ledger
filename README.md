# Ledger — Deployment Guide

This folder is a complete, ready-to-deploy PWA (Progressive Web App). No build step, no Python, no server code required — it's plain HTML/CSS/JS.

## Files
- `index.html` — entry point
- `app.js` — the app logic (React, loaded via CDN)
- `manifest.json` — tells iOS/Android this is installable
- `service-worker.js` — enables offline use
- `icon-192.png`, `icon-512.png` — home screen icons

## Fastest way to get this on your iPhone: Netlify Drop (no account needed to preview, 2 minutes)
1. Go to https://app.netlify.com/drop
2. Drag the whole `expense-pwa` folder onto the page
3. Netlify gives you a live URL (e.g. `https://random-name.netlify.app`)
4. Open that URL in **Safari** on your iPhone
5. Tap the Share icon → **Add to Home Screen**
6. It now behaves like an app — its own icon, full screen, no browser bar

Note: the free drop is temporary/anonymous. Make a free Netlify account (still free tier) if you want the link to stay permanent and easy to redeploy.

## More permanent option: GitHub Pages (free, tied to your GitHub account)
1. Create a new GitHub repo, e.g. `expense-ledger`
2. Upload all files in this folder to the repo (or `git push` them)
3. In the repo: Settings → Pages → Deploy from branch → `main` → `/root`
4. Your app will be live at `https://<your-username>.github.io/expense-ledger/`
5. Open that link in Safari on your iPhone → Share → Add to Home Screen

GitHub Pages is a good fit for you long-term since you're already comfortable with git, and it makes future updates as easy as a `git push`.

## Important limitation to know about
Your data is stored in the browser's `localStorage`, tied to that specific browser + device. That means:
- It won't sync between your iPhone and your Mac
- Clearing Safari's website data will erase it
- It's not backed up anywhere else

This is fine for a v1 you're just trying out. If you end up using this daily and want it to sync across devices, that's the point where you'd add a real backend (a small database + API) — happy to help with that when you get there.
