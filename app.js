import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {initializeAuth,indexedDBLocalPersistence,browserLocalPersistence,browserPopupRedirectResolver,signInAnonymously,onAuthStateChanged,signOut,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,linkWithPopup,
  EmailAuthProvider,linkWithCredential,signInWithEmailAndPassword,createUserWithEmailAndPassword,signInWithCredential} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {getFirestore,doc,getDoc,getDocs,setDoc,updateDoc,deleteDoc,addDoc,collection,onSnapshot,writeBatch,arrayUnion,arrayRemove} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: "AIzaSyCadq9P5O2eLpYxpWaXYP3GXzUyqUpOs98",
  authDomain: location.hostname.endsWith(".netlify.app")?location.hostname:"binebaaaaaa.firebaseapp.com",
  projectId: "binebaaaaaa",
  storageBucket: "binebaaaaaa.firebasestorage.app",
  messagingSenderId: "510064650496",
  appId: "1:510064650496:web:7ff1e5dcce6e14b1a2ebe5"
};


const ADMIN_EMAIL='ardelean.alex2003@gmail.com';
const DOMAIN='la-fam.app';
const DEFAULT_GROUP='la-fam';
const app=initializeApp(firebaseConfig),fs=getFirestore(app);
const auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence],popupRedirectResolver:browserPopupRedirectResolver});
const gprov=new GoogleAuthProvider();gprov.setCustomParameters({prompt:'select_account'});
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const TODAY=iso(new Date());
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
function dayInfo(ds){const d=new Date(ds+'T12:00:00');const wd=d.toLocaleDateString('ro-RO',{weekday:'long'});
  const mon=d.toLocaleDateString('ro-RO',{month:'short'}).replace('.','');
  return {k:ds,s:cap(wd.slice(0,3)),d:String(d.getDate()),n:cap(wd)+', '+d.getDate()+' '+mon}}
/* music / vibe tags (the weekly agent sets them in events.json; people can pick them when adding) */
const TAGS={techno:'Techno',house:'House',comercial:'Comercial',latino:'Latino',manele:'Manele',retro:'Retro',rock:'Rock / alt',live:'Live',ieftin:'Ieftin'};
const cleanTags=t=>Array.isArray(t)?[...new Set(t.filter(x=>typeof x==='string'&&TAGS[x]))]:[];
const BUBBLE='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg>';
const SHARE='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18 16a3 3 0 0 0-2.4 1.2l-6.7-3.4a3 3 0 0 0 0-1.6l6.7-3.4A3 3 0 1 0 15 7l-6.7 3.4a3 3 0 1 0 0 3.2L15 17a3 3 0 1 0 3-1z"/></svg>';
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3.1 4.5 6.7 4.5c2 0 3.5 1.1 4.3 2.5h2c.8-1.4 2.3-2.5 4.3-2.5 3.6 0 5.8 3.7 4.3 7.2C19.5 16.4 12 21 12 21z"/></svg>';
const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
let guest=false,joinGuest=false,uid=null,isAdmin=false,photoData=null,started=false,mode='login',editTarget=null,busyAuth=false;
let gid=null,myGroups=[],groupInfo={},hiddenG=new Set(),peek=false;               // current group, groups I belong to, cached group docs
const unsubs=[];
const S={profiles:{},feed:[],shared:[],own:[],likes:[],going:[],comments:[]};
const openC=new Set(),busy=new Set();
const today=new Date().toISOString().slice(0,10);
let day=ls.get('wb-day')||'';let cleaned={};let tag=ls.get('wb-tag')||'';let loaded={feed:false,own:false};

/* paths inside the current group */
const G=(...p)=>['groups',gid,...p].join('/');
const gdoc=(...p)=>doc(fs,G(...p));
const gcol=(...p)=>collection(fs,G(...p));
const upcoming=a=>typeof a.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(a.date)&&a.date>=TODAY;
const usesDefaults=()=>!(gid&&groupInfo[gid]&&groupInfo[gid].defaultEvents===false);
const allActs=()=>[...(usesDefaults()?[...S.feed.map(a=>({...a,feed:true})),...S.shared.map(a=>({...a,shared:true}))]:[]),...S.own].filter(upcoming);
const dayList=()=>[...new Set(allActs().map(a=>a.date))].sort();
/* the weekly list written by the Wednesday agent: events.json on the `data` branch (no Netlify deploy needed); falls back to the copy on the site */
const FEED_URLS=['https://raw.githubusercontent.com/AlexArdelean21/la-fam/data/events.json','events.json'];
async function loadFeed(){try{let r=null;for(const u of FEED_URLS){try{r=await fetch(u+'?'+Date.now(),{cache:'no-store'});if(r.ok)break}catch(e){r=null}}if(!r||!r.ok)return;const j=await r.json();
  S.feed=(Array.isArray(j.events)?j.events:[]).filter(e=>e&&typeof e.id==='string'&&/^[a-z0-9-]{3,80}$/.test(e.id)&&typeof e.title==='string'&&upcoming(e))
    .map(e=>({id:e.id,date:e.date,time:String(e.time||''),title:e.title,place:String(e.place||''),city:String(e.city||''),price:String(e.price||''),desc:String(e.desc||''),link:String(e.link||''),tags:cleanTags(e.tags),createdAt:e.order||0}));
  }catch(e){console.error(e)}finally{loaded.feed=true;render()}}
/* old parties go away: the admin's app deletes past events from the database */
async function cleanupOld(){if(!isAdmin||cleaned[gid])return;cleaned[gid]=true;
  for(const ref of [collection(fs,'acts'),gcol('acts')]){try{for(const d of (await getDocs(ref)).docs){const x=d.data();if(!upcoming(x))await deleteDoc(d.ref)}}catch(e){console.error(e)}}}

function show(id){for(const s of ['gate','join','onb','msg','app'])$('#'+s).classList.toggle('hide',s!==id)}
function msg(t,p){$('#msgT').textContent=t;$('#msgP').textContent=p||'';show('msg')}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2800)}
const prof=id=>S.profiles[id]||{name:'Cineva'};
const okImg=p=>typeof p==='string'&&(p.startsWith('data:image/')||/^av\/\d{2}\.webp$/.test(p));
function av(id){const p=prof(id);const n=esc(p.name||'?');
  return okImg(p.photo)?`<img class="av" src="${esc(p.photo)}" alt="${n}" title="${n}">`:`<span class="av" title="${n}">${esc((p.name||'?').charAt(0).toUpperCase())}</span>`}
