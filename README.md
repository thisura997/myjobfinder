# MyJobFinder — Standalone UAE Job Portal

A browser-based, independently hosted job dashboard for entry-level **Business Analyst**, **Data Analyst**, and **Operations Coordinator** vacancies in **Dubai**, **Abu Dhabi**, and **Remote UAE**. Salary is unrestricted.

## What works
- Search, location/role filters, newest/company sort
- Save jobs and track applications (Applied / Interview / Offer / Rejected / Withdrawn) with notes
- Add jobs manually
- Automated daily ingestion from public Arbeitnow and Remotive job APIs
- Static hosting; no ChatGPT subscription or AI API needed
- Browser-local storage for saved jobs, application status, and manually added jobs

## Important limitations
- **Public APIs may provide few or zero UAE-specific jobs.** The feed starts empty and is not populated with fake listings. The collector filters to target roles, locations, and likely junior-level jobs. Source coverage is incomplete and can change.
- Daily GitHub Actions refresh is *best effort*: scheduled runs can be delayed, paused on inactive repositories, or fail if an upstream API changes.
- Remote positions are only included if the feed indicates UAE/global eligibility; verify eligibility with the employer.
- Salary filtering is omitted because public feeds rarely provide reliable monthly AED salary.
- No automatic applications are submitted. The Apply button opens the employer's posting.
- Saved jobs/application tracking are in your browser's localStorage; they do not sync across devices and clearing browser data removes them. Export/backup and account sync are future upgrades.
- No automatic email alerts; visit the site for daily refreshed listings.

## Run locally
1. Install Python 3.
2. In this folder run `python scripts/update_jobs.py` to attempt to collect jobs.
3. Run `python -m http.server 8000`.
4. Open `http://localhost:8000`. (Opening `index.html` directly via file:// may block loading the feed.)

## Deploy free using GitHub Pages
1. Create a GitHub repository (e.g. `myjobfinder`) and upload **all files**, including `.github/workflows/daily-jobs.yml`.
2. Go to repository **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, `main`, `/ (root)`, Save.
3. Visit `https://YOUR_USERNAME.github.io/myjobfinder/` after Pages deploys.
4. Go to **Actions → Refresh job listings → Run workflow** once to populate the feed. Then the workflow is scheduled every day at **04:15 UTC (08:15 UAE)**.
5. If GitHub Actions cannot push: **Settings → Actions → General → Workflow permissions → Read and write permissions**. The workflow declares `contents: write` but repository policy can override.
6. If GitHub Pages is not available for a private repository on your plan, use a public repository **without private data**. All files in this package are public-safe, but do not commit CVs, credentials or application notes.

## Security and data
- External links use `rel=noopener noreferrer`.
- Job title/company fields are escaped before rendering.
- No account passwords, CVs, or personal application data are uploaded to GitHub.
- Only public job listings are written to `data/jobs.json`.
- Check employer domains and never pay recruitment fees.
- The job collector does not scrape Indeed or LinkedIn or bypass their restrictions.

## Cost and independence
GitHub Pages and GitHub Actions have free allowances subject to GitHub's current terms. The app needs no ChatGPT plan. Hosting/API availability may change.

## Future enhancements
A real user account, multi-device syncing, email alerts, more licensed UAE job APIs, export/import backups, and transparent matching scores.
