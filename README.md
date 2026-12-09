# ED BUBBLE

Companion app for **Elite Dangerous** on Windows. It reads the game's live data (Journal, `Status.json`, `NavRoute.json`, `Cargo.json`, `Market.json`…), generates information and images, and shows them on a second PC screen.

> Status: **0.2.0-alpha — Windows app, delivery 1 (live data, read-only).** See `app/README.md` to run it.
>
> Touch Portal support has been removed from this project (a restorable copy lives in `backup-pre-touchportal/`).

## Layout

```
core/                      Data engine (model, journal tailer, status reader, Powerplay…)
core/services/             Journal tailer, Status.json decoder, Powerplay control/ranks
app/                       Electron Windows app (own package.json; run `npm install` + `npm start` there)
```

## Commands

```bash
npm test                              # runs app/test/run-tests.js
```

## Environment variables

| Variable | Purpose |
|---|---|
| `ED_JOURNAL_FOLDER` | Overrides the Journal folder (default `%USERPROFILE%\Saved Games\Frontier Developments\Elite Dangerous`) |

## Roadmap

F0 setup → F1 data core as its own module → F2 Electron app with tray → F3 first generated image (Powerplay progress bar) → F4 control → F5 second-screen views → F6 installer and v1.0.0-beta → F7 web client (PWA), external data.

## License

GNU General Public License v3.0 or later (GPL-3.0-or-later). See `LICENSE` and `THIRD_PARTY_NOTICES.md`.

Copyright (C) 2026 Adder (Adderloops). This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.

Versions released before 24 November 2026 (up to and including 0.7.0-beta.2) were published under the MIT License and remain available under it. Unofficial fan project, not affiliated with Frontier Developments.
