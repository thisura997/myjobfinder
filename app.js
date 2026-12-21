'use strict';
const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let saved=read('mjf_saved',{}),applications=read('mjf_applications',{}),manual=read('mjf_manual',[]),prefs=read('mjf_prefs',{alerts:false,seen:[]}),feed=[],tab='all',installPrompt=null;
const persist=()=>{localStorage.setItem('mjf_saved',JSON.stringify(saved));localStorage.setItem('mjf_applications',JSON.stringify(applications));localStorage.setItem('mjf_manual',JSON.stringify(manual));localStorage.setItem('mjf_prefs',JSON.stringify(prefs))};
const clean=s=>String(s??'').toLowerCase();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const dateOf=j=>{const n=Date.parse(j.posted||'');return Number.isFinite(n)?n:null};
const day=86400000;
const synonyms={admin:['administration','administrative','administrator','office','secretary'],analyst:['analysis','analytics','reporting','business intelligence','data'],document:['document','records','filing','document controller'],operations:['operations','logistics','procurement','supply chain'],coordinator:['coordinator','coordination','project','pmo'],support:['support','assistant','customer service','reception']};
function terms(s){return clean(s).split(/[,;]+/).map(x=>x.trim()).filter(Boolean).slice(0,25)}
function matchScore(j){const words=terms($('targetKeywords').value);if(!words.length)return null;const title=clean(j.title),description=clean(j.description),loc=clean(j.location);let points=0;for(const word of words){const expanded=[word,...Object.values(synonyms).find(g=>g.some(x=>word.includes(x)||x.includes(word)))||[]];if(expanded.some(w=>title.includes(w)))points+=3;else if(expanded.some(w=>description.includes(w)))points+=1;if(expanded.some(w=>loc.includes(w)))points+=1}return Math.min(100,Math.round(points/(words.length*3)*100))}

