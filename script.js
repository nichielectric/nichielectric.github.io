const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);
window.dataLayer=window.dataLayer||[];
const track=(n,p={})=>dataLayer.push({event:n,link:undefined,project:undefined,method:undefined,inquiry_role:undefined,...p});
// Light temperature
const setK=k=>{document.documentElement.dataset.k=k;$('#k').textContent=k+'K';try{localStorage.setItem('k',k)}catch(e){}};
let saved;try{saved=localStorage.getItem('k')}catch(e){}
setK(saved||'2700');$('#k').onclick=()=>setK(document.documentElement.dataset.k==='2700'?'4000':'2700');
// Typewriter
const lines=['Lighting creates the atmosphere.','Light defines the space.','Architectural lighting consultancy · Kuala Lumpur · Since 2007.'];
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){let i=0,n=0,d=1;(function t(){n+=d;$('#type').textContent=lines[i].slice(0,n);let w=d>0?55:25;if(n===lines[i].length){d=-1;w=2200}else if(!n){d=1;i=(i+1)%lines.length}setTimeout(t,w)})()}
// Enter the Space
let entered=false;const open=()=>{$('#spaces').classList.add('open');if(!entered){entered=true;track('space_entered',{method:'scroll_or_button'})}};
$('#enter').onclick=()=>{open();$('#spaces').scrollIntoView()};
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){open();o.disconnect()}},{rootMargin:'0px 0px -30% 0px'}).observe($('#spaces'));
$$('[data-f]').forEach(b=>b.onclick=()=>{$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('.card').forEach(c=>c.hidden=b.dataset.f!=='all'&&c.dataset.cat!==b.dataset.f)});
// TODO: confirm every atmosphere, CCT, CRI and fixture note against the real project records
const P={
asiam:['As I Am, Bukit Bintang','Intimate dining, with light drawn to the table and textured surfaces.','2700K–3000K','95+','Sculptural pendants, LED strips, backlit stone counter',['red-dining-room','glow-shelf-detail','black-marble-room-1','black-marble-room-2','open-kitchen-counter']],
kapten:['Kapten Batik, Merdeka 118','Retail display where the backlit shelving and batik pattern lead the eye.','3000K','95+','Backlit panels and shelving, linear LED ceiling strips',['kapten-batik-reception','kapten-batik-shelving-1','kapten-batik-shelving-2','kapten-batik-ceiling','kapten-batik-display-cabinet']],
steka:['Steka Grill House','Warm dining atmosphere around timber and wine display.','2700K','95+','Backlit wine wall, wall sconces',['wine-wall','booth-seating']]};
$$('.card[data-p]').forEach(c=>{c.onpointermove=e=>{const r=c.getBoundingClientRect();c.style.setProperty('--x',e.clientX-r.left+'px');c.style.setProperty('--y',e.clientY-r.top+'px')};
c.onclick=()=>{const [t,a,k,r,f,imgs]=P[c.dataset.p];$('#body').innerHTML=`<h2>${t}</h2><p><b>Atmosphere:</b> ${a}<br><b>Colour temperature:</b> ${k}<br><b>CRI:</b> ${r}<br><b>Fixtures:</b> ${f}</p>`+imgs.map(i=>`<img src="images/${i}.jpg" alt="${t}: ${i.replace(/-/g,' ')}" loading="lazy">`).join('');$('#d').showModal();track('space_entered',{project:c.dataset.p})}});
$('#x').onclick=()=>$('#d').close();
// Products: name, CRI, CCT, beam, dimming, IP. TODO: verify against supplier datasheets
[['Downlights','90+ / 95+','2700–4000K','15°–60°','DALI, 0-10V, Triac','IP20–IP65'],
['Track Lights','90+ / 95+','2700–4000K','15°–60°','DALI, 0-10V, Triac','IP20'],
['Linear & Bar Lights','90+','2700–4000K','Wide / diffused','DALI, 0-10V','IP20–IP44'],
['Strip Lights & Aluminium Profiles','90+ / 95+','2700–4000K','Diffused','DALI, 0-10V, Triac via driver','IP20–IP65'],
['Wall & Accent Lights','90+','2700–3000K','15°–60°','Triac, 0-10V','IP20–IP65'],
['Outdoor & Landscape','80+ / 90+','2700–4000K','15°–60°','DALI, 0-10V','IP65+'],
['Drivers & Controls','Set by light source','Set by light source','Not applicable','DALI, 0-10V, Triac','IP20–IP67']]
.forEach(([n,...v])=>$('#list').insertAdjacentHTML('beforeend',`<details name="p"><summary>${n}</summary><p>`+['CRI','CCT','Beam angle','Dimming','IP rating'].map((l,i)=>`${l}: ${v[i]}`).join('<br>')+'<br><small>Options vary by model.</small></p></details>'));
[["Pendant Lights", "Sculptural globe pendants and linear rods, from single drops to multi-cluster arrangements for dining and living spaces."], ["Ceiling & Surface Lights", "Surface-mounted fixtures for spaces where recessing isn't possible: flush and semi-flush mounts with a clean, minimal profile."], ["Switches & Accessories (EBS Home Concept)", "Premium switches and electrical accessories for a complete, cohesive finish to any residential or commercial project."]].forEach(([n,t])=>$('#list').insertAdjacentHTML('beforeend',`<details name="p"><summary>${n}</summary><p>${t}</p></details>`));
// Tracking
document.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;if(a.matches('.cat'))track('catalogue_request');else if(a.id==='map')track('showroom_directions_click');else if(/wa\.me|^tel:/.test(a.getAttribute('href')))track('whatsapp_click',{link:a.href.startsWith('tel')?'phone':'whatsapp'})});
// Form
const f=$('#f');
$('#via').onclick=()=>{if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f));track('whatsapp_click',{link:'form',inquiry_role:d.role});open_(`Hi Nichi Electric, I'm ${d.name} (${d.role}).\n${d.message}\nEmail: ${d.email}\nPhone: ${d.phone||'-'}`)};
const open_=m=>window.open('https://wa.me/60162069971?text='+encodeURIComponent(m),'_blank','noopener');
f.onsubmit=async e=>{e.preventDefault();const s=$('#status'),d=new FormData(f);s.textContent='Sending…';try{const r=await fetch(f.action,{method:'POST',body:d,headers:{Accept:'application/json'}});if(!r.ok)throw 0;track('inquiry_form_submit',{inquiry_role:d.get('role')});f.reset();s.textContent='Enquiry sent. We will be in touch.'}catch(x){s.textContent='Could not send. Please use WhatsApp instead.'}};
