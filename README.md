# MyJobFinder 2.2 — UAE personal career dashboard

Live site: https://thisura997.github.io/myjobfinder/

## What's included
- UAE-focused employer feeds (public Greenhouse, Lever, Ashby, SmartRecruiters, Workable boards) plus Arbeitnow and Remotive.
- Search and role/location filters for analyst, operations, administration, office, document controller, records, coordination and support roles.
- Experience filters: internships, graduates, 0–1, 1–2, 2–3, 3–4, 4–5 years, and unspecified.
- Monthly AED salary filters, including undisclosed salary; on-site/hybrid/remote filters.
- Posted-date presets (last hour through last year) and custom dates; unspecified dates remain clearly labeled.
- Saved jobs, application status, application dates, notes, manual jobs, CSV export, JSON backup/restore, and optional new-listing highlights.
- Source attribution, original application links, source-date labels, and basic scam red flags.
- Links to live LinkedIn, Indeed UAE, and Google job searches for broader discovery.

## How updates work
GitHub Actions workflow `.github/workflows/daily-jobs.yml` runs three times a day around 08:15, 14:15 and 20:15 UAE time (scheduling can be delayed). It can also be triggered manually under **Actions → Refresh job listings → Run workflow**. The Python script writes `data/jobs.json` and commits it if changed. The frontend fetches the file on each page load.

Public employer board identifiers are in `data/boards.json`. Add a board only after verifying its public career-board slug. Jobs must explicitly list a UAE location. Worldwide-only remote jobs are not assumed UAE-eligible. Job posting dates are not fabricated; unknown dates are displayed as unknown. No fake job records are generated. Missing salary is not guessed.

## Limits and privacy
This is a static, browser-only personal app. Saved jobs, application tracking, notes, and settings are stored in **this browser's localStorage**, not synchronized across devices. Export a JSON backup regularly. Browser notifications work only while the site is open, and there are no background email alerts or user accounts. Supabase-backed cross-device sync and authenticated scheduled alerts require additional infrastructure and credentials.

Some public feeds have limited UAE coverage. ATS boards can change or rate-limit access. A green GitHub workflow means the collector ran, not that it found jobs. Job links can expire after collection; confirm availability and requirements on the employer site. The 'Report expired' control records a local warning, not a remote link validation. Avoid jobs that request recruitment fees or sensitive personal information prematurely.

## Development
- Frontend: `index.html`, `style.css`, `app.js` (no build step)
- Collector: `scripts/update_jobs.py` (Python 3.12 standard library)
- Boards: `data/boards.json`
- Output: `data/jobs.json`
- Workflow: `.github/workflows/daily-jobs.yml`

Run `python scripts/update_jobs.py` locally to refresh listings, then open `index.html` through a local static server for testing.
## Version 2.1 source expansion
The employer-board directory now includes 19 company boards, including publicly indexed UAE roles at AECOM, Ghobash Group, BESIX, MIRA, AHS, Rentokil Initial, BlackStone eIT, and other employers. SmartRecruiters and Workable were added to the collector. Job matching covers administration, contracts, document control, procurement, logistics, HR operations, customer support, and related roles. Counts depend on active source postings, network access and filters; no minimum count is guaranteed.

## Standalone features (2.2)
- Installable web app manifest and service worker for cached dashboard files and previously loaded listings; first visit requires internet. Browser installation support varies, and no app icon assets are bundled yet.
- Local keyword-based job match scores and simple synonym-aware search (not AI, and scores are heuristic).
- Application overview: tracked, applied, interviews/offers, follow-ups due, and interview rate.
- Per-application follow-up dates and downloadable iCalendar (.ics) calendar events.
- Browser-local profile preferences, manual jobs, saved listings, and JSON backup/restore.
- No ChatGPT subscription, OpenAI API, or paid AI service is required to run the app. GitHub Actions updates the public jobs JSON on its schedule, subject to GitHub's rules and source availability.

### Not yet included
Background email/push notifications when the website is closed, secure cross-device cloud sync, CV upload/analysis, and automated verification that every original job link is active. These need separate privacy, service and reliability work. Browser-local data will not automatically synchronize between devices. The PWA caches previously viewed content, not new jobs while offline.

## Additional trusted job discovery websites
The dashboard links to official Emirates Group, Dubai Airports, Dubai Careers (government), and Emaar career portals, plus Bayt, Naukrigulf, and GulfTalent. These are **external discovery links only**; their listings are not automatically collected or presented as verified imports. Automated imports remain limited to the existing supported public ATS feeds and APIs. Any future provider must be assessed for authorized access, source accuracy and rate limits before integration.

## 60 UAE employer and government portals
A searchable directory in `data/career-portals.json` includes Majid Al Futtaim, Al Tayer, Al-Futtaim, ADNOC, airlines, banks, real estate, hospitality, technology and government portals. Some links are official company homepages rather than direct vacancy pages; follow their Careers links. Directory links are not automated job imports, and the existence of a listed portal does not imply an open UAE vacancy. The directory is editable without any ChatGPT dependency. Before adding automated collection from any new source, verify permission, supported APIs and actual UAE postings.

## Job discovery hub
The 60-employer directory supports searching by job title/skill and UAE location, plus links to Google indexed results, LinkedIn UAE, Indeed UAE, and employer-specific searches. Each employer has a direct official portal link and a 'Find vacancies' search link. These are **external live searches**, not scraped or automatically collected job records. The 57-job (or later) imported count refers only to `data/jobs.json`. Search results may include stale or non-official indexed pages; verify each vacancy at the employer before applying. No API credentials or ChatGPT service are needed for the directory.
