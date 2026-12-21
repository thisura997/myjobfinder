#!/usr/bin/env python3
"""MyJobFinder v2.1: UAE jobs from public employer ATS boards and permitted APIs."""
import datetime as dt
import html
import json
import pathlib
import re
import time
import urllib.error
import urllib.request
from urllib.parse import urlsplit

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "jobs.json"
NOW = dt.datetime.now(dt.timezone.utc)
HEAD = {"User-Agent": "MyJobFinder/2.1 (personal UAE job dashboard)", "Accept": "application/json"}
BOARD_FILE = ROOT / "data" / "boards.json"
ROLES = (
    "analyst", "analytics", "administrat", "administrator", "admin assistant",
    "admin officer", "admin executive", "admin coordinator", "office assistant",
    "office coordinator", "office executive", "office support", "office manager",\n    "office administrator", "office administration", "administrative assistant",\n    "administrative officer", "administrative coordinator", "contracts administrator",
    "document control", "document controller", "records coordinator", "records officer",
    "records administrator", "data entry", "receptionist", "secretary",
    "executive assistant", "personal assistant", "operations coordinator",
    "operations assistant", "operations executive", "operations associate",
    "operations support", "business operations", "project coordinator",
    "project assistant", "project administrator", "pmo", "business support",\n    "customer service", "customer support", "hr coordinator", "hr assistant",\n    "hr operations", "procurement assistant", "procurement coordinator",\n    "logistics coordinator", "logistics assistant", "planning assistant",\n    "sales support", "sales coordinator", "team assistant", "facilities coordinator",\n    "operations officer", "operations administrator", "business analyst", "data analyst",
    "reporting", "mis executive", "mis officer", "graduate programme",
)
EXCLUDE = re.compile(r"\b(senior|principal|director|head of|vice president|vp|chief|lead|staff|architect|general manager|regional manager)\b", re.I)
UAE = ("dubai", "abu dhabi", "sharjah", "ajman", "ras al khaimah", "ras al-khaimah",
       "fujairah", "umm al quwain", "umm al-quwain", "united arab emirates", "uae", "al ain")
EXP = re.compile(r"\b(\d{1,2})\s*(?:-|to|–)\s*(\d{1,2})\s*years?\b|\b(\d{1,2})\s*\+?\s*years?\s+(?:of\s+)?experience\b", re.I)

def get(url):
    req = urllib.request.Request(url, headers=HEAD)
    with urllib.request.urlopen(req, timeout=20) as response:
        return json.load(response)

def plain(s):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]*>", " ", html.unescape(str(s or "")))).strip()

def date_value(value):
    if isinstance(value, (float, int)):
        value = dt.datetime.fromtimestamp(value / (1000 if value > 10**11 else 1), dt.timezone.utc)
    elif value:
        try:
            value = dt.datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        except ValueError:
            return None
    else:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=dt.timezone.utc)
    return value.astimezone(dt.timezone.utc)

def experience(text, title):
    t = title.lower()
    if "intern" in t:
        return "Internship", 0, 0
    if any(w in t for w in ("graduate", "trainee", "fresh")):
        return "Fresh graduate", 0, 0
    m = EXP.search(text[:6500])
    if m:
        lo = int(m.group(1) or m.group(3))
        hi = int(m.group(2) or m.group(3))
        return f"{lo}–{hi} years" if lo != hi else f"{lo} years", lo, hi
    return "Not specified", None, None

def arrangement(location, remote, workplace):
    w = str(workplace or "").lower()
    if "hybrid" in w or "hybrid" in location.lower():
        return "Hybrid"
    if remote or "remote" in w or "remote" in location.lower():
        return "Remote"
    if "site" in w or "office" in w:
        return "On-site"
    return "Not specified"

def is_uae(location, description):
    l = str(location or "").lower()
    if any(place in l for place in UAE):
        return True
    # Description may mention the UAE only incidentally. Do not infer eligibility from it.
    return False