function fail(e){console.error(e);toast(e&&e.code==='permission-denied'?'Nu ai voie să faci asta.':'N-a mers, mai încearcă o dată.')}
async function sha(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const joinCode=pass=>sha('la-fam-join:'+pass.trim().toLowerCase());
const slug=s=>s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,30);
function resizeImg(file,max,square,q){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image();
  img.onload=()=>{let sx=0,sy=0,sw=img.width,sh=img.height;if(square){const s=Math.min(sw,sh);sx=(sw-s)/2;sy=(sh-s)/2;sw=sh=s}
    const k=Math.min(1,max/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);
    c.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',q))};
  img.onerror=rej;img.src=url})}

/* ---------- group branding (login screen + header) ---------- */
const NEUTRAL={title:'Party Planner',sub:'Planuri de ieșit cu gașca ta. Intră în cont sau cu parola grupului.'};
function brand(g){const info=g?groupInfo[g]||{}:{};const title=g?info.title||info.name||g:NEUTRAL.title;
  for(const h of document.querySelectorAll('.brandT'))h.textContent=title;
  for(const p of document.querySelectorAll('.brandS'))p.textContent=g?'Doar pentru '+(info.name||g)+'.':NEUTRAL.sub;
  $('#appT').textContent=title;document.title=title;
  const photo=g&&okImg(info.photo)?info.photo:'party.jpg';
  for(const i of document.querySelectorAll('img.hero'))i.src=photo;
  document.documentElement.style.setProperty('--hero',`url("${photo.replace(/"/g,'')}")`)}
async function loadGroup(g){if(groupInfo[g])return groupInfo[g];
  try{const s=await getDoc(doc(fs,'groups',g));groupInfo[g]=s.exists()?s.data():{name:g}}catch(e){groupInfo[g]={name:g}}
  return groupInfo[g]}
const hashGroup=()=>{const h=decodeURIComponent(location.hash.slice(1));return /^[a-z0-9-]{2,30}$/.test(h)?h:null};
{const g=hashGroup()||ls.get('wb-group');if(g)loadGroup(g).then(()=>{if(!gid)brand(g)});else brand(null)}

/* ---------- theme ---------- */
const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="currentColor"/><g stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/></g></svg>';
const MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"/></svg>';
function curTheme(){const t=document.documentElement.dataset.theme;if(t==='light'||t==='dark')return t;return matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
function paintTheme(){const d=curTheme()==='dark';$('#themeBtn').innerHTML=(d?SUN:MOON)+'<span class="tl">'+(d?'Luminos':'Întunecat')+'</span>'}
{const t=ls.get('wb-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}
paintTheme();
$('#themeBtn').addEventListener('click',()=>{const t=curTheme()==='dark'?'light':'dark';document.documentElement.dataset.theme=t;ls.set('wb-theme',t);paintTheme()});

/* ---------- accounts ---------- */
const cleanUser=u=>u.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9._-]/g,'');
const pwHash=(user,pw)=>sha('la-fam:'+user+':'+pw);
const hasGoogle=u=>!!(u&&u.providerData.some(p=>p.providerId==='google.com'));
const userLabel=u=>{if(!u)return'';const g=u.providerData.find(p=>p.providerId==='google.com');const e=u.providerData.find(p=>p.providerId==='password');
  return [e?'Utilizator: '+e.email.split('@')[0]:'',g?'Google: '+g.email:''].filter(Boolean).join(' · ')}
const AUTH_ERR={'auth/invalid-credential':'Utilizator sau parolă greșită.','auth/wrong-password':'Utilizator sau parolă greșită.','auth/user-not-found':'Nu există contul ăsta. Fă unul nou.',
  'auth/email-already-in-use':'Utilizatorul e luat. Alege altul sau intră în contul tău.','auth/popup-closed-by-user':'','auth/cancelled-popup-request':'',
  'auth/credential-already-in-use':'Contul Google e deja legat de alt cont.','auth/provider-already-linked':'Contul e deja legat de Google.',
  'auth/too-many-requests':'Prea multe încercări. Mai încearcă peste un minut.','auth/network-request-failed':'Nu e internet.',
  'auth/unauthorized-domain':'Google nu e încă pornit pentru site. Spune-i lui Alex.','auth/operation-not-allowed':'Metoda asta de logare nu e pornită încă. Spune-i lui Alex.'};
/* short account description the admin sees under each name */
const acctLabel=u=>{if(!u)return'';if(u.isAnonymous)return'fără cont (doar pe telefonul lui)';const e=u.providerData.find(p=>p.providerId==='password');const g=u.providerData.find(p=>p.providerId==='google.com');
  return [e?'@'+e.email.split('@')[0]:'',g?g.email:''].filter(Boolean).join(' · ')};
const visibleGroups=()=>myGroups.filter(g=>!hiddenG.has(g));
const authMsg=e=>{console.error(e);return e&&e.code in AUTH_ERR?AUTH_ERR[e.code]:'N-a mers, mai încearcă.'};
function setMode(m){mode=m;for(const b of document.querySelectorAll('.seg button'))b.setAttribute('aria-selected',b.dataset.mode===m);
  $('#gp').classList.toggle('hide',m!=='signup'||!!(auth.currentUser&&auth.currentUser.isAnonymous));$('#gateBtn').textContent=m==='signup'?'Fă-mi cont':'Intră';
  $('#pw').setAttribute('autocomplete',m==='signup'?'new-password':'current-password');$('#gateErr').textContent=''}
document.querySelector('.seg').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode)});
function gateErr(t){$('#gateErr').textContent=t;if(!t)return;const f=$('#gateF');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}

/* join a group with its password; returns the group id or throws 'bad-pass' */
async function joinWithPassword(pass,asGuest){
  const code=await joinCode(pass);const j=await getDoc(doc(fs,'joinCodes',code));
  if(!j.exists())throw new Error('bad-pass');
  const g=j.data().gid;
  await setDoc(doc(fs,'groups',g,'members',uid),{code,guest:!!asGuest,at:Date.now()});
  await setDoc(doc(fs,'users',uid),{groups:arrayUnion(g)},{merge:true});
  ls.set('wb-group',g);return g}

$('#gateF').addEventListener('submit',async e=>{e.preventDefault();if(busyAuth)return;
  if($('#un').value.includes('@'))return gateErr('Ai intrat cu Google? Apasă „Continuă cu Google”. Aici scrii doar utilizatorul tău (fără @).');
  const user=cleanUser($('#un').value),pw=$('#pw').value;
  if(user.length<2)return gateErr('Alege un utilizator de minim 2 caractere (litere, cifre, . _ -).');
  if(!pw)return gateErr('Scrie o parolă.');
  busyAuth=true;$('#gateBtn').disabled=true;gateErr('');
  const email=user+'@'+DOMAIN,pass=await pwHash(user,pw);
  try{
    if(mode==='login'){await signInWithEmailAndPassword(auth,email,pass)}
    else{
      const gp=$('#gp').value.trim(),cur=auth.currentUser,upgrading=!!(cur&&cur.isAnonymous);
      if(!gp&&!upgrading){gateErr('Scrie și parola grupului tău.');throw null}
      let cred;
      if(upgrading)cred=await linkWithCredential(cur,EmailAuthProvider.credential(email,pass));
      else cred=await createUserWithEmailAndPassword(auth,email,pass);
      uid=cred.user.uid;
      if(gp)try{await joinWithPassword(gp,false)}catch(err){}
      if(upgrading)toast('Gata! Acum intri cu '+user+' de oriunde.');
      await route(cred.user);
    }
  }catch(err){if(err)gateErr(authMsg(err))}
  busyAuth=false;$('#gateBtn').disabled=false});

