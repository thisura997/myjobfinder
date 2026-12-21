const $=id=>document.getElementById(id);
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let saved=read('mjf_saved',{}),applications=read('mjf_applications',{}),manual=read('mjf_manual',[]),feed=[],tab='all';
const persist=()=>{localStorage.setItem('mjf_saved',JSON.stringify(saved));localStorage.setItem('mjf_applications',JSON.stringify(applications));localStorage.setItem('mjf_manual',JSON.stringify(manual))};
const clean=s=>String(s??'').toLowerCase();
const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function relevant(j){const t=clean(j.title);return ['business analyst','data analyst','operations coordinator','operations assistant','business intelligence analyst','reporting analyst'].some(k=>t.includes(k))}
function locationMatch(j){const loc=clean(j.location),text=clean(j.title+' '+j.description);return loc.includes('dubai')||loc.includes('abu dhabi')||(j.remote&&(/uae|united arab emirates|worldwide|anywhere|global/.test(loc+' '+text)))}
function entryMatch(j){const t=clean(j.title),d=clean(j.description);return !/\b(senior|principal|lead|director|head of|manager|staff|architect)\b/.test(t)&&!/\b([5-9]|1[0-9])\+? years? of experience\b/.test(d)}
function allJobs(){const byId=new Map();[...manual,...feed].forEach(j=>byId.set(j.id,j));return [...byId.values()]}
function render(){
const all=allJobs(),query=clean($('search').value),loc=$('location').value,role=$('role').value;
let jobs=all.filter(j=>(!query||clean([j.title,j.company,j.description,j.location].join(' ')).includes(query))&&(!loc||(loc==='Remote UAE'?j.remote:clean(j.location).includes(clean(loc))))&&(!role||clean(j.title).includes(clean(role))));
if(tab==='saved')jobs=jobs.filter(j=>saved[j.id]);if(tab==='applied')jobs=jobs.filter(j=>applications[j.id]);
jobs.sort((a,b)=>$('sort').value==='company'?a.company.localeCompare(b.company):new Date(b.posted||0)-new Date(a.posted||0));
$('jobCount').textContent=all.length;$('savedCount').textContent=Object.keys(saved).length;$('appCount').textContent=Object.keys(applications).length;
$('sectionTitle').textContent={all:'Discover jobs',saved:'Saved jobs',applied:'Application tracker'}[tab];
$('empty').hidden=jobs.length>0;
$('jobs').innerHTML=jobs.map(j=>{const app=applications[j.id];return `<article class="job"><div><h3>${escapeHtml(j.title)}</h3><div class="meta"><b>${escapeHtml(j.company)}</b> · ${escapeHtml(j.location)} · ${escapeHtml(j.posted?new Date(j.posted).toLocaleDateString():'Date unknown')}</div><div style="margin-top:9px"><span class="pill">${j.remote?'Remote':'On-site / hybrid'}</span><span class="pill">${escapeHtml(j.source||'Manual')}</span></div>${app?`<div class="notes"><label>Application status<select data-status="${escapeHtml(j.id)}">${['Applied','Interview','Offer','Rejected','Withdrawn'].map(s=>`<option ${app.status===s?'selected':''}>${s}</option>`).join('')}</select></label><label style="margin-top:10px">Notes<textarea data-notes="${escapeHtml(j.id)}" rows="2">${escapeHtml(app.notes||'')}</textarea></label></div>`:''}</div><div class="actions"><button class="secondary" data-save="${escapeHtml(j.id)}">${saved[j.id]?'★ Saved':'☆ Save'}</button><button class="secondary" data-apply="${escapeHtml(j.id)}">${app?'Remove tracker':'+ Track application'}</button><a href="${escapeHtml(j.url)}" target="_blank" rel="noopener noreferrer">Apply ↗</a></div></article>`}).join('');
}
$('jobs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const id=b.dataset.save||b.dataset.apply;if(!id)return;if(b.dataset.save){saved[id]?delete saved[id]:saved[id]=true}else{applications[id]?delete applications[id]:applications[id]={status:'Applied',notes:''}}persist();render()});
$('jobs').addEventListener('change',e=>{const id=e.target.dataset.status;if(id&&applications[id]){applications[id].status=e.target.value;persist()}});
$('jobs').addEventListener('input',e=>{const id=e.target.dataset.notes;if(id&&applications[id]){applications[id].notes=e.target.value;persist()}});
['search','location','role','sort'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',render));
$('clear').onclick=()=>{$('search').value='';$('location').value='';$('role').value='';$('sort').value='newest';render()};
['all','saved','applied'].forEach(name=>$(name+'Tab').onclick=()=>{tab=name;document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));$(name+'Tab').classList.add('active');render()});
$('addJob').onclick=()=>$('editor').showModal();$('cancel').onclick=()=>$('editor').close();
$('jobForm').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));manual.unshift({id:'manual-'+Date.now(),title:d.title,company:d.company,location:d.location,url:d.url,description:d.notes,source:'Manual',posted:new Date().toISOString(),remote:/remote/i.test(d.location)});persist();e.target.reset();$('editor').close();render()};
async function load(){try{const response=await fetch('data/jobs.json?ts='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();feed=(Array.isArray(data)?data:[]).filter(j=>j.id&&j.url&&relevant(j)&&locationMatch(j)&&entryMatch(j));$('updated').textContent='Daily feed · '+feed.length+' matching imported listings · Updated on page refresh'}catch(err){$('updated').textContent='Feed unavailable — manually added jobs still work'}render()}
load();