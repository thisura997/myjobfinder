# MyJobFinder 2.1 — UAE personal career dashboard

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