async function google(){if(busyAuth)return;busyAuth=true;gateErr('');
  try{
    const cur=auth.currentUser;
    if(cur&&cur.isAnonymous){
      try{await linkWithPopup(cur,gprov)}
      catch(err){if(err.code==='auth/credential-already-in-use'){const c=GoogleAuthProvider.credentialFromError(err);if(c)await signInWithCredential(auth,c);else throw err}else throw err}
    }else await signInWithPopup(auth,gprov);
  }catch(err){
    if(err.code==='auth/popup-blocked'||err.code==='auth/operation-not-supported-in-this-environment'){try{await signInWithRedirect(auth,gprov)}catch(e2){gateErr(authMsg(e2))}}
    else gateErr(authMsg(err))}
  busyAuth=false}
$('#gBtn').addEventListener('click',google);
getRedirectResult(auth).catch(e=>gateErr(authMsg(e)));

/* ---------- routing after login ---------- */
msg('Se încarcă…','O secundă.');
const slow=setTimeout(()=>msg('Nu mă pot conecta','Verifică internetul și reîncarcă pagina.'),12000);
onAuthStateChanged(auth,u=>{clearTimeout(slow);route(u)});
function showJoin(){$('#joinErr').textContent='';$('#jp').value='';
  $('#joinT').textContent=joinGuest?'Doar te uiți':'Aproape gata';
  $('#joinP').textContent=joinGuest?'Scrie parola grupului și vezi tot ce plănuim, fără cont.':'Scrie parola grupului tău ca să intri.';
  $('#joinBack').classList.toggle('hide',!myGroups.length);show('join')}
async function route(u){
  if(!u){stopApp();guest=false;gid=null;myGroups=[];setMode(mode);const bg=hashGroup()||ls.get('wb-group');if(bg)loadGroup(bg).then(()=>{if(!gid)brand(bg)});else brand(null);return show('gate')}
  uid=u.uid;isAdmin=u.email===ADMIN_EMAIL;
  try{
    if(isAdmin)await migrateIfNeeded();
    const us=await getDoc(doc(fs,'users',uid));
    myGroups=us.exists()&&Array.isArray(us.data().groups)?[...us.data().groups]:[];
    hiddenG=new Set(isAdmin&&us.exists()&&Array.isArray(us.data().hidden)?us.data().hidden:[]);
    setDoc(doc(fs,'users',uid),{label:acctLabel(u),seen:Date.now()},{merge:true}).catch(e=>console.error(e));
    if(isAdmin){try{const all=await getDocs(collection(fs,'groups'));all.forEach(d=>{groupInfo[d.id]=d.data();if(!myGroups.includes(d.id))myGroups.push(d.id)})}catch(e){console.error(e)}}
    if(!myGroups.length)return showJoin();
    const want=hashGroup(),saved=ls.get('wb-group'),vis=visibleGroups();
    await enterGroup(myGroups.includes(want)?want:vis.includes(saved)?saved:vis[0]||myGroups[0]);
  }catch(e){console.error(e);showJoin()}
}
async function enterGroup(g){
  stopApp();gid=g;ls.set('wb-group',g);await loadGroup(g);brand(g);
  peek=isAdmin&&hiddenG.has(g);
  if(peek){guest=true;return startApp()}
  let m=await getDoc(gdoc('members',uid));
  if(!m.exists()){
    if(!isAdmin){myGroups=myGroups.filter(x=>x!==g);return myGroups.length?enterGroup(myGroups[0]):showJoin()}
    await setDoc(gdoc('members',uid),{admin:true,at:Date.now()});m=await getDoc(gdoc('members',uid));
  }
  guest=!!m.data().guest&&!!auth.currentUser.isAnonymous;
  if(guest)return startApp();
  const p=await getDoc(gdoc('profiles',uid));const d=p.exists()?p.data():null;
  if(d&&d.name&&d.photo){S.profiles[uid]=d;return startApp()}
  // new in this group: suggest the profile from another group
  let pre=null;for(const o of myGroups)if(o!==g){try{const q=await getDoc(doc(fs,'groups',o,'profiles',uid));if(q.exists()){pre=q.data();break}}catch(e){}}
  openOnboarding(uid,pre);
}
$('#joinF').addEventListener('submit',async e=>{e.preventDefault();const gp=$('#jp').value.trim();if(!gp||!uid)return;
  try{const g=await joinWithPassword(gp,joinGuest);if(!myGroups.includes(g))myGroups.push(g);await enterGroup(g)}
  catch(err){console.error(err);$('#joinErr').textContent='Parola grupului e greșită.'}});
$('#joinOut').addEventListener('click',()=>{joinGuest=false;signOut(auth)});
$('#joinBack').addEventListener('click',()=>enterGroup(gid&&myGroups.includes(gid)?gid:myGroups[0]));
$('#guestBtn').addEventListener('click',async()=>{joinGuest=true;gateErr('');
  const cur=auth.currentUser;if(cur)return showJoin();
  try{await signInAnonymously(auth)}catch(e){gateErr(authMsg(e))}});

/* ---------- profile (own, or someone else's for the admin) ---------- */
function openOnboarding(target,prefill){
  editTarget=target||uid;const self=editTarget===uid,p=S.profiles[editTarget]||prefill,edit=!!(S.profiles[editTarget]&&S.profiles[editTarget].name);
  photoData=p?p.photo||null:null;$('#nm').value=p?p.name||'':'';
  $('#onbT').textContent=!edit?'Cine ești?':self?'Profilul tău':'Profilul lui '+(p.name||'');
  $('#onbCancel').classList.toggle('hide',!edit);$('#onbErr').textContent='';
  const u=auth.currentUser,anon=!!(u&&u.isAnonymous);
  $('#acct').classList.toggle('hide',!self&&!isAdmin);
  $('#acctInfo').textContent=!self?'Ești admin: poți schimba numele, poza sau scoate omul din grup.':anon?'Contul tău e salvat doar pe telefonul ăsta. Fă-ți utilizator și parolă ca să intri de oriunde.':userLabel(u);
  $('#saveAcc').classList.toggle('hide',!self||!anon);
  $('#linkG').classList.toggle('hide',!self||hasGoogle(u));
  $('#logoutBtn').classList.toggle('hide',!self);
  $('#logoutBtn').textContent=edit?'Ieși din cont':'Folosește alt cont';
  $('#delAcc').classList.toggle('hide',self||!isAdmin);
  paintSelfie();checkOnb();show('onb');
}
function paintSelfie(){const b=$('#selfieBox');
  b.innerHTML=photoData?'':'<span>Apasă ca să faci un selfie</span>';
  if(photoData){const i=new Image();i.src=photoData;i.alt='Poza ta';b.appendChild(i)}
  for(const x of document.querySelectorAll('#avGrid [data-av]'))x.setAttribute('aria-pressed',String(x.dataset.av===photoData))}