def salary_info(raw):
    if not isinstance(raw, dict):
        return None, None, None
    currency = str(raw.get("currency") or raw.get("currencyCode") or "").upper()
    interval = str(raw.get("interval") or "").lower()
    lo, hi = raw.get("min"), raw.get("max")
    if lo is None:
        lo = raw.get("minValue")
        hi = raw.get("maxValue")
    try:
        lo = float(lo)
        hi = float(hi if hi is not None else lo)
    except (TypeError, ValueError):
        return None, None, None
    if currency not in ("AED", "د.إ"):
        return None, None, None
    if "year" in interval or "annual" in interval:
        lo, hi = lo / 12, hi / 12
    elif "month" not in interval:
        return None, None, None
    return round(lo), round(hi), "AED/month"

def add(rows, source, company, j):
    title, loc, url = plain(j.get("title")), plain(j.get("location")), str(j.get("url") or "")
    if not title or not url.startswith("https://") or not is_uae(loc, j.get("description", "")):
        return
    if not any(word in title.lower() for word in ROLES) or EXCLUDE.search(title):
        return
    description = plain(j.get("description"))[:5000]
    exp_label, exp_min, exp_max = experience(description, title)
    if exp_min is not None and exp_min > 5:
        return
    posted = date_value(j.get("posted"))
    if posted and (posted > NOW + dt.timedelta(days=1) or posted < NOW - dt.timedelta(days=365)):
        return
    pay_min, pay_max, pay_unit = salary_info(j.get("salary"))
    ident = str(j.get("id") or urlsplit(url).path)
    key = source + ":" + ident
    rows[key] = {
        "id": key, "title": title, "company": company, "location": loc,
        "url": url, "posted": posted.isoformat() if posted else None,
        "dateStatus": "Verified source date" if posted else "Date not provided",
        "description": description[:1800], "remote": bool(j.get("remote")),
        "arrangement": arrangement(loc, j.get("remote"), j.get("workplace")),
        "experience": exp_label, "experienceMin": exp_min, "experienceMax": exp_max,
        "salaryMin": pay_min, "salaryMax": pay_max, "salaryUnit": pay_unit,
        "source": source, "sourceType": "Employer ATS" if source in ("Greenhouse", "Lever", "Ashby", "SmartRecruiters", "Workable") else "Public feed",
        "checkedAt": NOW.isoformat(), "status": "Listed on source at last check",
        "warnings": ["Check eligibility requirements and employer identity before applying"] if "uae national" in (title + " " + description[:300]).lower() else []
    }

