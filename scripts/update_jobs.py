#!/usr/bin/env python3
'''Collect permitted public job feeds, normalize and deduplicate; keep up to 30 days.'''
import json, re, urllib.request, datetime, pathlib, html
OUT=pathlib.Path(__file__).resolve().parents[1]/'data/jobs.json'
NOW=datetime.datetime.now(datetime.timezone.utc)
HEAD={'User-Agent':'MyJobFinder/1.0 (personal job aggregator; public API)','Accept':'application/json'}

KEYS = (
    # Business and data analysis
    'business analyst',
    'data analyst',
    'junior analyst',
    'reporting analyst',
    'business intelligence analyst',
    'bi analyst',
    'operations analyst',
    'graduate analyst',
    'mis analyst',
    'mis executive',

    # Operations
    'operations coordinator',
    'operations assistant',
    'operations executive',
    'business operations',
    'operations administrator',

    # Administration
    'administrator',
    'administration',
    'administrative assistant',
    'administrative officer',
    'admin assistant',
    'admin officer',
    'admin executive',
    'admin coordinator',
    'office administrator',
    'office assistant',
    'office coordinator',
    'office executive',
    'office support',
    'administrative coordinator',
    'general administrator',
    'project administrator',
    'project coordinator',
    'site administrator',
    'department coordinator',

    # Document control and records
    'document controller',
    'document control assistant',
    'document control coordinator',
    'document control officer',
    'junior document controller',
    'records coordinator',
    'records administrator',
    'records officer',
    'filing clerk',
    'data entry clerk',
    'data entry operator',

    # Other related roles
    'executive assistant',
    'administration executive',
    'administrative executive',
    'document control',
    'personal assistant',
    'secretary',
    'receptionist',
    'front desk executive',
    'front office assistant',
    'back office executive',
    'back office assistant',
    'support coordinator',
    'business support assistant',
    'administrative support',
)

BAD = (
    'senior', 'principal', 'director', 'head of',
    'lead ', 'manager', 'architect', 'staff ',
    'chief', 'vice president'
)
def fetch(url):
    req=urllib.request.Request(url,headers=HEAD)
    with urllib.request.urlopen(req,timeout=25) as res:return json.load(res)
def ok(title,location,description,remote):
    t=title.lower();l=location.lower();d=description.lower()
    if not any(x in t for x in KEYS) or any(x in t for x in BAD):return False
    if re.search(r'\b(?:[5-9]|1[0-9])\+? years? of experience\b',d):return False
    uae_locations = ('dubai', 'abu dhabi', 'sharjah', 'ajman', 'ras al khaimah',
                     'ras al-khaimah', 'rak', 'fujairah', 'umm al quwain',
                     'umm al-quwain', 'uaq', 'uae', 'united arab emirates')
    return any(place in l for place in uae_locations)
def add(out,source,ident,title,company,location,url,posted,desc,remote):
    if not url or not ok(title,location,desc,remote):return
    out[source+':'+str(ident)]={'id':source+':'+str(ident),'title':title,'company':company,'location':location,'url':url,'posted':posted,'description':re.sub('<[^>]+>',' ',html.unescape(desc))[:1500],'remote':remote,'source':source}
def run():
    out={}
    if OUT.exists():
        try:
            for j in json.loads(OUT.read_text()):out[j['id']]=j
        except (ValueError,KeyError):pass
    try:
        data=fetch('https://www.arbeitnow.com/api/job-board-api')
        for j in data.get('data',[]):
            dt=datetime.datetime.fromtimestamp(j.get('created_at') or NOW.timestamp(),datetime.timezone.utc).isoformat()
            add(out,'Arbeitnow',j.get('slug'),j.get('title',''),j.get('company_name',''),j.get('location',''),j.get('url',''),dt,j.get('description',''),bool(j.get('remote')))
    except Exception as e:print('Arbeitnow unavailable:',e)
    try:
        data=fetch('https://remotive.com/api/remote-jobs?search=analyst&limit=100')
        for j in data.get('jobs',[]):
            add(out,'Remotive',j.get('id'),j.get('title',''),j.get('company_name',''),j.get('candidate_required_location',''),j.get('url',''),j.get('publication_date',''),j.get('description',''),True)
    except Exception as e:print('Remotive unavailable:',e)
    cutoff=NOW-datetime.timedelta(days=30)
    result=[]
    for j in out.values():
        try:
            date=datetime.datetime.fromisoformat(j['posted'].replace('Z','+00:00'))
            if date.tzinfo is None:
                date=date.replace(tzinfo=datetime.timezone.utc)
        except (KeyError, ValueError, TypeError, AttributeError):
            continue
        if date>=cutoff and ok(j['title'],j['location'],j.get('description',''),j.get('remote',False)):
            result.append(j)
    result.sort(key=lambda j:j['posted'],reverse=True)
    OUT.write_text(json.dumps(result[:500],ensure_ascii=False,indent=2)+'\n')
    print('Stored',len(result[:500]),'matching jobs')
if __name__=='__main__':run()