$('#avGrid').addEventListener('click',e=>{const x=e.target.closest('[data-av]');if(!x)return;photoData=x.dataset.av;paintSelfie();checkOnb()});
function checkOnb(){$('#onbBtn').disabled=!(photoData&&$('#nm').value.trim().length>=2)}
$('#nm').addEventListener('input',checkOnb);
$('#photo').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;
  try{photoData=await resizeImg(f,220,true,.78);paintSelfie();checkOnb()}catch(err){$('#onbErr').textContent='Nu pot citi poza, încearcă alta.'}
  e.target.value=''});
$('#onbCancel').addEventListener('click',()=>startApp());
$('#onbF').addEventListener('submit',async e=>{e.preventDefault();const name=$('#nm').value.trim().slice(0,24);
  if(!photoData||name.length<2)return;$('#onbBtn').disabled=true;
  const old=S.profiles[editTarget]||{};
  try{await setDoc(gdoc('profiles',editTarget),{name,photo:photoData,at:old.at||Date.now()});
    S.profiles[editTarget]={...old,name,photo:photoData};startApp()}
  catch(err){console.error(err);$('#onbBtn').disabled=false;$('#onbErr').textContent='N-a mers salvarea, mai încearcă.'}});
$('#linkG').addEventListener('click',async()=>{const u=auth.currentUser;if(!u)return;
  try{await linkWithPopup(u,gprov);await u.reload();toast('Gata, contul e legat de Google.');
    isAdmin=auth.currentUser.email===ADMIN_EMAIL;openOnboarding(uid)}
  catch(err){const t=authMsg(err);if(t)$('#onbErr').textContent=t}});
$('#logoutBtn').addEventListener('click',()=>signOut(auth));
$('#saveAcc').addEventListener('click',()=>{setMode('signup');$('#gp').classList.add('hide');$('#gateErr').textContent='';show('gate')});
$('#delAcc').addEventListener('click',()=>confirmDelAccount(editTarget));
function confirmDelAccount(t){const p=prof(t),m=$('#modal');
  m.innerHTML=`<div class="sheet"><h2>Scoți pe ${esc(p.name)} din grup?</h2><p>Dispar profilul, like-urile, „Merg și eu” și comentariile lui din grupul ăsta. Activitățile adăugate de el rămân. Nu se poate anula.</p>
    <div class="row"><button class="btn sec" id="dN">Nu</button><button class="btn" id="dY">Da, scoate-l</button></div></div>`;
  m.classList.remove('hide');$('#dN').onclick=closeModal;
  $('#dY').onclick=async()=>{closeModal();try{
    for(const col of ['likes','going','comments'])for(const x of S[col].filter(x=>x.uid===t))await deleteDoc(gdoc(col,x.id));
    await deleteDoc(gdoc('profiles',t));await deleteDoc(gdoc('members',t));
    try{await updateDoc(doc(fs,'users',t),{groups:arrayRemove(gid)})}catch(e){}
    delete S.profiles[t];toast('Gata.');startApp()}catch(e){fail(e)}}}

/* ---------- live data (current group + shared events) ---------- */
function chrome(){$('#ro').classList.toggle('hide',!guest||peek);$('#peek').classList.toggle('hide',!peek);$('#addBtn').classList.toggle('hide',guest);
  $('#profBtn').classList.toggle('hide',guest);$('#signupBtn').classList.toggle('hide',!guest||peek);$('#adminBtn').classList.toggle('hide',!isAdmin);
  $('#grpBtn').textContent=(groupInfo[gid]&&groupInfo[gid].name||gid)+' ▾'}
function startApp(){show('app');chrome();if(started)return render();started=true;
  const stale=setTimeout(()=>$('#stale').classList.remove('hide'),10000);
  const sub=(ref,fn)=>unsubs.push(onSnapshot(ref,s=>{if(!s.metadata.fromCache){clearTimeout(stale);$('#stale').classList.add('hide')}fn(s);render()},
    e=>{console.error(e);clearTimeout(stale);$('#stale').classList.remove('hide')}));
  const rows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
  loadFeed();cleanupOld();
  sub(gcol('profiles'),s=>{S.profiles={};s.forEach(d=>S.profiles[d.id]=d.data())});
  sub(collection(fs,'acts'),s=>{S.shared=rows(s)});
  sub(gcol('acts'),s=>{S.own=rows(s);loaded.own=true});
  sub(gcol('likes'),s=>{S.likes=rows(s)});
  sub(gcol('going'),s=>{S.going=rows(s)});
  sub(gcol('comments'),s=>{S.comments=rows(s)});
  render();
}
function stopApp(){while(unsubs.length)unsubs.pop()();started=false;loaded={feed:false,own:false};S.profiles={};S.feed=[];S.shared=[];S.own=[];S.likes=[];S.going=[];S.comments=[];openC.clear()}