def collect_ats(rows, boards):
    for provider, company, slug in boards:
        try:
            if provider == "greenhouse":
                data = get(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true")
                for j in data.get("jobs", []):
                    add(rows, "Greenhouse", company, {
                        "id": j.get("id"), "title": j.get("title"),
                        "location": (j.get("location") or {}).get("name", ""),
                        "url": j.get("absolute_url"), "posted": j.get("first_published"),
                        "description": j.get("content", "")
                    })
            elif provider == "lever":
                data = get(f"https://api.lever.co/v0/postings/{slug}?mode=json")
                if not isinstance(data, list):
                    raise ValueError("Unexpected Lever response")
                for j in data:
                    categories = j.get("categories") or {}
                    add(rows, "Lever", company, {
                        "id": j.get("id"), "title": j.get("text"),
                        "location": categories.get("location", ""),
                        "url": j.get("hostedUrl"), "posted": j.get("createdAt"),
                        "description": j.get("descriptionPlain") or j.get("description"),
                        "remote": j.get("workplaceType") == "remote",
                        "workplace": j.get("workplaceType"), "salary": j.get("salaryRange")
                    })
            elif provider == "ashby":
                data = get(f"https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true")
                for j in data.get("jobs", []):
                    if j.get("isListed") is False:
                        continue
                    salary = None
                    for tier in (j.get("compensation") or {}).get("compensationTiers", []):
                        for component in tier.get("components", []):
                            if component.get("compensationType") == "Salary":
                                salary = component
                                break
                    add(rows, "Ashby", company, {
                        "id": j.get("id") or j.get("jobUrl"), "title": j.get("title"),
                        "location": j.get("location"), "url": j.get("jobUrl"),
                        "posted": j.get("publishedAt"), "description": j.get("descriptionPlain"),
                        "remote": j.get("isRemote"), "workplace": j.get("workplaceType"),
                        "salary": salary
                    })
            elif provider == "smartrecruiters":
                offset = 0
                while offset < 500:
                    data = get(f"https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100&offset={offset}")
                    items = data.get("content", [])
                    for j in items:
                        location = j.get("location") or {}
                        parts = [location.get("city"), location.get("region"), location.get("country")]
                        loc = ", ".join(str(x) for x in parts if x)
                        add(rows, "SmartRecruiters", company, {
                            "id": j.get("id"), "title": j.get("name"),
                            "location": loc,
                            "url": f"https://jobs.smartrecruiters.com/{slug}/{j.get('id')}",
                            "posted": j.get("releasedDate") or j.get("createdOn"),
                            "description": j.get("jobAd", {}).get("sections", {}).get("jobDescription", {}).get("text", ""),
                            "workplace": j.get("workplaceType")
                        })
                    offset += len(items)
                    if len(items) < 100:
                        break
            elif provider == "workable":
                data = get(f"https://apply.workable.com/api/v1/widget/accounts/{slug}?details=true")
                items = data.get("jobs", [])
                for j in items:
                    locdata = j.get("location") or {}
                    if isinstance(locdata, dict):
                        loc = ", ".join(str(locdata.get(k)) for k in ("city", "region", "country") if locdata.get(k))
                    else:
                        loc = str(locdata)
                    if not loc and j.get("locations"):
                        loc = ", ".join(str(x.get("city") or x.get("country") or "") for x in j["locations"] if isinstance(x, dict))
                    shortcode = j.get("shortcode") or j.get("id")
                    add(rows, "Workable", company, {
                        "id": shortcode, "title": j.get("title"),
                        "location": loc,
                        "url": j.get("url") or f"https://apply.workable.com/{slug}/j/{shortcode}/",
                        "posted": j.get("published_on") or j.get("publishedAt"),
                        "description": j.get("description") or j.get("description_text") or "",
                        "workplace": j.get("workplace_type") or j.get("workplaceType")
                    })
            print(f"{provider}/{slug}: checked")
        except (urllib.error.URLError, ValueError, TypeError, KeyError) as e:
            print(f"{provider}/{slug}: unavailable ({e})")
        time.sleep(0.4)

def collect_public(rows):
    try:
        data = get("https://www.arbeitnow.com/api/job-board-api")
        for j in data.get("data", []):
            add(rows, "Arbeitnow", j.get("company_name", ""), {
                "id": j.get("slug"), "title": j.get("title"),
                "location": j.get("location"), "url": j.get("url"),
                "posted": j.get("created_at"), "description": j.get("description"),
                "remote": j.get("remote")
            })
    except Exception as e:
        print("Arbeitnow unavailable:", e)
    for search in ("analyst", "operations", "administration"):
        try:
            data = get(f"https://remotive.com/api/remote-jobs?search={search}&limit=100")
            for j in data.get("jobs", []):
                add(rows, "Remotive", j.get("company_name", ""), {
                    "id": j.get("id"), "title": j.get("title"),
                    "location": j.get("candidate_required_location"), "url": j.get("url"),
                    "posted": j.get("publication_date"), "description": j.get("description"),
                    "remote": True, "workplace": "Remote"
                })
        except Exception as e:
            print("Remotive unavailable:", e)

def run():
    rows = {}
    boards = json.loads(BOARD_FILE.read_text(encoding="utf-8"))
    collect_ats(rows, [(b["provider"], b["company"], b["slug"]) for b in boards])
    collect_public(rows)
    # Deduplicate equivalent vacancies published through multiple feeds.
    unique = {}
    for job in sorted(rows.values(), key=lambda j: j.get("posted") or "", reverse=True):
        signature = tuple(re.sub(r"[^a-z0-9]+", "", str(job.get(field, "")).lower())
                          for field in ("company", "title", "location"))
        if signature not in unique:
            unique[signature] = job
    results = list(unique.values())[:1000]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Stored", len(results), "matching UAE jobs")

if __name__ == "__main__":
    run()