function notice(message){$('alert').textContent=message;$('alert').hidden=false}
function category(j){const t=clean(j.title);if(/document|records|filing/.test(t))return 'document';if(/analyst|analytics|reporting|business intelligence|\bmis\b/.test(t))return 'analyst';if(/operations|logistics|procurement/.test(t))return 'operations';if(/coordinator|project|pmo/.test(t))return 'coordinator';if(/admin|office|secretary|executive assistant|personal assistant|contracts/.test(t))return 'admin';return 'support'}
function locationMatch(j){const l=clean(j.location);return ['dubai','abu dhabi','sharjah','ajman','ras al khaimah','ras al-khaimah','fujairah','umm al quwain','umm al-quwain','al ain','uae','united arab emirates'].some(x=>l.includes(x))}
function relevant(j){return ['analyst','analytics','administrat','administrator','admin ','office','document control','records','data entry','reception','secretary','executive assistant','personal assistant','operations','coordinator','project','pmo','reporting','mis ','customer service','customer support','hr ','procurement','logistics','planning assistant','sales support','sales coordinator','team assistant','facilities'].some(x=>clean(j.title).includes(x))}
function safeUrl(u){try{const url=new URL(u);return url.protocol==='https:'?url.href:'#'}catch{return '#'}}
function allJobs(){const map=new Map();for(const j of [...feed,...manual])if(j.id)map.set(j.id,j);return [...map.values()]}
function updateJobFilterOptions(){for(const [id,field] of [['company','company'],['jobSource','source']]){const select=$(id),previous=select.value;select.replaceChildren(new Option(id==='company'?'All employers':'All sources',''));for(const name of [...new Set(allJobs().map(j=>j[field]).filter(Boolean))].sort((a,b)=>a.localeCompare(b)))select.add(new Option(name,name));select.value=previous;}}
function filterJobs(){
 const query=clean($('search').value.trim()),loc=$('location').value,company=$('company').value,jobSource=$('jobSource').value,role=$('role').value,exp=$('experience').value,arr=$('arrangement').value,preset=$('datePreset').value;
 const min=Number($('salaryMin').value),max=Number($('salaryMax').value),minOn=$('salaryMin').value!=='',maxOn=$('salaryMax').value!=='';
 const now=Date.now(),days=preset.endsWith('d')?Number(preset.slice(0,-1)):null;
 let jobs=allJobs().filter(j=>{if(company&&j.company!==company)return false;if(jobSource&&j.source!==jobSource)return false;
  if(query){const categoryWords=Object.values(synonyms).find(g=>g.some(w=>w===query));const alternatives=categoryWords||[query];if(!alternatives.some(w=>clean([j.title,j.company,j.description,j.location].join(' ')).includes(w)))return false;}
  const score=matchScore(j);if(score!==null&&score<Number($('minMatch').value))return false;
  if(loc&&(loc==='Remote'?(j.arrangement!=='Remote'&&!j.remote):!clean(j.location).includes(clean(loc))))return false;
  if(role&&category(j)!==role)return false;
  if(arr&&(j.arrangement||'Not specified')!==arr)return false;
  if(exp){
   const low=j.experienceMin,high=j.experienceMax;
   if(exp==='unspecified'){if(low!=null)return false}
   else if(exp==='intern'||exp==='graduate'){if(!clean(j.experience).includes(exp==='intern'?'intern':'graduate'))return false}
   else{const [a,b]=exp.split('-').map(Number);if(low==null||high==null||low>b||high<a)return false}
  }
  const posted=dateOf(j);
  if(preset!=='any'){
   if(posted===null){if(!$('unknownDates').checked)return false}
   else if(preset==='custom'){
    const from=$('dateFrom').value,to=$('dateTo').value;
    if(from&&posted<Date.parse(from+'T00:00:00'))return false;
    if(to&&posted>Date.parse(to+'T23:59:59'))return false;
   }else if(preset==='1h'&&posted<now-3600000)return false;
   else if(preset==='1d'&&posted<now-day)return false;
   else if(days!==null&&posted<now-days*day)return false;
  }
  if(minOn||maxOn){
   if(j.salaryMin==null||j.salaryMax==null){if(!$('unknownSalary').checked)return false}
   else if((minOn&&j.salaryMax<min)||(maxOn&&j.salaryMin>max))return false;
  }
  if(tab==='saved'&&!saved[j.id])return false;
  if(tab==='applied'&&!applications[j.id])return false;
  return true;
 });
 jobs.sort((a,b)=>{const mode=$('sort').value;if(mode==='company')return clean(a.company).localeCompare(clean(b.company));if(mode==='salary')return (b.salaryMax??-1)-(a.salaryMax??-1);if(mode==='match')return (matchScore(b)??0)-(matchScore(a)??0);return (dateOf(b)??0)-(dateOf(a)??0)*(mode==='oldest'?-1:1)});
 if($('sort').value==='oldest')jobs.sort((a,b)=>(dateOf(a)??Infinity)-(dateOf(b)??Infinity));
 return jobs;
}
function risk(j){const t=clean(j.title+' '+(j.description||''));const flags=[];if((prefs.reported||[]).includes(j.id))flags.push('You marked this link as potentially expired');if(/registration fee|pay.*training fee|upfront payment|processing fee/.test(t))flags.push('Possible fee request — verify carefully');if(!/^https:\/\//.test(j.url||''))flags.push('Unverified application URL');return flags.concat(j.warnings||[])}
function render(){
 updateJobFilterOptions();
 const all=allJobs(),jobs=filterJobs();
 $('resultSummary').textContent=jobs.length+' jobs shown out of '+all.length+' imported vacancies. Employer directory links below are separate searches, not imported job cards.';
 $('jobCount').textContent=all.length;$('savedCount').textContent=Object.keys(saved).length;$('appCount').textContent=Object.keys(applications).length;
 $('sectionTitle').textContent={all:'Discover jobs',saved:'Saved jobs',applied:'Application tracker'}[tab];
 $('empty').hidden=jobs.length>0;
 $('empty').textContent=jobs.length?'':(feed.length?'No jobs match the selected filters. '+feed.length+' UAE jobs are in the feed; try Date posted → Any time and reset other filters to view them.':'No UAE jobs have been imported yet. Try external searches below or add a job manually.');
 $('jobs').innerHTML=jobs.map(j=>{
 const app=applications[j.id],posted=dateOf(j),warnings=risk(j),salary=j.salaryMin!=null?'AED '+Number(j.salaryMin).toLocaleString()+'–'+Number(j.salaryMax).toLocaleString()+'/month':'Salary not disclosed';
 const dateLabel=posted?new Date(posted).toLocaleDateString('en-AE',{year:'numeric',month:'short',day:'numeric'}):'Date not provided';
 const newFlag=prefs.alerts&&prefs.newIds&&prefs.newIds.includes(j.id),score=matchScore(j);
 return `<article class="job"><div class="jobbody"><div class="jobtop"><h3>${esc(j.title)}</h3>${newFlag?'<span class="newtag">New</span>':''}${score!==null?'<span class="pill">Match '+score+'%</span>':''}</div><p class="meta"><b>${esc(j.company||'Employer')}</b> · ${esc(j.location||'Location not specified')}</p><p class="meta">Posted: ${esc(dateLabel)} · ${esc(j.experience||'Experience not specified')}</p><div class="tags"><span class="pill">${esc(j.arrangement||'Not specified')}</span><span class="pill">${esc(j.source||'Manual')}</span><span class="pill">${esc(salary)}</span></div><p class="excerpt">${esc((j.description||'').slice(0,320))}</p><p class="verification">${esc(j.status||'Manually added')} · ${esc(j.dateStatus||'Date unverified')}</p>${warnings.map(w=>`<p class="warning">⚠ ${esc(w)}</p>`).join('')}
 ${app?`<div class="tracker"><label>Status <select data-status="${esc(j.id)}">${['Interested','Applied','Assessment','Interview','Offer','Rejected','Withdrawn'].map(s=>`<option ${app.status===s?'selected':''}>${s}</option>`).join('')}</select></label><label>Application date <input type="date" data-appdate="${esc(j.id)}" value="${esc(app.date||'')}"></label><label>Follow-up date <input type="date" data-followup="${esc(j.id)}" value="${esc(app.followup||'')}"></label><label class="wide">Notes <textarea rows="2" data-notes="${esc(j.id)}">${esc(app.notes||'')}</textarea></label></div>`:''}</div>
 <div class="jobactions"><button class="secondary" data-save="${esc(j.id)}">${saved[j.id]?'★ Saved':'☆ Save'}</button><button class="secondary" data-apply="${esc(j.id)}">${app?'Remove tracking':'+ Track'}</button><a href="${esc(safeUrl(j.url))}" target="_blank" rel="noopener noreferrer">Original posting ↗</a><button class="textbutton" data-report="${esc(j.id)}">Report expired</button></div></article>`;
 }).join('');
 renderInsights();
 $('updated').textContent='Daily feed · '+feed.length+' imported UAE listings · '+jobs.length+' shown · Last checked on page refresh';
 const q=$('search').value.trim()||$('role').selectedOptions[0].text.replace('All roles','administration analyst document controller');
 const location=$('location').value||'United Arab Emirates';
 $('linkedInSearch').href='https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(q)+'&location='+encodeURIComponent(location);
 $('indeedSearch').href='https://ae.indeed.com/jobs?q='+encodeURIComponent(q)+'&l='+encodeURIComponent(location);
 $('googleSearch').href='https://www.google.com/search?q='+encodeURIComponent(q+' jobs '+location);
}
$('jobs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.save||b.dataset.apply||b.dataset.report;if(!id)return;if(b.dataset.save){saved[id]?delete saved[id]:saved[id]=true}else if(b.dataset.apply){applications[id]?delete applications[id]:applications[id]={status:'Interested',notes:'',date:''}}else if(b.dataset.report){const j=allJobs().find(x=>x.id===id);if(j){prefs.reported=prefs.reported||[];if(!prefs.reported.includes(id))prefs.reported.push(id);notice('Thanks. This link is marked as potentially expired in your browser; verify it on the employer website.')}}persist();render()});
$('jobs').addEventListener('change',e=>{const id=e.target.dataset.status||e.target.dataset.appdate||e.target.dataset.followup;if(id&&applications[id]){if(e.target.dataset.status)applications[id].status=e.target.value;else if(e.target.dataset.followup)applications[id].followup=e.target.value;else applications[id].date=e.target.value;persist();renderInsights()}});
$('jobs').addEventListener('input',e=>{const id=e.target.dataset.notes;if(id&&applications[id]){applications[id].notes=e.target.value;persist()}});
['search','location','company','jobSource','role','experience','arrangement','datePreset','dateFrom','dateTo','salaryMin','salaryMax','sort','unknownDates','unknownSalary','targetKeywords','minMatch'].forEach(id=>$(id).addEventListener(['search','salaryMin','salaryMax','targetKeywords'].includes(id)?'input':'change',()=>{if(id==='datePreset'){const custom=$('datePreset').value==='custom';$('dateFromWrap').hidden=!custom;$('dateToWrap').hidden=!custom}render()}));
$('searchButton').onclick=()=>{tab='all';setTab();render();$('sectionTitle').scrollIntoView({behavior:'smooth',block:'start'})};
$('clear').onclick=()=>{['search','location','company','jobSource','role','experience','arrangement','salaryMin','salaryMax','dateFrom','dateTo','targetKeywords'].forEach(id=>$(id).value='');$('datePreset').value='30d';$('sort').value='newest';$('minMatch').value='0';$('unknownDates').checked=true;$('unknownSalary').checked=true;$('dateFromWrap').hidden=true;$('dateToWrap').hidden=true;render()};
$('toggleAdvanced').onclick=()=>{const open=document.querySelector('.toolbar').classList.toggle('show-advanced');$('toggleAdvanced').textContent=open?'Fewer filters':'More filters';$('toggleAdvanced').setAttribute('aria-expanded',String(open))};
function setTab(){document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));$(tab+'Tab').classList.add('active')}
['all','saved','applied'].forEach(name=>$(name+'Tab').onclick=()=>{tab=name;setTab();render()});
$('addJob').onclick=()=>$('editor').showModal();$('cancel').onclick=()=>$('editor').close();
$('jobForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(safeUrl(d.url)==='#'){notice('Please enter an HTTPS application URL.');return}manual.unshift({id:'manual-'+Date.now(),title:d.title,company:d.company,location:d.location,url:d.url,description:d.notes,source:'Manual',posted:null,dateStatus:'Date not provided',experience:'Not specified',arrangement:/remote/i.test(d.location)?'Remote':'Not specified',status:'Manually added'});persist();e.target.reset();$('editor').close();render()};
function download(name,body,type){const blob=new Blob([body],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('exportCsv').onclick=()=>{const rows=[['Title','Company','Location','Posted','Experience','Work arrangement','Salary min AED/month','Salary max AED/month','Source','URL','Saved','Application status','Application date','Notes']];for(const j of filterJobs()){const a=applications[j.id]||{};rows.push([j.title,j.company,j.location,j.posted,j.experience,j.arrangement,j.salaryMin,j.salaryMax,j.source,j.url,!!saved[j.id],a.status||'',a.date||'',a.notes||''])}download('myjobfinder-jobs.csv',rows.map(r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')};
$('backup').onclick=()=>download('myjobfinder-backup.json',JSON.stringify({version:2,exportedAt:new Date().toISOString(),saved,applications,manual,prefs},null,2),'application/json');
$('restore').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.version!==2&&!data.saved&&!data.applications)throw Error('Not a MyJobFinder backup');if(!confirm('Restore this backup? It will replace your current saved jobs, applications and manual jobs.'))return;saved=data.saved||{};applications=data.applications||{};manual=Array.isArray(data.manual)?data.manual:[];prefs=data.prefs||{alerts:false,seen:[]};$('targetKeywords').value=prefs.targetKeywords||'';$('minMatch').value=prefs.minMatch||'0';persist();$('dailyAlerts').checked=!!prefs.alerts;render();notice('Backup restored.')}catch(err){notice('Could not restore backup: '+err.message)}e.target.value=''};
$('dailyAlerts').checked=!!prefs.alerts;$('dailyAlerts').onchange=e=>{prefs.alerts=e.target.checked;persist();notice(prefs.alerts?'New jobs will be highlighted on your next visit.':'New job highlights disabled.')};
$('notify').onclick=async()=>{if(!('Notification' in window)){notice('This browser does not support notifications.');return}const permission=await Notification.requestPermission();notice(permission==='granted'?'Notifications enabled while this site is open.':'Browser notifications were not enabled.')};
function renderInsights(){const a=Object.values(applications),count=s=>a.filter(x=>x.status===s).length,applied=a.filter(x=>x.status!=='Interested').length,interviews=count('Interview')+count('Offer'),today=new Date().toISOString().slice(0,10),due=a.filter(x=>x.followup&&x.followup<=today&&!['Rejected','Withdrawn','Offer'].includes(x.status)).length;$('insights').innerHTML=[['Tracked',a.length],['Applied',applied],['Interviews / offers',interviews],['Follow-ups due',due],['Interview rate',applied?Math.round(interviews/applied*100)+'%':'—']].map(([label,value])=>'<div><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></div>').join('');$('followupNotice').textContent=due?due+' follow-up(s) are due. Open Applications to review dates.':'No overdue follow-ups.'}
$('targetKeywords').value=prefs.targetKeywords||'';$('minMatch').value=prefs.minMatch||'0';$('saveProfile').onclick=()=>{prefs.targetKeywords=$('targetKeywords').value;prefs.minMatch=$('minMatch').value;persist();notice('Matching preferences saved on this device.')};
$('exportCalendar').onclick=()=>{const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MyJobFinder//Followups//EN'];for(const [id,a] of Object.entries(applications)){if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(a.followup||''))continue;const j=allJobs().find(x=>x.id===id);const title=('Follow up: '+(j?.title||'Job application')).replace(/[\\\\,;\\n]/g,' ');lines.push('BEGIN:VEVENT','UID:'+encodeURIComponent(id)+'@myjobfinder','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\\.\\d{3}/,'').replace('Z','Z'),'DTSTART;VALUE=DATE:'+a.followup.replace(/-/g,''),'SUMMARY:'+title,'END:VEVENT')}lines.push('END:VCALENDAR');download('myjobfinder-followups.ics',lines.join('\r\n'),'text/calendar;charset=utf-8')};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('installApp').hidden=false});$('installApp').onclick=async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;$('installApp').hidden=true};
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
async function load(){try{const response=await fetch('data/jobs.json?ts='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();localStorage.setItem('mjf_cached_feed',JSON.stringify(data));feed=(Array.isArray(data)?data:[]).filter(j=>j.id&&safeUrl(j.url)!=='#'&&locationMatch(j));const previous=new Set(prefs.seen||[]),fresh=feed.filter(j=>!previous.has(j.id));prefs.newIds=fresh.map(j=>j.id);prefs.seen=feed.map(j=>j.id).slice(0,2000);if(prefs.alerts&&fresh.length){notice(fresh.length+' new UAE job listing(s) found since your last visit.');if('Notification' in window&&Notification.permission==='granted')new Notification('MyJobFinder',{body:fresh.length+' new job listing(s) found.'})}persist()}catch(err){const cached=read('mjf_cached_feed',[]);feed=Array.isArray(cached)?cached.filter(j=>j.id&&safeUrl(j.url)!=='#'&&locationMatch(j)):[];notice('Live job feed unavailable. Showing '+feed.length+' previously loaded listings; check their current availability.')}try{render()}catch(renderError){console.error('Job render failed',renderError);notice('Job data loaded but the display encountered an error. Please refresh the page.')}}
try{render()}catch(err){console.error('Initial render failed',err);notice('The job view could not start. Please refresh this page.')}load();

async function loadPortalDirectory(){
 try{const response=await fetch('data/career-portals.json',{cache:'no-cache'});if(!response.ok)throw Error('Directory unavailable');const portals=await response.json();
 const sector=$('portalSector'),search=$('portalSearch'),jobQuery=$('portalJobQuery'),jobLocation=$('portalJobLocation');
 for(const name of [...new Set(portals.map(p=>p.sector))].sort()){const option=document.createElement('option');option.value=name;option.textContent=name;sector.append(option)}
 const google=q=>'https://www.google.com/search?q='+encodeURIComponent(q);
 function show(){const q=clean(search.value.trim()),s=sector.value,role=jobQuery.value.trim().slice(0,120),place=jobLocation.value;
 const filtered=portals.filter(p=>(!s||p.sector===s)&&(!q||clean(p.name+' '+p.sector).includes(q)));
 $('portalCount').textContent=filtered.length+' of '+portals.length+' employer and government portals · external discovery links, not imported jobs';
 $('portalGoogle').href=google((role||'jobs')+' '+place+' careers apply official');
 $('portalLinkedIn').href='https://www.linkedin.com/jobs/search/?keywords='+encodeURIComponent(role||'jobs')+'&location='+encodeURIComponent(place);
 $('portalIndeed').href='https://ae.indeed.com/jobs?q='+encodeURIComponent(role||'jobs')+'&l='+encodeURIComponent(place);
 $('portalResults').replaceChildren(...filtered.map(p=>{
 const card=document.createElement('div');card.className='portal-link';
 const title=document.createElement('strong');title.textContent=p.name;
 const info=document.createElement('span');info.textContent=p.sector+' · '+(p.linkType==='careers'?'Career page':'Official site');
 const links=document.createElement('div');links.className='portal-actions';
 const official=document.createElement('a');official.href=safeUrl(p.url);official.target='_blank';official.rel='noopener noreferrer';official.textContent='Official portal ↗';
 const find=document.createElement('a');const domain=new URL(p.url).hostname.replace(/^www\\./,'');find.href=google((role||'jobs')+' '+place+' '+p.name+' careers (site:'+domain+' OR site:linkedin.com/jobs)');find.target='_blank';find.rel='noopener noreferrer';find.textContent='Find vacancies ↗';
 links.append(official,find);card.append(title,info,links);return card
 }))}
 for(const el of [search,jobQuery])el.addEventListener('input',show);for(const el of [sector,jobLocation])el.addEventListener('change',show);show()
 }catch(e){$('portalCount').textContent='Employer directory temporarily unavailable.'}
}
loadPortalDirectory();
