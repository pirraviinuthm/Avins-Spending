# Daily Spend

A minimal, iOS-style spending tracker that runs in the browser.

- **Today**: log a purchase in a few taps (amount, category, Need/Want, payment). Items you buy often appear as one-tap *Quick add* chips.
- **Month**: total vs budget, projected month-end spend, daily chart, budget status per category, Need vs Want, auto-written insights, and every entry (tap one to edit).
- **Year**: monthly chart against your budget, estimated savings, top categories, and insights.
- **Settings**: income, savings goal, categories and budgets, plus backup, restore and CSV export.

## Privacy

Your spending is stored **only in your browser on your device** (`localStorage`).
Nothing is sent anywhere, and this repository contains only the app's code, never your data.

Back up from **Settings → Back up data** now and then. To use it on both your phone and laptop,
back up on one device and choose **Restore / merge** on the other. Entries are combined by ID, so nothing is duplicated.

## Install as an app

- **iPhone**: open the site in Safari → Share → *Add to Home Screen*.
- **Android**: Chrome menu → *Install app*.
- **Desktop**: use the install icon in Chrome or Edge's address bar.

Once installed, it opens full-screen and works offline.

## Tech

Plain HTML, CSS and JavaScript. No build step and no dependencies. Hosted on GitHub Pages (HTTPS).
To ship an update, bump `CACHE` in `sw.js` so installed copies pick up the new files.