/* ---------- render ---------- */
function render(){
  const me=uid,ACTS=allActs();
  const ids=Object.keys(S.profiles).sort((a,b)=>a===me?-1:b===me?1:(S.profiles[a].at||0)-(S.profiles[b].at||0));
  $('#crew').innerHTML=ids.map(id=>`<button class="${id===me?'me':isAdmin?'other':''}" data-prof="${esc(id)}" aria-label="${id===me?'Editează profilul':esc(prof(id).name)}">${av(id)}<small>${id===me?'Tu':esc(prof(id).name)}</small></button>`).join('');
  const DL=dayList();if(!DL.includes(day))day=DL[0]||'';
  $('#tabs').innerHTML=DL.map(k=>{const d=dayInfo(k),n=ACTS.filter(a=>a.date===k).length;
    return `<button role="tab" aria-selected="${k===day}" data-day="${k}">${esc(d.s)}<b>${esc(d.d)}</b><small>${n} opț.</small></button>`}).join('');
  if(!DL.length&&!(loaded.own&&(loaded.feed||!usesDefaults()))){$('#dayT').textContent='Se încarcă…';$('#chips').classList.add('hide');$('#list').innerHTML='<div class="empty">Aduc petrecerile…</div>';return}
  if(!DL.length){$('#chips').classList.add('hide');$('#dayT').textContent='Weekendul ăsta';$('#list').innerHTML='<div class="empty">'+(usesDefaults()?'Încă nu sunt petreceri pe listă. Lista nouă vine miercuri, sau adaugă tu ceva.':'Încă nu sunt evenimente aici. Adaugă tu ceva.')+'</div>';return}
  const D=dayInfo(day);$('#dayT').textContent=D.n;
  const cnt=(arr,id)=>arr.filter(x=>x.actId===id);
  const dayActs=ACTS.filter(a=>a.date===D.k),present=Object.keys(TAGS).filter(t=>dayActs.some(a=>cleanTags(a.tags).includes(t)));
  if(tag&&!present.includes(tag))tag='';
  $('#chips').classList.toggle('hide',present.length<2);
  $('#chips').innerHTML=present.length<2?'':`<button type="button" data-tag="" aria-pressed="${!tag}">Toate</button>`+present.map(t=>`<button type="button" data-tag="${t}" aria-pressed="${tag===t}">${esc(TAGS[t])}</button>`).join('');
  const acts=dayActs.filter(a=>!tag||cleanTags(a.tags).includes(tag)).map(a=>({...a,L:cnt(S.likes,a.id),G:cnt(S.going,a.id),C:cnt(S.comments,a.id).sort((x,y)=>(x.at||0)-(y.at||0))}))
    .sort((a,b)=>b.L.length-a.L.length||(a.createdAt||0)-(b.createdAt||0));
  if(!acts.length){$('#list').innerHTML=tag?'<div class="empty">Nimic cu filtrul ăsta azi.</div>':'<div class="empty">Nimic pe ziua asta încă. Apasă „+ Adaugă”.</div>';return}
  $('#list').innerHTML=acts.map((a,i)=>{
    const win=i===0&&a.L.length>0,liked=a.L.some(x=>x.uid===me),going=a.G.some(x=>x.uid===me);
    const mine=a.feed?false:a.shared?isAdmin:(a.createdBy===me||isAdmin);
    const meta=[a.place,a.price].filter(Boolean).map(esc).join(' · ');
    const link=typeof a.link==='string'&&a.link.startsWith('https://')?`<a href="${esc(a.link)}" target="_blank" rel="noopener">Detalii / bilete</a>`:'';
    const where=String(a.addr||a.place||'').trim();
    const map=where?`<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where+(a.city?' '+a.city:' București'))}" target="_blank" rel="noopener">Hartă</a>`:'';
    const share=`<button type="button" class="sh" data-a="share" data-id="${esc(a.id)}">${SHARE}Trimite</button>`;
    const tl=cleanTags(a.tags);
    const goingNames=a.G.map(x=>prof(x.uid).name||'Cineva');
    return `<article class="tk${win?' win':''}">
      <div class="tm${(a.time||'').length>6?' long':''}${a.time?'':' none'}">${esc(a.time||'—')}</div>
      <div class="bd">
        ${win?'<span class="badge">Favorita zilei</span>':''}
        <h3>${esc(a.title)}</h3>
        ${meta?`<p class="meta">${meta}</p>`:''}
        ${a.desc?`<p class="desc">${esc(a.desc)}</p>`:''}
        ${tl.length?`<div class="tagl">${tl.map(t=>`<span>${esc(TAGS[t])}</span>`).join('')}</div>`:''}
        <div class="lnk">${link}${map}${share}</div>
        <div class="acts">
          <button class="pill${liked?' on':''}" data-a="like" data-id="${esc(a.id)}" aria-pressed="${liked}"${guest?' disabled':''}>${HEART}${a.L.length}</button>
          <button class="pill${going?' on':''}" data-a="go" data-id="${esc(a.id)}" aria-pressed="${going}"${guest?' disabled':''}>Merg și eu${a.G.length?' · '+a.G.length:''}</button>
          <button class="pill" data-a="cm" data-id="${esc(a.id)}" aria-expanded="${openC.has(a.id)}" aria-label="Comentarii">${BUBBLE}<span class="pl">Comentarii</span>${a.C.length?'<span class="pl"> ·</span> '+a.C.length:''}</button>
          ${a.G.length?`<span class="stack">${a.G.slice(0,6).map(x=>av(x.uid)).join('')}</span>`:''}
        </div>
        ${a.G.length?`<div class="who">Merg: ${goingNames.map(esc).join(', ')}</div>`:''}
        ${mine&&!guest?`<div class="own">${a.shared?'<span class="who">Pentru toate grupurile</span>':''}<button data-a="edit" data-id="${esc(a.id)}">Editează</button><button data-a="del" data-id="${esc(a.id)}">Șterge</button></div>`:''}
        ${openC.has(a.id)?`<div class="cm">${a.C.map(c=>`<div class="c">${av(c.uid)}<div><b>${esc(prof(c.uid).name)}</b><p>${esc(c.text)}</p></div>${(c.uid===me||isAdmin)?`<button data-a="delc" data-id="${esc(c.id)}" aria-label="Șterge comentariul">×</button>`:''}</div>`).join('')||'<p class="who">Niciun comentariu încă.</p>'}
          ${guest?'':`<form class="cf" data-id="${esc(a.id)}"><input maxlength="300" placeholder="Scrie ceva…" aria-label="Comentariu"><button type="submit">Trimite</button></form>`}</div>`:''}
      </div></article>`}).join('');
}

/* ---------- actions ---------- */
async function toggle(col,actId){const key=actId+'__'+uid;if(busy.has(col+key))return;busy.add(col+key);
  const has=S[col].some(x=>x.id===key);
  try{has?await deleteDoc(gdoc(col,key)):await setDoc(gdoc(col,key),{actId,uid,at:Date.now()})}catch(e){fail(e)}
  busy.delete(col+key)}
const actRef=a=>a.shared?doc(fs,'acts',a.id):gdoc('acts',a.id);
$('#crew').addEventListener('click',e=>{const b=e.target.closest('[data-prof]');if(!b)return;const id=b.dataset.prof;if(id===uid||isAdmin)openOnboarding(id)});
$('#profBtn').addEventListener('click',()=>openOnboarding(uid));
$('#outBtn').addEventListener('click',()=>{$('#pw').value='';$('#gp').value='';joinGuest=false;signOut(auth)});
$('#signupBtn').addEventListener('click',async()=>{joinGuest=false;await signOut(auth);setMode('signup')});
$('#adminBtn').addEventListener('click',()=>adminPanel('people'));
$('#grpBtn').addEventListener('click',groupSwitcher);
$('#tabs').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(!b)return;day=b.dataset.day;ls.set('wb-day',day);render()});
$('#addBtn').addEventListener('click',()=>form(null));
$('#list').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const id=b.dataset.id,a=b.dataset.a;
  if(a==='like')toggle('likes',id);
  else if(a==='go')toggle('going',id);
  else if(a==='cm'){openC.has(id)?openC.delete(id):openC.add(id);render()}
  else if(a==='edit')form(allActs().find(x=>x.id===id));
  else if(a==='del')confirmDel(id);
  else if(a==='delc')deleteDoc(gdoc('comments',id)).catch(fail)
  else if(a==='share')shareAct(allActs().find(x=>x.id===id))});
$('#chips').addEventListener('click',e=>{const b=e.target.closest('[data-tag]');if(!b)return;tag=b.dataset.tag;ls.set('wb-tag',tag);render()});
$('#rejoinBtn').addEventListener('click',async()=>{try{hiddenG.delete(gid);await setDoc(doc(fs,'users',uid),{hidden:arrayRemove(gid)},{merge:true});enterGroup(gid)}catch(e){fail(e)}});
/* share one party: the phone's own share sheet (WhatsApp, Instagram…), or WhatsApp directly on desktop */
async function shareAct(a){if(!a)return;const D=dayInfo(a.date);
  const line=[D.n,a.time,a.place].filter(Boolean).join(' · ');
  const text=`🎉 ${a.title}\n${line}${a.price?'\n💸 '+a.price:''}${a.link?'\n'+a.link:''}\n\nVotează în app: ${location.origin}/#${gid}`;
  if(navigator.share){try{await navigator.share({title:a.title,text});return}catch(e){if(e&&e.name==='AbortError')return}}
  window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener')}
$('#list').addEventListener('submit',async e=>{e.preventDefault();const f=e.target.closest('.cf');if(!f)return;
  const inp=f.querySelector('input'),text=inp.value.trim().slice(0,300);if(!text)return;inp.disabled=true;
  try{await addDoc(gcol('comments'),{actId:f.dataset.id,uid,text,at:Date.now()});inp.value=''}catch(err){fail(err)}
  inp.disabled=false;inp.focus()});

function closeModal(){$('#modal').classList.add('hide');$('#modal').innerHTML=''}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
function form(a){const m=$('#modal'),v=k=>esc(a?a[k]||'':'');
  m.innerHTML=`<form class="sheet" id="actF"><h2>${a?'Editează':'Adaugă ceva'}</h2>
    <label for="fT">Ce facem? *</label><input id="fT" required maxlength="80" value="${v('title')}">
    <div class="two"><div><label for="fD">Data</label><input id="fD" type="date" required min="${TODAY}" value="${esc(a?a.date||'':day||TODAY)}"></div>
    <div><label for="fH">Ora</label>${!a||!a.time||/^\d\d:\d\d$/.test(a.time)?`<input id="fH" type="time" step="300" value="${v('time')}">`:`<input id="fH" maxlength="12" placeholder="22:00" value="${v('time')}">`}</div></div>
    <div class="two"><div><label for="fP">Unde</label><input id="fP" maxlength="60" placeholder="ex: Gaia" value="${v('place')}"></div>
    <div><label for="fR">Preț</label><input id="fR" maxlength="30" placeholder="50 lei" value="${v('price')}"></div></div>
    <label for="fA">Adresa (opțional, pentru hartă)</label><input id="fA" maxlength="100" placeholder="ex: Calea Victoriei 17" value="${v('addr')}">
    <label>Ce muzică / vibe</label><div class="tagpick">${Object.keys(TAGS).map(t=>`<label><input type="checkbox" value="${t}"${a&&cleanTags(a.tags).includes(t)?' checked':''}>${esc(TAGS[t])}</label>`).join('')}</div>
    <label for="fX">Detalii</label><textarea id="fX" maxlength="400">${v('desc')}</textarea>
    <label for="fL">Link (https://…)</label><input id="fL" maxlength="300" inputmode="url" value="${v('link')}">
    ${isAdmin&&!a&&usesDefaults()?'<label class="chk"><input type="checkbox" id="fS"> Pentru toate grupurile (cu evenimente comune)</label>':''}
    <div class="row"><button type="button" class="btn sec" id="fC">Renunță</button><button class="btn" type="submit">Salvează</button></div></form>`;
  m.classList.remove('hide');$('#fT').focus();$('#fC').onclick=closeModal;
  $('#actF').onsubmit=async e=>{e.preventDefault();const title=$('#fT').value.trim();if(!title)return;
    let link=$('#fL').value.trim();if(link&&!link.startsWith('https://'))link=link.startsWith('http://')?'':'https://'+link;
    const date=$('#fD').value;if(!date)return;const d={title,date,time:$('#fH').value.trim(),place:$('#fP').value.trim(),price:$('#fR').value.trim(),desc:$('#fX').value.trim(),link,addr:$('#fA').value.trim(),tags:[...document.querySelectorAll('.tagpick input:checked')].map(x=>x.value),updatedAt:Date.now()};
    const btn=e.target.querySelector('[type=submit]');btn.disabled=true;
    try{if(a)await updateDoc(actRef(a),d);
      else await addDoc($('#fS')&&$('#fS').checked?collection(fs,'acts'):gcol('acts'),{...d,city:'',createdBy:uid,createdAt:Date.now()});
      day=d.date;ls.set('wb-day',day);closeModal();render()}catch(err){btn.disabled=false;fail(err)}}}
function confirmDel(id){const a=allActs().find(x=>x.id===id);if(!a)return;const m=$('#modal');
  m.innerHTML=`<div class="sheet"><h2>Ștergi „${esc(a.title)}”?</h2><p>${a.shared?'Dispare din <b>toate grupurile</b>. ':''}Nu se poate anula.</p>
    <div class="row"><button class="btn sec" id="dN">Nu</button><button class="btn" id="dY">Da, șterge</button></div></div>`;
  m.classList.remove('hide');$('#dN').onclick=closeModal;
  $('#dY').onclick=async()=>{closeModal();try{await deleteDoc(actRef(a))}catch(e){fail(e)}}}

/* ---------- group switcher ---------- */
async function groupSwitcher(){const m=$('#modal');
  const list=isAdmin?visibleGroups():myGroups;
  for(const g of list)await loadGroup(g);
  m.innerHTML=`<div class="sheet"><h2>Grupurile tale</h2><ul class="alist">${list.map(g=>`<li><span class="gimg" style="background-image:url('${esc(okImg(groupInfo[g].photo)?groupInfo[g].photo:'party.jpg')}')"></span><span class="nm">${esc(groupInfo[g].name||g)}${g===gid?' <small>acum aici</small>':''}</span>${g===gid?(isAdmin?`<button data-leave="${esc(g)}">Ieși din grup</button>`:''):`<button data-go="${esc(g)}">Intră</button>`}</li>`).join('')||'<li class="who">Nu ești în niciun grup acum. Le găsești pe toate în Admin → Grupuri.</li>'}</ul>
    ${isAdmin&&hiddenG.size?`<p class="who">Grupurile din care ai ieșit le vezi în Admin → Grupuri.</p>`:''}
    <form id="moreF" class="cf" style="margin-top:14px"><input id="moreP" type="password" placeholder="Parola altui grup" aria-label="Parola altui grup"><button type="submit">Intră</button></form>
    <p class="err2" id="moreErr"></p>
    <div class="row"><button class="btn sec" id="sC">Închide</button></div></div>`;
  m.classList.remove('hide');$('#sC').onclick=closeModal;
  m.querySelector('.alist').onclick=e=>{const b=e.target.closest('[data-go]');if(b){closeModal();enterGroup(b.dataset.go)}
    const l=e.target.closest('[data-leave]');if(l)confirmLeave(l.dataset.leave)};
  $('#moreF').onsubmit=async e=>{e.preventDefault();const p=$('#moreP').value.trim();if(!p)return;
    try{const g=await joinWithPassword(p,!!(auth.currentUser&&auth.currentUser.isAnonymous));if(!myGroups.includes(g))myGroups.push(g);closeModal();enterGroup(g)}
    catch(err){$('#moreErr').textContent='Parola grupului e greșită.'}}}

/* admin leaves a group: their profile and votes disappear from it, but it stays in Admin → Grupuri to peek or rejoin */
function confirmLeave(g){const m=$('#modal'),name=groupInfo[g]&&groupInfo[g].name||g;
  m.innerHTML=`<div class="sheet"><h2>Ieși din „${esc(name)}”?</h2><p>Nu mai apari printre oamenii din grup, iar like-urile, „Merg și eu” și comentariile tale de acolo dispar. Grupul nu se șterge: îl vezi în continuare în Admin → Grupuri și poți intra oricând.</p>
    <div class="row"><button class="btn sec" id="dN">Nu</button><button class="btn" id="dY">Da, ies</button></div></div>`;
  m.classList.remove('hide');$('#dN').onclick=closeModal;
  $('#dY').onclick=async()=>{closeModal();try{
    for(const col of ['likes','going','comments'])for(const d of (await getDocs(collection(fs,'groups',g,col))).docs)if(d.data().uid===uid)await deleteDoc(d.ref);
    await deleteDoc(doc(fs,'groups',g,'profiles',uid));await deleteDoc(doc(fs,'groups',g,'members',uid));
    await setDoc(doc(fs,'users',uid),{hidden:arrayUnion(g)},{merge:true});hiddenG.add(g);
    toast('Ai ieșit din '+name+'. Îl găsești în Admin → Grupuri.');
    const vis=visibleGroups();await enterGroup(vis[0]||g)}catch(e){fail(e)}}}

/* ---------- admin: people in this group + all groups ---------- */
async function adminPanel(tab){const m=$('#modal');
  const tabs=`<div class="seg seg2"><button type="button" data-t="people" aria-selected="${tab==='people'}">Oameni</button><button type="button" data-t="groups" aria-selected="${tab==='groups'}">Grupuri</button></div>`;
  if(tab==='people'){
    const ids=Object.keys(S.profiles).sort((a,b)=>(S.profiles[a].name||'').localeCompare(S.profiles[b].name||''));
    const lab={};await Promise.all(ids.map(async id=>{try{const u=await getDoc(doc(fs,'users',id));lab[id]=u.exists()&&u.data().label||''}catch(e){}}));
    m.innerHTML=`<div class="sheet">${tabs}<h2>${esc(groupInfo[gid].name||gid)}: ${ids.length} oameni</h2><p class="who">Schimbă nume și poze sau scoate pe cineva din grupul ăsta.</p><ul class="alist">${ids.map(id=>`<li>${av(id)}<span class="nm">${esc(prof(id).name)}${id===uid?' (tu)':''}<small>${esc(lab[id]||'n-a mai intrat de la update')}</small></span><button data-ae="${esc(id)}">Editează</button>${id===uid?'':`<button class="del" data-ad="${esc(id)}">Scoate</button>`}</li>`).join('')}</ul>
      <div class="row"><button class="btn sec" id="aC">Închide</button></div></div>`;
  }else{
    let all=[];try{const s=await getDocs(collection(fs,'groups'));all=s.docs.map(d=>{groupInfo[d.id]=d.data();return{id:d.id,...d.data()}})}catch(e){fail(e)}
    m.innerHTML=`<div class="sheet">${tabs}<h2>Grupuri (${all.length})</h2><p class="who">Apasă pe un grup ca să intri în el.</p><ul class="alist">${all.map(g=>`<li><button class="gopen" data-go="${esc(g.id)}" aria-label="Intră în ${esc(g.name||g.id)}"><span class="gimg" style="background-image:url('${esc(okImg(g.photo)?g.photo:'party.jpg')}')"></span><span class="nm">${esc(g.name||g.id)}<small>${g.id===gid?'acum aici · ':hiddenG.has(g.id)?'ai ieșit · ':''}#${esc(g.id)}</small></span></button><button data-cp="${esc(g.id)}">Link</button><button data-ge="${esc(g.id)}">Editează</button></li>`).join('')}</ul>
      <div class="row"><button class="btn sec" id="aC">Închide</button><button class="btn" id="aN">+ Grup nou</button></div></div>`;
    $('#aN').onclick=()=>groupForm(null);
  }
  m.classList.remove('hide');$('#aC').onclick=closeModal;
  m.querySelector('.seg2').onclick=e=>{const b=e.target.closest('[data-t]');if(b)adminPanel(b.dataset.t)};
  m.querySelector('.alist').onclick=async e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.ae){closeModal();openOnboarding(b.dataset.ae)}
    else if(b.dataset.ad)confirmDelAccount(b.dataset.ad)
    else if(b.dataset.ge)groupForm(b.dataset.ge)
    else if(b.dataset.go){closeModal();enterGroup(b.dataset.go)}
    else if(b.dataset.cp){const url=location.origin+'/#'+b.dataset.cp;try{await navigator.clipboard.writeText(url);toast('Link copiat: '+url)}catch(err){toast(url)}}}}
async function groupForm(g){const m=$('#modal'),info=g?groupInfo[g]||{}:{};let pass='';
  if(g){try{const c=await getDoc(doc(fs,'groups',g,'private','config'));pass=c.exists()?c.data().pass||'':''}catch(e){}}
  let photo=okImg(info.photo)?info.photo:null;
  m.innerHTML=`<form class="sheet" id="gF"><h2>${g?'Editează grupul':'Grup nou'}</h2>
    <label for="gN">Numele grupului *</label><input id="gN" required maxlength="30" value="${esc(info.name||'')}" placeholder="ex: Colegii de la birou">
    <label for="gT">Titlul mare de pe ecranul de intrare</label><input id="gT" maxlength="30" value="${esc(info.title||'')}" placeholder="ex: Bine baaaa">
    <label for="gP">Parola grupului *</label><input id="gP" required maxlength="40" value="${esc(pass)}" placeholder="o dai doar oamenilor din grup">
    <label class="chk"><input type="checkbox" id="gDef"${info.defaultEvents===false?'':' checked'}> Evenimente comune (lista săptămânală de petreceri)</label>
    <p class="who">Debifează pentru un grup cu evenimente doar ale lui, de exemplu Revelion.</p>
    <label>Poza grupului</label><label class="gpick" for="gF2"><span id="gPrev">${photo?'':'Alege o poză'}</span></label><input id="gF2" type="file" accept="image/*" class="hide">
    <p class="err2" id="gErr"></p>
    <div class="row"><button type="button" class="btn sec" id="gC">Renunță</button><button class="btn" type="submit">Salvează</button></div>
    ${g&&g!==DEFAULT_GROUP?'<button type="button" class="ghost2 dangerL" id="gDel">Șterge grupul</button>':''}</form>`;
  m.classList.remove('hide');$('#gC').onclick=()=>adminPanel('groups');
  const paint=()=>{const b=document.querySelector('.gpick');b.style.backgroundImage=photo?`url("${photo}")`:'';$('#gPrev').textContent=photo?'':'Alege o poză'};paint();
  if($('#gDel'))$('#gDel').onclick=()=>{const m2=$('#modal');
    m2.innerHTML=`<div class="sheet"><h2>Ștergi grupul „${esc(info.name||g)}”?</h2><p>Dispar membrii, profilurile, like-urile, comentariile și activitățile lui. Conturile oamenilor rămân. Nu se poate anula.</p>
      <div class="row"><button class="btn sec" id="dN">Nu</button><button class="btn" id="dY">Da, șterge</button></div></div>`;
    $('#dN').onclick=()=>groupForm(g);
    $('#dY').onclick=async()=>{try{msg('Șterg grupul…','');closeModal();
      const mem=(await getDocs(collection(fs,'groups',g,'members'))).docs.map(d=>d.id);
      for(const c of ['members','profiles','acts','likes','going','comments','private'])for(const d of (await getDocs(collection(fs,'groups',g,c))).docs)await deleteDoc(d.ref);
      for(const u of mem)try{await updateDoc(doc(fs,'users',u),{groups:arrayRemove(g)})}catch(e){}
      if(pass)await deleteDoc(doc(fs,'joinCodes',await joinCode(pass)));
      await deleteDoc(doc(fs,'groups',g));delete groupInfo[g];myGroups=myGroups.filter(x=>x!==g);
      toast('Grup șters.');await enterGroup(gid===g?myGroups[0]:gid);adminPanel('groups')}catch(e){fail(e);startApp()}}};
  $('#gF2').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{photo=await resizeImg(f,900,false,.72);paint()}catch(err){$('#gErr').textContent='Nu pot citi poza.'}};
  $('#gF').onsubmit=async e=>{e.preventDefault();const name=$('#gN').value.trim(),title=$('#gT').value.trim(),np=$('#gP').value.trim();
    if(!name||!np)return;const btn=e.target.querySelector('[type=submit]');btn.disabled=true;$('#gErr').textContent='';
    try{
      const id=g||slug(name);if(!id)throw new Error('Numele trebuie să aibă litere.');
      if(!g&&(await getDoc(doc(fs,'groups',id))).exists())throw new Error('Există deja un grup cu numele ăsta.');
      const code=await joinCode(np),taken=await getDoc(doc(fs,'joinCodes',code));
      if(taken.exists()&&taken.data().gid!==id)throw new Error('Parola asta e deja folosită de alt grup.');
      const b=writeBatch(fs);
      const defaultEvents=$('#gDef').checked;
      b.set(doc(fs,'groups',id),{name,title:title||name,photo:photo||null,defaultEvents,updatedAt:Date.now(),...(g?{}:{createdAt:Date.now()})},{merge:true});
      if(pass&&pass.toLowerCase()!==np.toLowerCase())b.delete(doc(fs,'joinCodes',await joinCode(pass)));
      b.set(doc(fs,'joinCodes',code),{gid:id});
      b.set(doc(fs,'groups',id,'private','config'),{pass:np});
      if(!g){b.set(doc(fs,'groups',id,'members',uid),{admin:true,at:Date.now()});b.set(doc(fs,'users',uid),{groups:arrayUnion(id)},{merge:true})}
      await b.commit();
      groupInfo[id]={...info,name,title:title||name,photo,defaultEvents};if(!myGroups.includes(id))myGroups.push(id);
      toast(g?'Grup salvat.':'Grup creat! Link: '+location.origin+'/#'+id);adminPanel('groups');if(id===gid){brand(gid);chrome();render()}
    }catch(err){console.error(err);btn.disabled=false;$('#gErr').textContent=err.code==='permission-denied'?'Nu ai voie.':err.message}}}

/* ---------- one-time move of the old data into the la-fam group (runs once, by the admin) ---------- */
async function migrateIfNeeded(){
  try{if((await getDoc(doc(fs,'meta','migrated'))).exists())return}catch(e){console.error(e);return}
  msg('Mut datele…','Pun tot ce exista în grupul La Fam. O singură dată.');
  const g=DEFAULT_GROUP,code=await joinCode('show');
  let photo=null;try{const r=await fetch('bg.jpg');photo=await resizeImg(await r.blob(),900,false,.72)}catch(e){}
  const ops=[];const put=(path,data)=>ops.push([path,data]);const del=[];
  put(`groups/${g}`,{name:'La Fam',title:'Bine baaaa',photo,createdAt:Date.now()});
  put(`groups/${g}/private/config`,{pass:'show'});
  put(`joinCodes/${code}`,{gid:g});
  const get=async c=>(await getDocs(collection(fs,c))).docs;
  for(const d of await get('members')){const x=d.data();put(`groups/${g}/members/${d.id}`,{code,guest:!!x.guest,at:x.at||Date.now()});put(`users/${d.id}`,{groups:[g]})}
  put(`groups/${g}/members/${uid}`,{code,at:Date.now()});put(`users/${uid}`,{groups:[g]});
  for(const c of ['profiles','likes','going','comments'])for(const d of await get(c))put(`groups/${g}/${c}/${d.id}`,d.data());
  for(const d of await get('acts'))if(!/^s\d\d$/.test(d.id)){put(`groups/${g}/acts/${d.id}`,d.data());del.push(`acts/${d.id}`)}
  put('meta/migrated',{at:Date.now(),by:uid});
  for(let i=0;i<ops.length;i+=400){const b=writeBatch(fs);for(const [p,dt] of ops.slice(i,i+400))b.set(doc(fs,p),dt,{merge:true});await b.commit()}
  if(del.length){const b=writeBatch(fs);for(const p of del)b.delete(doc(fs,p));await b.commit()}
  toast('Datele vechi sunt acum în grupul La Fam.');
}
