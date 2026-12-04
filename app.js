(() => {
'use strict';
// Homepage layout density is styled in styles.css; keep this file focused on behavior.
const $=s=>document.querySelector(s), page=document.body.dataset.page||'home';
const FA_MOON_SVG='<svg viewBox="0 0 384 512" aria-hidden="true" focusable="false"><path d="M223.5 32C100 32 0 132.3 0 256S100 480 223.5 480c60.6 0 115.5-24.2 155.8-63.4c5-4.9 6.3-12.5 3.1-18.7s-10.1-9.7-17-8.5c-9.8 1.7-19.8 2.6-30.1 2.6c-96.9 0-175.5-78.8-175.5-176c0-65.8 36-123.1 89.3-153.3c6.1-3.5 9.2-10.5 7.7-17.3s-7.3-11.9-14.3-12.5c-6.3-.5-12.6-.8-19-.8z"/></svg>';
const FA_SUN_SVG='<svg viewBox="0 0 512 512" aria-hidden="true" focusable="false"><path d="M361.5 1.2c5 2.1 8.6 6.6 9.6 11.9L391 121l107.9 19.8c5.3 1 9.8 4.6 11.9 9.6s1.5 10.7-1.6 15.2L446.9 256l62.3 90.3c3.1 4.5 3.7 10.2 1.6 15.2s-6.6 8.6-11.9 9.6L391 391 371.1 498.9c-1 5.3-4.6 9.8-9.6 11.9s-10.7 1.5-15.2-1.6L256 446.9l-90.3 62.3c-4.5 3.1-10.2 3.7-15.2 1.6s-8.6-6.6-9.6-11.9L121 391 13.1 371.1c-5.3-1-9.8-4.6-11.9-9.6s-1.5-10.7 1.6-15.2L65.1 256 2.8 165.7c-3.1-4.5-3.7-10.2-1.6-15.2s6.6-8.6 11.9-9.6L121 121 140.9 13.1c1-5.3 4.6-9.8 9.6-11.9s10.7-1.5 15.2 1.6L256 65.1 346.3 2.8c4.5-3.1 10.2-3.7 15.2-1.6zM160 256a96 96 0 1 1 192 0 96 96 0 1 1 -192 0zm224 0a128 128 0 1 0 -256 0 128 128 0 1 0 256 0z"/></svg>';
let divisionTheme='light';
try{divisionTheme=localStorage.getItem('division_theme')==='dark'?'dark':'light'}catch{}
document.documentElement.dataset.theme=divisionTheme;
function syncDivisionThemeButton(){const b=document.getElementById('divisionThemeToggle');if(!b)return;const dark=divisionTheme==='dark',label=dark?'Light mode':'Dark mode';b.innerHTML=(dark?FA_SUN_SVG:FA_MOON_SVG)+'<span class="header-action-label">'+label+'</span>';b.setAttribute('aria-label','Switch to '+label.toLowerCase());b.title='Switch to '+label.toLowerCase();b.setAttribute('aria-pressed',String(dark))}
function setDivisionTheme(theme){divisionTheme=theme==='dark'?'dark':'light';document.documentElement.dataset.theme=divisionTheme;try{localStorage.setItem('division_theme',divisionTheme)}catch{}syncDivisionThemeButton()}
const games=[];
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
let currentUser=null,currentProfile=null,favoriteIds=[],likedIds=[],historyIds=[],authReady=false,stateLoadId=0,gamesLoadState='loading',recordedPlayKey='',recordingPlayKey='',notificationBound=false,notificationChannel=null;const sb=window.divisionSupabase;const user=()=>currentUser?{...currentUser,username:currentProfile?.username||currentUser.user_metadata?.username||currentUser.email?.split('@')[0]||'Player',email:currentUser.email,avatar_url:currentProfile?.avatar_url||null}:null;(()=>{let u=read('division_user',null);if(u&&u.password){delete u.password;write('division_user',u)}let a=read('division_accounts',[]);if(a.some(x=>x&&Object.prototype.hasOwnProperty.call(x,'password'))){a=a.map(x=>{let copy={...x};delete copy.password;return copy});write('division_accounts',a)}})();
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function verifiedBadge(role){return role==='admin'?'<span class="verified-badge" title="Verified official Division account" aria-label="Verified official Division account"><span aria-hidden="true">✓</span></span>':''}
function profileAvatarMarkup(p,sizeClass='profile-avatar-small'){const name=String(p?.username||'Player');return '<span class="'+sizeClass+'">'+(p?.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="">':esc(name.charAt(0).toUpperCase()))+'</span>'}
function brand(){return '<a class="brand brand-wordmark division-brand" href="index.html" aria-label="Division home"><img src="assets/division-fox-logo.png" alt="" width="42" height="42"><span>Division</span></a>'}
function header(){let u=user();const fa=(name)=>'<i class="fa-solid '+name+'" aria-hidden="true"></i>';const search=fa('fa-magnifying-glass'),panic=fa('fa-triangle-exclamation');const profile=u?'<a class="account-pill header-icon-link" href="profile.html" aria-label="Profile: '+esc(u.username||'Player')+'" title="Open '+esc(u.username||'Player')+' profile">'+profileAvatarMarkup(u,'avatar')+'<span class="account-name">'+esc(u.username||'Player')+'</span></a>':'<a class="btn ghost header-icon-link" href="login.html" aria-label="Log in" title="Log in">'+fa('fa-right-to-bracket')+'<span class="header-action-label">Log in</span></a><a class="btn primary header-icon-link" href="signup.html" aria-label="Join" title="Join">'+fa('fa-user-plus')+'<span class="header-action-label">Join</span></a>';const admin=currentProfile?.role==='admin'&&u?.email?.toLowerCase()==='admin.division.games@gmail.com'?'<a class="btn ghost header-icon-link" href="admin.html" aria-label="Admin" title="Admin">'+fa('fa-shield-halved')+'</a>':'';const links='';return '<header class="topbar"><button class="division-menu-toggle header-icon-link" id="divisionMenuToggle" type="button" aria-label="Open navigation" title="Navigation"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>'+brand()+'<label class="header-search">'+search+'<input id="topSearch" type="search" placeholder="Search games..." aria-label="Search games" autocomplete="off"><button class="search-clear" id="clearTopSearch" type="button" aria-label="Clear search" hidden>×</button><div class="header-search-results" id="headerSearchResults" hidden></div></label><button class="panic-key header-icon-link" type="button" id="panicKey" aria-label="Panic key" title="Panic key">'+panic+'<span class="panic-key-label">Panic Key</span></button><button class="division-theme-toggle header-icon-link" id="divisionThemeToggle" type="button" aria-label="Switch to dark mode" title="Switch to dark mode">'+FA_MOON_SVG+'<span class="header-action-label">Dark mode</span></button><div class="actions">'+links+admin+profile+'</div></header>'}
function footer(){return '<footer class="footer division-footer"><span>© 2026 Division. Play different.</span><nav class="division-footer-links" aria-label="Footer links"><a href="about.html">About</a><a href="developer.html">Developer</a><a href="new-games.html">New games</a><a href="contact.html">Contact</a><a href="report.html">Report a problem</a><a href="request-game.html">Request a game</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><a href="cookies.html">Cookies</a><a href="community-guidelines.html">Community rules</a><a href="copyright.html">Copyright</a><a href="game-disclaimer.html">Game disclaimer</a><a href="account-data.html">Account & data</a><a href="settings.html">Settings</a></nav><span><strong class="official-footer-label">Official Division website</strong></span></footer>'}
function shell(content){return content}
function mountPage(markup) {
  const app = $('#app');
  if (!app) return;
  app.innerHTML = markup;
  const authPage = page === 'login' || page === 'signup';
  const head = $('#division-header');
  const foot = $('#division-footer');
  const wrapper = $('#division-shell');

  if (head) {
    head.innerHTML = authPage ? '' : header();
    if (page === 'home') {
      const source = $('#home-header-search');
      const generated = head.querySelector('.header-search');
      if (source && generated) {
        const search = source.content.firstElementChild.cloneNode(true);
        generated.replaceWith(search);
      }

      const toggle = document.getElementById('divisionMenuToggle');
      const collapse = document.getElementById('divisionSidebarCollapse');
      const backdrop = document.querySelector('.division-sidebar-backdrop');
      const sidebar = document.getElementById('divisionSidebar');
      const setDrawer = open => {
        document.body.classList.toggle('division-sidebar-open', open);
        if (backdrop) backdrop.hidden = !open;
        if (toggle) toggle.setAttribute('aria-expanded', String(open));
      };
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', () => {
          if (window.matchMedia('(max-width: 900px)').matches) {
            setDrawer(!document.body.classList.contains('division-sidebar-open'));
          } else {
            document.body.classList.toggle('division-sidebar-collapsed');
          }
        });
      }
      if (collapse) collapse.addEventListener('click', () => document.body.classList.toggle('division-sidebar-collapsed'));
      if (backdrop) backdrop.addEventListener('click', () => setDrawer(false));
      if (sidebar) sidebar.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setDrawer(false)));
    }
  }

  if(currentUser&&!authPage){const actions=head?.querySelector('.actions');if(actions&&!actions.querySelector('#divisionNotifications')){const account=actions.querySelector('.account-pill')||actions.querySelector('a[href="signup.html"]')||actions.querySelector('a[href="login.html"]');const notificationMarkup='<div class="division-notification-wrap"><button class="btn ghost icon-link header-icon-link division-notification-bell" id="divisionNotifications" type="button" aria-label="Notifications" title="Notifications"><i class="fa-solid fa-bell" aria-hidden="true"></i><span id="divisionNotificationCount" hidden></span></button><div class="division-notification-panel" id="divisionNotificationPanel" hidden><div class="division-notification-head"><strong>Notifications</strong><button type="button" id="divisionMarkAllRead">Mark all read</button></div><div id="divisionNotificationList"><p class="muted">Loading…</p></div></div></div>';if(account)account.insertAdjacentHTML('beforebegin',notificationMarkup);else actions.insertAdjacentHTML('beforeend',notificationMarkup)}}
  if (foot) foot.innerHTML = authPage ? '' : footer();
  if (wrapper) wrapper.classList.toggle('auth-shell', authPage);
}
const PANIC_DEFAULT_URL='https://classroom.google.com/';
const PANIC_URL_KEY='division_panic_url';
const PANIC_INTRO_KEY='division_panic_intro_seen';
function panicSavedUrl(){try{const v=localStorage.getItem(PANIC_URL_KEY);return v&&validPanicUrl(v)?v:PANIC_DEFAULT_URL}catch{return PANIC_DEFAULT_URL}}
function validPanicUrl(value){try{const u=new URL(String(value).trim());return u.protocol==='https:'||u.protocol==='http:'}catch{return false}}
function savePanicUrl(value){const url=String(value||'').trim();if(!validPanicUrl(url))return false;try{localStorage.setItem(PANIC_URL_KEY,url);return true}catch{return false}}
function panicGo(){openPanicQuickPanel()}
function positionPanicPanel(panel){const button=document.getElementById('panicKey'),r=button?.getBoundingClientRect();panel.style.position='fixed';panel.style.zIndex='10001';panel.style.width='min(310px, calc(100vw - 20px))';if(!r){panel.style.top='72px';panel.style.right='12px';return}const width=Math.min(310,window.innerWidth-20);let left=Math.max(10,Math.min(window.innerWidth-width,r.right-width));let top=r.bottom+8;if(top+panel.offsetHeight>window.innerHeight-10)top=Math.max(10,r.top-panel.offsetHeight-8);panel.style.left=left+'px';panel.style.top=top+'px'}
function createPanicPanel(title,copy){document.getElementById('panicSetupOverlay')?.remove();const panel=document.createElement('section');panel.className='panic-setup-card panic-quick-panel';panel.id='panicSetupOverlay';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');panel.setAttribute('aria-labelledby','panicSetupTitle');panel.innerHTML='<button class="panic-panel-close" type="button" aria-label="Close Panic Key panel">×</button><div class="panic-panel-kicker">DIVISION QUICK SWITCH</div><h2 id="panicSetupTitle">'+title+'</h2><p class="panic-setup-copy" id="panicSetupCopy">'+copy+'</p><div id="panicSetupFormArea" hidden><form id="panicSetupForm" class="panic-setup-form"><label for="panicDestination">Website URL</label><input id="panicDestination" class="field" type="url" inputmode="url" placeholder="https://classroom.google.com/" value="'+esc(panicSavedUrl())+'" autocomplete="url"><p class="panic-setup-help">Use a full http:// or https:// address.</p><button class="btn primary" type="submit">Save destination</button><button class="btn ghost" id="panicUseClassroom" type="button">Skip · Use Google Classroom</button></form></div><div class="panic-setup-actions" id="panicIntroActions"><button class="btn primary" id="panicIntroOkay" type="button">Okay</button><button class="btn ghost" id="panicIntroSkip" type="button">Skip</button></div><p class="panic-setup-error" id="panicSetupError" role="alert" hidden></p>';document.body.appendChild(panel);positionPanicPanel(panel);panel.querySelector('.panic-panel-close').onclick=()=>panel.remove();return panel}
function openPanicSetup(showIntro=false){const panel=createPanicPanel(showIntro?'What is the Panic Key?':'Choose your Panic Key website',showIntro?'It opens a small quick-switch panel over Division. You can open your saved site in a new tab and return to the same game without restarting it.':'Choose a website to open in a new tab. Your game stays open behind this panel.');const formArea=panel.querySelector('#panicSetupFormArea'),actions=panel.querySelector('#panicIntroActions'),title=panel.querySelector('#panicSetupTitle'),copy=panel.querySelector('#panicSetupCopy');const showForm=()=>{try{localStorage.setItem(PANIC_INTRO_KEY,'1')}catch{};formArea.hidden=false;actions.hidden=true;title.textContent='Choose your Panic Key website';copy.textContent='This website opens in a new tab, so your current game remains open.';positionPanicPanel(panel);panel.querySelector('#panicDestination')?.focus()};panel.querySelector('#panicIntroOkay').onclick=showForm;panel.querySelector('#panicIntroSkip').onclick=()=>{savePanicUrl(PANIC_DEFAULT_URL);try{localStorage.setItem(PANIC_INTRO_KEY,'1')}catch{};panel.remove();toast('Google Classroom saved. Your game stays open.')};panel.querySelector('#panicSetupForm').onsubmit=e=>{e.preventDefault();const input=panel.querySelector('#panicDestination'),error=panel.querySelector('#panicSetupError');if(!validPanicUrl(input.value)){error.textContent='Please enter a valid http:// or https:// website URL.';error.hidden=false;input.focus();return}if(!savePanicUrl(input.value)){error.textContent='Could not save this destination in your browser.';error.hidden=false;return}panel.remove();toast('Panic Key destination saved.')};panel.querySelector('#panicUseClassroom').onclick=()=>{if(savePanicUrl(PANIC_DEFAULT_URL)){panel.remove();toast('Google Classroom saved. Your game stays open.')}else{const error=panel.querySelector('#panicSetupError');error.textContent='Could not save in this browser.';error.hidden=false}};if(!showIntro)showForm()}
function openPanicQuickPanel(){if(!localStorage.getItem(PANIC_URL_KEY)){openPanicSetup(!localStorage.getItem(PANIC_INTRO_KEY));return}const panel=createPanicPanel('Panic Key', 'Your game is still running behind this panel. Open your saved website in a new tab, or close this panel to continue playing.');const area=panel.querySelector('#panicSetupFormArea'),actions=panel.querySelector('#panicIntroActions');area.hidden=false;actions.hidden=true;area.innerHTML='<div class="panic-quick-actions"><a class="btn primary" id="panicOpenSavedSite" href="'+esc(panicSavedUrl())+'" target="_blank" rel="noopener noreferrer">Open saved website ↗</a><button class="btn ghost" id="panicReturnGame" type="button">Return to game</button><button class="btn ghost" id="panicChangeSite" type="button">Change website</button></div>';panel.querySelector('#panicReturnGame').onclick=()=>panel.remove();panel.querySelector('#panicChangeSite').onclick=()=>openPanicSetup(false);positionPanicPanel(panel)}
function maybeShowPanicIntro(){try{if(!localStorage.getItem(PANIC_INTRO_KEY)&&!localStorage.getItem(PANIC_URL_KEY))openPanicSetup(true)}catch{openPanicSetup(true)}}
function gameCards(list=games,variant=''){
if(!list.length){
if(gamesLoadState==='loading')return '<div class="empty-state"><strong>Loading games…</strong><p>Getting the published games from Division.</p></div>';
if(gamesLoadState==='error')return '<div class="empty-state"><strong>Games could not load</strong><p>Check your connection and try again.</p><button class="btn primary" type="button" id="retryGames">Retry</button></div>';
return '<div class="empty-state"><strong>No games here yet</strong><p>Games will appear here when they are published.</p></div>';
}
const ranked=[...list].sort((a,b)=>Number(b.play_count||0)-Number(a.play_count||0));
const mostPlayed=ranked.length&&Number(ranked[0].play_count||0)>0?String(ranked[0].id):'';
return list.map(g=>{
const big=(variant==='explore-card'||variant==='for-you-card')&&mostPlayed&&String(g.id)===mostPlayed;
const image=normalizeImageUrl(g.image_url);
const hotTag=g.is_hot===true?'<span class="game-hot-tag" aria-label="Hot game">HOT</span>':'';
const media=image?'<img class="game-thumb" src="'+esc(image)+'" alt="'+esc(g.name)+'" width="320" height="180" loading="lazy" decoding="async" fetchpriority="low" onerror="this.classList.add(&quot;image-missing&quot;);this.removeAttribute(&quot;src&quot;)">':'<span class="game-thumb game-thumb-placeholder" aria-label="'+esc(g.name)+' cover image not added yet"><span>'+esc(String(g.name||'IO').slice(0,2).toUpperCase())+'</span></span>';
if(variant==='explore-card')return '<a class="game-card explore-card-image-only" data-explore-id="'+esc(g.id)+'" href="game.html?game='+encodeURIComponent(g.id)+'" aria-label="Play '+esc(g.name)+'">'+media+hotTag+'</a>';return '<a class="game-card '+esc(variant)+(big?' explore-most-played'+(variant==='for-you-card'?' for-you-most-played':''):'')+'" data-explore-id="'+esc(g.id)+'" href="game.html?game='+encodeURIComponent(g.id)+'" aria-label="Play '+esc(g.name)+'">'+media+hotTag+'<span class="game-card-copy"><span class="game-name">'+esc(g.name)+'</span></span></a>';
}).join('');
}
function homepageGameScore(g){return Number(g.play_count||0)*100+(g.is_hot===true?40:0)+(g.popular===true?30:0)+(g.featured===true?25:0)+(g.recommended===true?12:0)}
function home(){
const localRecent=(()=>{try{const value=JSON.parse(localStorage.getItem('division_recent_games')||'[]');return Array.isArray(value)?value:[]}catch{return []}})();
const recentIds=[...new Set([...localRecent,...historyIds])].slice(0,12);
const recent=recentIds.map(id=>games.find(g=>String(g.id)===String(id))).filter(Boolean).slice(0,8);
const recentMarkup=recent.length?gameCards(recent,'recent-card'):'';
const ranked=[...games].sort((a,b)=>homepageGameScore(b)-homepageGameScore(a)||new Date(b.created_at||0)-new Date(a.created_at||0));
/* Give every main homepage discovery rail its own games. Priority is intentional:
   Featured → Hot → Popular → New → Play Together → category rails. */
const usedOnHome=new Set(recent.map(g=>String(g.id)));
const takeUnique=(list,limit)=>{const picked=[];for(const game of list){const id=String(game.id);if(usedOnHome.has(id))continue;usedOnHome.add(id);picked.push(game);if(picked.length>=limit)break}return picked};
const featured=takeUnique(ranked.filter(g=>g.featured===true),5);
const hot=takeUnique(ranked.filter(g=>g.is_hot===true),8);
const popular=takeUnique(ranked.filter(g=>g.popular===true),8);
const newest=takeUnique([...games].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)),7);
const actualCategories=[...new Set(games.map(g=>String(g.category||'').trim()).filter(Boolean))];
const preferred=['Adventure','Skill Games','Action','IO Games','Puzzle','Platform','Driving','Racing','Sports','Simulation','Shooting','Fighting'];
actualCategories.sort((a,b)=>{const ai=preferred.findIndex(x=>x.toLowerCase()===a.toLowerCase()),bi=preferred.findIndex(x=>x.toLowerCase()===b.toLowerCase());return (ai<0?999:ai)-(bi<0?999:bi)||a.localeCompare(b)});
const together=takeUnique(ranked.filter(g=>/multi|co.?op|together/i.test(String(g.category||''))||g.multiplayer===true||g.is_multiplayer===true),8);
const categoryMarkup=actualCategories.filter(cat=>!/multi|co.?op|together/i.test(cat)).map((cat,index)=>{const list=takeUnique(ranked.filter(g=>String(g.category||'').toLowerCase()===cat.toLowerCase()),14);if(!list.length)return '';const title=cat.replace(/\b\w/g,c=>c.toUpperCase())+(/games?$/i.test(cat)?'':' Games');return '<section class="category-game-section category-band" data-category-section="'+esc(cat)+'"><div class="category-game-head"><h2>'+esc(title)+'</h2><a class="see-all-category" href="explore.html?category='+encodeURIComponent(cat)+'"><svg class="see-all-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3ZM5 5h6v2H7v10h10v-4h2v6H5V5Z" fill="currentColor"/></svg><span class="sr-only">See all</span></a></div><div class="game-rail category-game-rail" id="categoryRail'+index+'">'+gameCards(list.slice(0,14),'category-card')+'</div></section>'}).join('');
const sidebarCategoryMarkup=actualCategories.filter(cat=>!/multi|co.?op|together/i.test(cat)).map((cat,index)=>{const low=cat.toLowerCase();const icon=/action|shoot|fight/.test(low)?'fa-bolt':/driv|racing/.test(low)?'fa-car-side':/sport/.test(low)?'fa-trophy':/puzz|skill|brain/.test(low)?'fa-puzzle-piece':/advent/.test(low)?'fa-compass':/simulat/.test(low)?'fa-gamepad':/platform/.test(low)?'fa-shapes':'fa-dice';return '<a class="division-side-link division-category-link" href="explore.html?category='+encodeURIComponent(cat)+'" title="View all '+esc(cat)+' games"><i class="fa-solid '+icon+'" aria-hidden="true"></i><span>'+esc(cat)+'</span></a>'}).join('');
const adminSideLink=currentProfile?.role==='admin'&&user()?.email?.toLowerCase()==='admin.division.games@gmail.com'?'<a class="division-side-link" href="admin.html"><i class="fa-solid fa-shield-halved" aria-hidden="true"></i><span>Admin Studio</span></a>':'';
const sidebarMarkup='<button class="division-sidebar-backdrop" type="button" aria-label="Close navigation" hidden></button><aside class="division-sidebar" id="divisionSidebar" aria-label="Game navigation"><div class="division-sidebar-top"><span class="division-sidebar-label">PLAY</span><button class="division-sidebar-collapse" id="divisionSidebarCollapse" type="button" aria-label="Collapse sidebar" title="Collapse sidebar"><i class="fa-solid fa-angles-left" aria-hidden="true"></i></button></div><nav class="division-sidebar-nav"><a class="division-side-link is-active" href="index.html"><i class="fa-solid fa-house" aria-hidden="true"></i><span>Home</span></a><a class="division-side-link" href="explore.html"><i class="fa-solid fa-compass" aria-hidden="true"></i><span>Explore games</span></a>'+(recent.length?'<a class="division-side-link" href="#recently-played"><i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i><span>Recently played</span></a>':'')+'<div class="division-sidebar-divider"></div><div class="division-sidebar-label division-sidebar-categories-label">CATEGORIES</div>'+sidebarCategoryMarkup+'</nav><div class="division-sidebar-bottom">'+adminSideLink+'<a class="division-side-link" href="settings.html"><i class="fa-solid fa-gear" aria-hidden="true"></i><span>Settings</span></a><a class="division-side-link" href="profile.html"><i class="fa-solid fa-user" aria-hidden="true"></i><span>Profile</span></a></div></aside>';
const template=document.getElementById('home-template');
if(!template)return '<div class="page"><div class="panel"><h1>Division</h1><p>Homepage template is missing.</p></div></div>';
let markup=template.innerHTML;
if(!recent.length)markup=markup.replace(/<section\b(?=[^>]*\bid=["']recently-played["'])[\s\S]*?<\/section>/i,'');
const togetherMarkup=together.length?'<section class="game-rail-section play-together-section" id="play-together"><div class="section-head"><h2>Play Together</h2></div><div class="game-rail" id="playTogetherRail">'+gameCards(together,'category-card')+'</div></section>':'';
const homeContent=markup
.replace('<!-- RECENT_CARDS -->',recentMarkup)
.replace('<!-- FEATURED_CARDS -->',gameCards(featured,'today-featured-card'))
.replace('<!-- POPULAR_CARDS -->',gameCards(popular,'popular-card'))
.replace('<!-- HOT_CARDS -->',gameCards(hot,'hot-card'))
.replace('<!-- NEW_CARDS -->',gameCards(newest,'new-release-card'))
.replace('<!-- PLAY_TOGETHER_SECTION -->',togetherMarkup)
.replace('<!-- CATEGORY_SECTIONS -->',categoryMarkup)
;
return shell('<div class="division-home-layout">'+sidebarMarkup+'<div class="division-home-main">'+homeContent+'</div></div>');
}
function explore(){
const categories=[...new Set(games.map(g=>String(g.category||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
const selectedCategory=new URLSearchParams(location.search).get('category')||'all';
const selected=categories.find(cat=>cat.toLowerCase()===selectedCategory.toLowerCase())||'all';
const chips='<button class="explore-filter-chip'+(selected==='all'?' is-active':'')+'" type="button" data-explore-category="all">All games</button>'+categories.map(cat=>'<button class="explore-filter-chip'+(cat===selected?' is-active':'')+'" type="button" data-explore-category="'+esc(cat)+'">'+esc(cat)+'</button>').join('');
const grid=gamesLoadState==='loading'?'<div class="empty-state"><strong>Loading games…</strong><p>Getting the full Division library.</p></div>':gamesLoadState==='error'?'<div class="empty-state"><strong>Games could not load</strong><p>Check your connection and try again.</p><button class="btn primary" type="button" id="retryGames">Retry</button></div>':games.length?gameCards(games,'explore-card'):'<div class="empty-state"><strong>No games published yet</strong><p>New games will appear here when they are published.</p></div>';
return '<main class="explore-page"><section class="explore-page-heading"><div><span class="eyebrow">THE DIVISION ARCADE</span><h1>'+ (selected==='all'?'All games':esc(selected)+' Games') +'</h1><p>'+ (selected==='all'?'Find your next favourite. Pick a game and play instantly.':'Explore every '+esc(selected.toLowerCase())+' game on Division.') +'</p></div><div class="explore-total"><strong id="exploreGameCount">'+games.length+'</strong><span>games</span></div></section><section class="explore-library"><div class="explore-library-toolbar"><label class="explore-inline-search"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><input id="exploreSearch" type="search" placeholder="Search all games…" autocomplete="off"></label><div class="explore-filter-row" id="exploreCategoryFilters">'+chips+'</div></div><div class="explore-results-line"><strong id="exploreResultsCount">'+games.length+' games</strong><span>More games are added to the library regularly.</span></div><div class="game-grid explore-all-grid" id="exploreGameGrid">'+grid+'</div></section></main>';
}
function updateExploreLibrary(){
const q=String($('#exploreSearch')?.value||$('#topSearch')?.value||'').trim();
const params=new URLSearchParams(location.search);
const active=document.querySelector('[data-explore-category].is-active');
const category=active?.dataset.exploreCategory||params.get('category')||'all';
const matches=games.filter(g=>(category==='all'||String(g.category||'').toLowerCase()===category.toLowerCase())&&gameMatchesSearch(g,q));
const grid=$('#exploreGameGrid'),count=$('#exploreResultsCount'),total=$('#exploreGameCount');
if(grid)grid.innerHTML=gameCards(matches,'explore-card');
if(count)count.textContent=matches.length+' '+(matches.length===1?'game':'games');
if(total)total.textContent=games.length;
}

function auth(which){
const template=document.getElementById('auth-template');
if(!template)return '<div class="auth-wrap"><div class="auth-box"><h2>Division</h2><p>Authentication template missing.</p></div></div>';
return shell(template.innerHTML.replace('<!-- AUTH_BRAND -->',brand()));
}

function publicProfileId(){return new URLSearchParams(location.search).get('id')||''}
function countryFlag(code){const c=String(code||'').toUpperCase();return /^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):''}
function countryMarkup(code,name){if(!code||!name)return '<span class="profile-country muted">Country not detected yet</span>';return '<span class="profile-country" title="Country estimated using an external IP geolocation service. Division saves only your country, not your IP address.">'+countryFlag(code)+' '+esc(name)+'</span>'}
function detectAndSaveCountry(){if(countryDetectionStarted||!currentUser||!currentProfile||currentProfile.role==='admin'||!sb)return;countryDetectionStarted=true;fetch('https://ipapi.co/json/',{headers:{Accept:'application/json'}}).then(r=>{if(!r.ok)throw new Error('Country lookup unavailable');return r.json()}).then(async data=>{const code=String(data.country_code||'').toUpperCase(),name=String(data.country_name||'').trim();if(!/^[A-Z]{2}$/.test(code)||!name)return;if(currentProfile?.country_code===code&&currentProfile?.country_name===name)return;const update=await sb.from('profiles').update({country_code:code,country_name:name}).eq('id',currentUser.id);if(update.error){console.warn('Country could not be saved:',update.error);return}currentProfile={...currentProfile,country_code:code,country_name:name};if(page==='profile'&&!publicProfileId())render()}).catch(error=>console.info('Country detection skipped:',error.message))}
function publicProfileMarkup(p){const isAdmin=p.role==='admin',display=isAdmin?'Division':String(p.username||'Player'),joined=p.created_at?new Date(p.created_at).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}):'Unknown';if(isAdmin)return shell('<main class="page public-profile-page"><section class="panel public-profile-head official-admin-profile"><div class="public-profile-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="Official Division mascot">':'D')+'</div><div class="public-profile-main"><div class="eyebrow">OFFICIAL DIVISION ACCOUNT</div><h1 class="page-title">'+esc(display)+verifiedBadge(p.role)+'</h1><p class="profile-bio">Division is a browser-game discovery site. Explore games, browse genres and play on the web.</p><div class="public-profile-meta"><span>Official website account</span><span>Browser games</span></div></div></section><a class="btn ghost public-profile-back" href="javascript:history.back()">← Back</a></main>');const full=[p.first_name,p.last_name].filter(Boolean).join(' ');return shell('<main class="page public-profile-page"><section class="panel public-profile-head"><div class="public-profile-avatar">'+(p.avatar_url?'<img src="'+esc(p.avatar_url)+'" alt="'+esc(display)+' profile photo">':esc(display.charAt(0).toUpperCase()))+'</div><div class="public-profile-main"><div class="eyebrow">DIVISION PLAYER</div><h1 class="page-title">'+esc(display)+'</h1>'+(full?'<p class="public-profile-fullname">'+esc(full)+'</p>':'')+'<p class="profile-bio">'+esc(p.bio||'This player hasn’t added a bio yet.')+'</p>'+countryMarkup(p.country_code,p.country_name)+'<div class="public-profile-meta"><span>Joined '+esc(joined)+'</span><span>Division player</span></div></div></section><a class="btn ghost public-profile-back" href="javascript:history.back()">← Back</a></main>')}
function profile(){
const publicId=publicProfileId();
if(publicId){
if(publicProfileLoaded===publicId&&publicProfileData)return publicProfileMarkup(publicProfileData);
if(publicProfileLoaded===publicId&&!publicProfileData)return shell('<div class="page"><div class="panel"><h1 class="page-title">Player not found</h1><p class="muted">This profile may be private or no longer available.</p><a class="btn primary" href="index.html">Back to games</a></div></div>');
return shell('<div class="page"><div class="panel public-profile-loading"><p class="muted">Loading player profile…</p></div></div>');
}
let u=user();
if(!u)return shell('<div class="page"><div class="panel"><h1 class="page-title">Player profile</h1><p class="muted">Sign in to view your profile.</p><a class="btn primary" href="login.html">Log in</a></div></div>');
const initials=esc((u.username||'P')[0].toUpperCase());
const joined=currentProfile?.created_at?new Date(currentProfile.created_at).toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'}):'Recently';
const adminPanel=currentProfile?.role==='admin'&&user()?.email?.toLowerCase()==='admin.division.games@gmail.com'?'<section class="panel admin-private-profile"><div class="eyebrow">PRIVATE ADMIN VIEW</div><h2>Division admin</h2><p>This section is visible only while you are signed in to the admin account. Public visitors see the official Division profile, not this private panel.</p><a class="btn primary" href="admin.html">Open Admin Studio</a></section>':'';
const template=document.getElementById('profile-template');
if(!template)return shell('<div class="page"><div class="panel"><h1>Profile template missing</h1></div></div>');
let markup=template.innerHTML;
const values={
'PROFILE_AVATAR':u.avatar_url?'<img class="profile-photo" src="'+esc(u.avatar_url)+'" alt="Profile photo">':initials,
'PROFILE_USERNAME':esc(u.username),
'PROFILE_VERIFIED':verifiedBadge(currentProfile?.role),
'PROFILE_EMAIL':esc(u.email),
'PROFILE_BIO':esc(currentProfile?.bio||''),
'PROFILE_JOINED':esc(joined),
'PROFILE_COUNTRY':countryMarkup(currentProfile?.country_code,currentProfile?.country_name),
'PROFILE_FAV_COUNT':String(favoriteIds.length),
'PROFILE_LIKE_COUNT':String(likedIds.length),
'PROFILE_HISTORY_COUNT':String(historyIds.length),
'PROFILE_ADMIN_PANEL':adminPanel,
'PROFILE_FAV_CARDS':gameCards(games.filter(g=>favoriteIds.includes(g.id))),
'PROFILE_LIKE_CARDS':gameCards(games.filter(g=>likedIds.includes(g.id))),
'PROFILE_HISTORY_CARDS':gameCards(games.filter(g=>historyIds.includes(g.id))),
'PROFILE_SETTING_USERNAME':esc(u.username),
'PROFILE_SETTING_EMAIL':esc(u.email)
};
for(const [key,value] of Object.entries(values))markup=markup.replace('<!-- '+key+' -->',value);

const currentId=String(g.id);
const localRecent=(()=>{try{const saved=JSON.parse(localStorage.getItem('division_recent_games')||'[]');return Array.isArray(saved)?saved:[]}catch{return []}})();
const recentIds=[...new Set([...localRecent,...historyIds].map(String))].filter(gameId=>gameId!==currentId);
const recentlyPlayed=recentIds.map(gameId=>games.find(item=>String(item.id)===gameId)).filter(Boolean).slice(0,8);
const recentMarkup=recentlyPlayed.length?gameCards(recentlyPlayed,'game-related-card'):'';
const currentCategory=normalizeSearchText(g.category||'');
const currentTags=(Array.isArray(g.tags)?g.tags:String(g.tags||'').split(/[;,]/)).map(normalizeSearchText).filter(Boolean);
const similar=games.filter(item=>String(item.id)!==currentId).map(item=>{
  const categoryMatch=currentCategory&&normalizeSearchText(item.category||'')===currentCategory;
  const itemTags=(Array.isArray(item.tags)?item.tags:String(item.tags||'').split(/[;,]/)).map(normalizeSearchText).filter(Boolean);
  const sharedTags=itemTags.filter(tag=>currentTags.includes(tag)).length;
  const score=(categoryMatch?100:0)+(sharedTags*25)+(item.recommended===true?8:0)+(item.popular===true?5:0)+(item.featured===true?3:0);
  return {item,score};
}).filter(entry=>entry.score>0).sort((a,b)=>b.score-a.score||Number(b.item.play_count||0)-Number(a.item.play_count||0)).slice(0,8).map(entry=>entry.item);
const similarMarkup=similar.length?gameCards(similar,'game-related-card'):'';
markup=markup.replace('<!-- GAME_SIMILAR_GAMES -->',similarMarkup).replace('<!-- GAME_RECENTLY_PLAYED -->',recentMarkup);
if(!similar.length)markup=markup.replace(/<section\b(?=[^>]*\bid=["']similar-games-section["'])[\s\S]*?<\/section>/i,'');
if(!recentlyPlayed.length)markup=markup.replace(/<section\b(?=[^>]*\bid=["']recently-played-section["'])[\s\S]*?<\/section>/i,'');
return shell(markup);
}
let publicProfileRequest='',publicProfileLoaded='',publicProfileData=null,countryDetectionStarted=false;
async function loadPublicProfileView(){const id=publicProfileId();if(!id||!sb||publicProfileLoaded===id||publicProfileRequest===id)return;publicProfileRequest=id;const result=await sb.from('profiles').select('id,username,role,created_at,avatar_url,bio,first_name,last_name,country_code,country_name').eq('id',id).maybeSingle();publicProfileRequest='';if(publicProfileId()!==id)return;const app=$('#app');if(result.error||!result.data){publicProfileLoaded=id;publicProfileData=null;if(app)mountPage(shell('<div class="page"><div class="panel"><h1 class="page-title">Player not found</h1><p class="muted">This profile may be private or no longer available.</p><a class="btn primary" href="index.html">Back to games</a></div></div>'));return}const p=result.data;publicProfileLoaded=id;publicProfileData=p;if(app)mountPage(publicProfileMarkup(p))}
function settings(){
const u=user()||{username:'Guest',email:'Not signed in'};
const template=document.getElementById('settings-template');
if(!template)return shell('<div class="page"><div class="panel"><h1>Settings template missing</h1></div></div>');
let markup=template.innerHTML;
 const holder=document.createElement('div');holder.innerHTML=markup;
 const usernameField=holder.querySelector('[name="username"]'),emailField=holder.querySelector('[name="email"]'),bioField=holder.querySelector('[name="bio"]'),panicField=holder.querySelector('#panicSettingsUrl'),cooldownHint=holder.querySelector('#usernameCooldownHint');
 if(usernameField)usernameField.value=u.username==='Guest'?'':u.username;
 const changedAt=currentProfile?.username_changed_at?new Date(currentProfile.username_changed_at):null;
 const nextUsernameChange=changedAt?new Date(changedAt.getTime()+30*24*60*60*1000):null;
 const usernameLocked=!!(nextUsernameChange&&nextUsernameChange.getTime()>Date.now());
 if(usernameField&&usernameLocked)usernameField.readOnly=true;
 if(cooldownHint)cooldownHint.textContent=usernameLocked?'Username changes are locked until '+nextUsernameChange.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})+'. You can change it once every 30 days.':'You can change your username once every 30 days.';
 if(emailField)emailField.value=u.email==='Not signed in'?'':u.email;
 if(bioField)bioField.value=currentProfile?.bio||'';
 if(panicField)panicField.value=panicSavedUrl()||'';
 return shell(holder.innerHTML);
}
function admin(){
let u=user();
if(!u||u.email.toLowerCase()!=='admin.division.games@gmail.com'||currentProfile?.role!=='admin')return shell('<div class="page"><div class="panel"><h1 class="page-title">Admin access restricted</h1><p class="muted">Sign in with the authorized administrator account to continue.</p><a class="btn primary" href="login.html">Admin Login</a></div></div>');
const template=document.getElementById('admin-template');
if(!template)return shell('<div class="page"><div class="panel"><h1>Admin template missing</h1></div></div>');
const rows=games.map(g=>'<tr><td>'+esc(g.name)+'</td><td>'+esc(g.category)+'</td><td class="status">'+(g.published?'Published':'Draft')+'</td><td><button class="btn" data-edit="'+esc(g.id)+'">Edit</button> <button class="btn" data-toggle="'+esc(g.id)+'">'+(g.published?'Unpublish':'Publish')+'</button> <button class="btn" data-remove="'+esc(g.id)+'">Delete</button></td></tr>').join('');
return shell(template.innerHTML.replace('<!-- ADMIN_GAME_ROWS -->',rows));
}
function setGameSeo(game){
const title=String(game.title||game.name||'Game').trim()+' — Play on Division';
const rawDescription=String(game.description||'Play '+(game.title||game.name||'this game')+' online on Division. Discover more free browser games.').replace(/\\s+/g,' ').trim();
const description=rawDescription.length>160?rawDescription.slice(0,157).replace(/\\s+\\S*$/,'')+'…':rawDescription;
const canonical=location.origin+location.pathname+'?game='+encodeURIComponent(game.id);
const image=normalizeImageUrl(game.image_url)||'https://dg-play.vercel.app/assets/division-mint-background.jpg';
document.title=title;
const setMeta=(selector,attribute,key,value)=>{
let node=document.head.querySelector(selector);
if(!node){node=document.createElement('meta');node.setAttribute(attribute,key);document.head.appendChild(node)}
node.setAttribute('content',value);
};
setMeta('meta[name="description"]','name','description',description);
setMeta('meta[property="og:type"]','property','og:type','website');
setMeta('meta[property="og:title"]','property','og:title',title);
setMeta('meta[property="og:description"]','property','og:description',description);
setMeta('meta[property="og:url"]','property','og:url',canonical);
setMeta('meta[property="og:image"]','property','og:image',image);
setMeta('meta[name="twitter:card"]','name','twitter:card','summary_large_image');
setMeta('meta[name="twitter:title"]','name','twitter:title',title);
setMeta('meta[name="twitter:description"]','name','twitter:description',description);
setMeta('meta[name="twitter:image"]','name','twitter:image',image);
let canonicalLink=document.head.querySelector('link[rel="canonical"]');
if(!canonicalLink){canonicalLink=document.createElement('link');canonicalLink.rel='canonical';document.head.appendChild(canonicalLink)}
canonicalLink.href=canonical;
}
function gamePage(){
const id=new URLSearchParams(location.search).get('game');
if(!id)return shell('<div class="page"><div class="panel"><h1 class="page-title">Game unavailable</h1><p class="muted">This game link is missing its game ID.</p><a class="btn primary" href="index.html">Browse games</a></div></div>');
if(gamesLoadState==='loading')return shell('<div class="page game-loading-page"><section class="panel game-loading-state" role="status" aria-live="polite"><span class="game-loading-spinner" aria-hidden="true"></span><h1 class="page-title">Loading your game…</h1><p class="muted">Getting the game ready. This usually takes just a moment.</p></section></div>');
if(gamesLoadState==='error')return shell('<div class="page"><div class="panel"><h1 class="page-title">We couldn’t load the game library</h1><p class="muted">Check your connection and try again. Your game has not been marked as missing.</p><a class="btn primary" href="game.html?game='+encodeURIComponent(id)+'">Try again</a> <a class="btn" href="index.html">Browse games</a></div></div>');
const g=games.find(x=>String(x.id)===String(id));
if(!g)return shell('<div class="page"><div class="panel"><h1 class="page-title">Game unavailable</h1><p class="muted">This game is unpublished or the link is invalid.</p><a class="btn primary" href="index.html">Browse games</a></div></div>');
setGameSeo(g);
let src='',sandbox='allow-scripts allow-forms allow-pointer-lock allow-presentation';
try{const parsed=new URL(g.game_url||'',location.href);if(parsed.protocol==='https:'||parsed.origin===location.origin){src=parsed.href;if(parsed.origin!==location.origin)sandbox+=' allow-same-origin'}}catch{}
const frame=src?'<iframe class="game-iframe" src="'+esc(src)+'" title="'+esc(g.name)+'" sandbox="'+sandbox+'" referrerpolicy="no-referrer" allow="fullscreen; gamepad"></iframe>':'<div class="game-unavailable"><div class="game-symbol">'+esc(g.symbol||'✦')+'</div><h2>'+esc(g.name)+'</h2><p>This game does not have a playable source yet.</p></div>';
const cover=g.image_url?'<img src="'+esc(g.image_url)+'" alt="">':esc((g.name||'G')[0]);
const template=document.getElementById('game-template');
if(!template)return shell('<div class="page"><div class="panel"><h1>Game template missing</h1></div></div>');
let markup=template.innerHTML;
const launchButton=src?'<a class="btn ghost game-open-external" href="'+esc(src)+'" target="_blank" rel="noopener noreferrer">Open in new tab ↗</a>':'';
markup=markup.replace('<div class="game-action-buttons">','<div class="game-action-buttons">'+launchButton);
const values={
'GAME_FRAME':frame,
'GAME_COVER':cover,
'GAME_TITLE':esc(g.name),
'GAME_META':esc(g.category||'Game')+' · '+esc(g.developer_name||'Division'),
'GAME_ABOUT_TITLE':esc(g.name),
'GAME_DESCRIPTION':esc(g.description||'Description not added yet.'),
'GAME_INSTRUCTIONS':esc(g.instructions||'Follow the in-game instructions.'),
'GAME_CONTROLS':esc(g.controls||'Controls are provided in the game.'),
'GAME_DEVELOPER':esc(g.developer_name||'Division')
};
for(const [key,value] of Object.entries(values))markup=markup.replace('<!-- '+key+' -->',value);

// Game-page recommendations use the published catalogue and the current game's category/tags.
const currentId=String(g.id);
const currentCategory=normalizeSearchText(g.category||'');
const currentTags=(Array.isArray(g.tags)?g.tags:String(g.tags||'').split(/[;,]/)).map(normalizeSearchText).filter(Boolean);
const similarRanked=games.filter(item=>String(item.id)!==currentId).map(item=>{
  const categoryMatch=!!currentCategory&&normalizeSearchText(item.category||'')===currentCategory;
  const itemTags=(Array.isArray(item.tags)?item.tags:String(item.tags||'').split(/[;,]/)).map(normalizeSearchText).filter(Boolean);
  const sharedTags=itemTags.filter(tag=>currentTags.includes(tag)).length;
  const score=(categoryMatch?100:0)+(sharedTags*25)+(item.recommended===true?12:0)+(item.popular===true?8:0)+(item.featured===true?5:0)+(item.is_hot===true?3:0);
  return {item,score};
}).sort((a,b)=>b.score-a.score||Number(b.item.play_count||0)-Number(a.item.play_count||0));
const similar=(similarRanked.some(entry=>entry.score>0)?similarRanked.filter(entry=>entry.score>0):similarRanked).slice(0,8).map(entry=>entry.item);
const similarMarkup=similar.length?gameCards(similar,'game-related-card'):'';

// Combine this browser's recent plays with the signed-in user's synced play history.
const localRecent=(()=>{try{const saved=JSON.parse(localStorage.getItem('division_recent_games')||'[]');return Array.isArray(saved)?saved:[]}catch{return []}})();
const recentIds=[...new Set([...localRecent,...historyIds].map(String))].filter(gameId=>gameId!==currentId);
const recentlyPlayed=recentIds.map(gameId=>games.find(item=>String(item.id)===gameId)).filter(Boolean).slice(0,8);
const recentMarkup=recentlyPlayed.length?gameCards(recentlyPlayed,'game-related-card'):'';
markup=markup.replace('<!-- GAME_SIMILAR_GAMES -->',similarMarkup).replace('<!-- GAME_RECENTLY_PLAYED -->',recentMarkup);
if(!similar.length)markup=markup.replace(/<section\b(?=[^>]*\bid=["']similar-games-section["'])[\s\S]*?<\/section>/i,'');
if(!recentlyPlayed.length)markup=markup.replace(/<section\b(?=[^>]*\bid=["']recently-played-section["'])[\s\S]*?<\/section>/i,'');
return shell(markup);
}
function toast(msg){let t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.append(t);setTimeout(()=>t.remove(),2600)}
function showLoginSessionNotice(){
if(page!=='login'||!currentUser)return;
const box=$('.auth-box');if(!box||$('#alreadyLoggedInNotice'))return;
const notice=document.createElement('div');notice.id='alreadyLoggedInNotice';notice.className='panel already-logged-in-notice';
notice.innerHTML='<strong>You are already logged in.</strong><p class="muted">Your Division session is active. Continue to your account profile.</p><a class="btn primary" href="profile.html">Go to profile →</a>';
const heading=box.querySelector('h2');if(heading)heading.insertAdjacentElement('beforebegin',notice);else box.prepend(notice);
}
function render(){let app=$('#app');if(!app)return;try{mountPage(page==='home'?home():page==='explore'?explore():page==='login'||page==='signup'?auth(page):page==='profile'?profile():page==='settings'?settings():page==='admin'?admin():page==='game'?gamePage():home())}catch(error){console.error('Division page render failed:',error);app.innerHTML='<main class="page"><section class="panel"><h1 class="page-title">Division could not load this page</h1><p class="muted">A page error occurred. Reload to try again.</p><button class="btn primary" id="reloadDivision">Reload page</button></section></main>';const reload=$('#reloadDivision');if(reload)reload.onclick=()=>location.reload();return}try{bind()}catch(error){console.error('Division page controls failed:',error);toast('The page loaded, but some controls could not start. Reload to try again.')}if(page==='profile'&&publicProfileId())loadPublicProfileView().catch(error=>{console.error('Public profile load:',error);const app=$('#app');if(app)mountPage(shell('<div class="page"><div class="panel"><h1 class="page-title">Profile could not load</h1><p class="muted">Please refresh and try again.</p></div></div>'))})}

async function loadUserLists(){favoriteIds=[];likedIds=[];historyIds=[];if(!currentUser||!sb)return;const uid=currentUser.id;const [f,l,h]=await Promise.all([sb.from('favorites').select('game_id').eq('user_id',uid),sb.from('likes').select('game_id').eq('user_id',uid),sb.from('play_history').select('game_id,played_at').eq('user_id',uid).order('played_at',{ascending:false})]);favoriteIds=(f.data||[]).map(x=>x.game_id);likedIds=(l.data||[]).map(x=>x.game_id);historyIds=(h.data||[]).map(x=>x.game_id)}
async function fetchPublicGames(){
if(!sb){gamesLoadState='error';render();return false}
gamesLoadState='loading';render();
try{
const request=sb.from('games').select('*').eq('published',true).order('created_at',{ascending:false});
const result=await Promise.race([request,new Promise(resolve=>setTimeout(()=>resolve({error:{message:'Public games request timed out'}}),12000))]);
if(result.error)throw result.error;
games.splice(0,games.length,...(result.data||[]).map(g=>({...g,name:g.title,color:g.cover_color||'c1',play_count:0})));
/* Render the game list immediately; play-count analytics must never hold up the arcade. */
gamesLoadState='ready';render();
/* Refresh ranking data in the background without replacing the page or resetting scroll. */
sb.rpc('get_public_game_play_counts').then(({data,error})=>{
if(error||!Array.isArray(data))return;
const counts={};data.forEach(row=>{counts[row.game_id]=(counts[row.game_id]||0)+1});
games.forEach(g=>g.play_count=counts[g.id]||0);
if(page==='home'){
 /* Refresh rankings without re-rendering the page or disturbing scroll.
    Reuse the same exclusion order as the initial homepage render. */
 const recentIds=new Set((()=>{try{return JSON.parse(localStorage.getItem('division_recent_games')||'[]').map(String)}catch{return []}})());
 const rankedNow=[...games].sort((a,b)=>homepageGameScore(b)-homepageGameScore(a)||new Date(b.created_at||0)-new Date(a.created_at||0));
 const used=new Set(recentIds);
 const take=(list,limit)=>{const out=[];for(const game of list){const id=String(game.id);if(used.has(id))continue;used.add(id);out.push(game);if(out.length>=limit)break}return out};
 const featuredNow=take(rankedNow.filter(g=>g.featured===true),5);
 const hotNow=take(rankedNow.filter(g=>g.is_hot===true),8);
 const popularNow=take(rankedNow.filter(g=>g.popular===true),8);
 const newNow=take([...games].sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0)),7);
 const featuredEl=document.querySelector('.division-featured-mosaic');
 const hotEl=document.getElementById('hotGamesRail');
 const popularEl=document.getElementById('popularGamesRail');
 const newEl=document.getElementById('newGamesRail');
 if(featuredEl)featuredEl.innerHTML=gameCards(featuredNow,'today-featured-card');
 if(hotEl)hotEl.innerHTML=gameCards(hotNow,'hot-card');
 if(popularEl)popularEl.innerHTML=gameCards(popularNow,'popular-card');
 if(newEl)newEl.innerHTML=gameCards(newNow,'new-release-card');
}
}).catch(error=>console.info('Division play counts unavailable:',error?.message||error));
return true;
}catch(error){gamesLoadState='error';console.error('Division public games query failed:',error?.message||error);render();return false}
}
async function fetchPublicGameById(id){
if(!sb){gamesLoadState='error';render();return false}
gamesLoadState='loading';render();
try{
/* The game page needs the published catalogue for recommendations and recently played cards. */
const request=sb.from('games').select('*').eq('published',true).order('created_at',{ascending:false});
const result=await Promise.race([request,new Promise(resolve=>setTimeout(()=>resolve({error:{message:'Game library request timed out'}}),12000))]);
if(result.error)throw result.error;
const catalogue=(result.data||[]).map(game=>({...game,name:game.title,color:game.cover_color||'c1',play_count:0}));
games.splice(0,games.length,...catalogue);
gamesLoadState='ready';
render();
return games.some(game=>String(game.id)===String(id));
}catch(error){
gamesLoadState='error';
console.error('Division game library lookup failed:',error?.message||error);
render();
return false;
}
}
async function loadDivisionState(sessionOverride){
if(!sb)return;const run=++stateLoadId;let session;
if(arguments.length){session=sessionOverride}else{const sessionResult=await sb.auth.getSession();if(run!==stateLoadId)return;session=sessionResult.data.session}
currentUser=session?.user||null;currentProfile=null;favoriteIds=[];likedIds=[];historyIds=[];
authReady=true;render();
if(!currentUser)return;
const uid=currentUser.id;
try{
let p=await sb.from('profiles').select('id,username,role,settings,avatar_url,bio,suspended,created_at,username_changed_at,country_code,country_name').eq('id',uid).maybeSingle();
if(run!==stateLoadId)return;
if(p.error){console.error('Division profile lookup failed:',p.error);throw p.error}
if(!p.data){
const fallbackUsername=String(currentUser.user_metadata?.username||currentUser.email?.split('@')[0]||'Player').trim().slice(0,20)||'Player';
const created=await sb.from('profiles').upsert({id:uid,username:fallbackUsername,role:'user'},{onConflict:'id',ignoreDuplicates:true});
if(created.error)console.error('Division profile recovery failed:',created.error);
if(run!==stateLoadId)return;
p=await sb.from('profiles').select('id,username,role,settings,avatar_url,bio,suspended,created_at,username_changed_at,country_code,country_name').eq('id',uid).maybeSingle();
if(p.error){console.error('Division profile reload failed:',p.error);throw p.error}
}
currentProfile=p.data||null;
if(currentProfile?.suspended){await sb.auth.signOut();if(run!==stateLoadId)return;currentUser=null;currentProfile=null;toast('This account is currently suspended.');return}
detectAndSaveCountry();
const [f,l,h]=await Promise.all([sb.from('favorites').select('game_id').eq('user_id',uid),sb.from('likes').select('game_id').eq('user_id',uid),sb.from('play_history').select('game_id,played_at').eq('user_id',uid).order('played_at',{ascending:false})]);
if(run!==stateLoadId)return;
favoriteIds=(f.data||[]).map(x=>x.game_id);likedIds=(l.data||[]).map(x=>x.game_id);historyIds=(h.data||[]).map(x=>x.game_id);
}catch(error){console.error('Division account data:',error);toast('Some account data did not load. Your games are still available.')}
const isAdmin=currentUser&&currentProfile?.role==='admin'&&currentUser.email?.toLowerCase()==='admin.division.games@gmail.com';
if(isAdmin){const adminResult=await sb.from('games').select('*').order('created_at',{ascending:false});if(run!==stateLoadId)return;if(!adminResult.error)games.splice(0,games.length,...(adminResult.data||[]).map(g=>({...g,name:g.title,color:g.cover_color||'c1',plays:''})))}
if(run!==stateLoadId)return;render()
}
async function recordGamePlay(){
if(page!=='game')return;
const id=new URLSearchParams(location.search).get('game');if(!id||!games.some(g=>String(g.id)===String(id)))return;
try{const saved=JSON.parse(localStorage.getItem('division_recent_games')||'[]');const list=Array.isArray(saved)?saved:[];localStorage.setItem('division_recent_games',JSON.stringify([id,...list.filter(x=>String(x)!==String(id))].slice(0,12)))}catch{}
if(!sb||!currentUser)return;
const key=currentUser.id+':'+id;if(recordedPlayKey===key||recordingPlayKey===key)return;
recordingPlayKey=key;
try{
const history=await sb.from('play_history').upsert({user_id:currentUser.id,game_id:id,played_at:new Date().toISOString()},{onConflict:'user_id,game_id'});
if(history.error)throw history.error;
const play=await sb.from('game_plays').insert({user_id:currentUser.id,game_id:id});
if(play.error)console.error('Division game play count failed:',play.error.message);
recordedPlayKey=key;
await loadUserLists();
}catch(error){console.error('Division play history failed:',error?.message||error)}
finally{recordingPlayKey=''}
}
function normalizeImageUrl(value){const raw=String(value||'').trim();if(!raw)return '';try{const u=new URL(raw);if(u.hostname==='share.google'||u.hostname.endsWith('.share.google'))return '';if((u.hostname==='drive.google.com'||u.hostname==='www.drive.google.com')){const parts=u.pathname.split('/').filter(Boolean),di=parts.indexOf('d');let id=(di>=0?parts[di+1]:null)||u.searchParams.get('id');if(id)return 'https://drive.google.com/uc?export=view&id='+encodeURIComponent(id)}if(u.protocol==='https:')return u.href;return ''}catch{return ''}}
function normalizeSearchText(value){
return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
}
function gameSearchText(game){
return normalizeSearchText([game.name,game.category,game.description,game.developer_name,game.instructions,game.controls,game.tags,game.keywords].flatMap(value=>Array.isArray(value)?value:[value]).join(' '));
}
function gameMatchesSearch(game,query){
const terms=normalizeSearchText(query).split(/\s+/).filter(Boolean);
if(!terms.length)return true;
const text=gameSearchText(game);
return terms.every(term=>text.includes(term));
}
function gameSearchScore(game,query){
const q=normalizeSearchText(query),name=normalizeSearchText(game.name),text=gameSearchText(game);
if(!q)return 0;
return (name===q?1000:0)+(name.startsWith(q)?300:0)+(name.includes(q)?150:0)+q.split(/\s+/).filter(term=>name.includes(term)).length*30+Number(game.play_count||0)*.001;
}
function searchResultsMarkup(query){
const q=String(query||'').trim();
if(!q)return '';
const matches=games.filter(g=>gameMatchesSearch(g,q)).sort((a,b)=>gameSearchScore(b,q)-gameSearchScore(a,q)).slice(0,8);
if(!matches.length)return '<div class="search-result-empty">No games found. Try another title or category.</div>';
return matches.map(g=>'<a class="search-result-item" href="game.html?game='+encodeURIComponent(g.id)+'"><img src="'+esc(normalizeImageUrl(g.image_url)||'')+'" alt="" loading="lazy"><span><b>'+esc(g.name)+'</b><small>'+esc(g.category||'Game')+'</small></span><span class="search-result-arrow">↗</span></a>').join('');
}
function updateHeaderSearch(query){
const panel=$('#headerSearchResults'),clear=$('#clearTopSearch');
if(clear)clear.hidden=!String(query||'').length;
if(!panel)return;
const q=String(query||'').trim();
panel.innerHTML=searchResultsMarkup(q);
panel.hidden=!q;
}
function updateHomeSearch(query){
const q=String(query||'').trim();
const main=$('#gameSearch'),top=$('#topSearch');
if(main&&main.value!==query)main.value=query;
if(top&&top.value!==query)top.value=query;
const grid=$('#gameGrid');
if(grid)grid.innerHTML=gameCards(games.filter(g=>gameMatchesSearch(g,q)),'explore-card');
document.querySelectorAll('.home-discovery>[data-category-section],.home-discovery>.game-rail-section,.home-discovery>.division-about').forEach(section=>{section.hidden=!!q});
const explore=$('#popular');if(explore)explore.hidden=false;

}
function bind(){setupDivisionNotifications();if(page==='admin')setupAdminBroadcast();
const panic=$('#panicKey');if(panic)panic.onclick=()=>{try{panicGo()}catch{openPanicSetup(true)}};
const top=$('#topSearch'),clearTop=$('#clearTopSearch');
const initialSearch=new URLSearchParams(location.search).get('search')||'';
if(top){
top.value=initialSearch;
updateHeaderSearch(initialSearch);
top.oninput=()=>{const q=top.value;updateHeaderSearch(q);if(page==='explore'){const field=$('#exploreSearch');if(field)field.value=q;updateExploreLibrary()}};
top.onfocus=()=>{if(top.value.trim())updateHeaderSearch(top.value)};
 top.onkeydown=e=>{const panel=$('#headerSearchResults'),items=panel?[...panel.querySelectorAll('a.search-result-item')]:[],active=items.indexOf(document.activeElement);
 if(e.key==='ArrowDown'&&items.length){e.preventDefault();items[Math.min(active+1,items.length-1)].focus()}
 else if(e.key==='ArrowUp'&&items.length){e.preventDefault();if(active<=0)top.focus();else items[active-1].focus()}
 else if(e.key==='Enter'){e.preventDefault();const q=top.value.trim();if(page==='explore'){const field=$('#exploreSearch');if(field)field.value=q;updateExploreLibrary();updateHeaderSearch('')}else location.href='explore.html'+(q?'?search='+encodeURIComponent(q):'')}
 else if(e.key==='Escape'){top.value='';updateHeaderSearch('');if(page==='explore')updateExploreLibrary()}};
}
if(clearTop)clearTop.onclick=()=>{if(top){top.value='';updateHeaderSearch('');if(page==='explore')updateExploreLibrary();top.focus()}};
if(page==='explore'){
const search=$('#exploreSearch');
const params=new URLSearchParams(location.search);
const initial=params.get('search')||'';
const requestedCategory=params.get('category')||'all';
if(search){search.value=initial;const headerSearch=$('#topSearch');if(headerSearch)headerSearch.value=initial}
const requestedChip=[...document.querySelectorAll('[data-explore-category]')].find(chip=>chip.dataset.exploreCategory.toLowerCase()===requestedCategory.toLowerCase());
if(requestedChip){document.querySelectorAll('[data-explore-category]').forEach(chip=>chip.classList.toggle('is-active',chip===requestedChip));}
search?.addEventListener('input',()=>{const top=$('#topSearch');if(top)top.value=search.value;updateExploreLibrary()});
$('#retryGames')?.addEventListener('click',()=>fetchPublicGames());
$('#exploreCategoryFilters')?.addEventListener('click',event=>{const chip=event.target.closest('[data-explore-category]');if(!chip)return;document.querySelectorAll('[data-explore-category]').forEach(item=>item.classList.toggle('is-active',item===chip));updateExploreLibrary()});
updateExploreLibrary();
}
if(page==='home'){
const main=$('#gameSearch');
if(main){main.value=initialSearch;main.oninput=()=>{const q=main.value;updateHomeSearch(q);updateHeaderSearch(q)};updateHomeSearch(initialSearch)}
if($('#retryGames'))$('#retryGames').onclick=()=>fetchPublicGames();
}
document.addEventListener('click',e=>{if(!e.target.closest('.header-search')){const panel=$('#headerSearchResults');if(panel)panel.hidden=true}});
if(page==='login'||page==='signup'){const googleButton=$('#googleAuthButton');if(googleButton)googleButton.onclick=async()=>{if(!sb)return toast('Supabase did not load. Refresh the page and try again.');googleButton.disabled=true;googleButton.textContent='Connecting to Google…';try{const {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL('profile.html',location.href).href,queryParams:{prompt:'select_account'}}});if(error)throw error}catch(error){toast(error.message||'Google sign-in could not start.');googleButton.disabled=false;googleButton.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 3.06 13.22l7.98 6.19C12.93 13.72 18.02 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.26 5.48-4.74 7.18l7.28 5.65c4.25-3.92 7.54-9.7 7.54-17.3z"/><path fill="#FBBC05" d="M10.04 28.59A14.4 14.4 0 0 1 9.25 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.58 10.78l7.46-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.28-5.65c-2.02 1.36-4.61 2.17-8.63 2.17-5.98 0-11.07-4.22-12.96-9.91l-7.98 6.19C6.51 43.62 14.62 48 24 48z"/></svg>Continue with Google'}};const form=$('#authForm');if(form)form.onsubmit=async e=>{e.preventDefault();if(!sb)return toast('Supabase did not load. Refresh the page and try again.');const submit=form.querySelector('button[type="submit"]'),fd=new FormData(form),email=String(fd.get('email')||'').trim().toLowerCase(),password=String(fd.get('password')||'');if(page==='signup'){const username=String(fd.get('username')||'').trim(),confirmPassword=String(fd.get('confirmPassword')||'');if(!/^[a-zA-Z0-9_]{3,20}$/.test(username))return toast('Username must be 3–20 characters using letters, numbers or underscores.');if(password.length<8)return toast('Password must contain at least 8 characters.');if(password!==confirmPassword)return toast('Your passwords do not match.');const taken=await sb.from('profiles').select('id').ilike('username',username).limit(1);if(taken.error)return toast('Could not check username availability. Please try again.');if(taken.data?.length)return toast('That username is already taken. Choose another one.')}if(submit){submit.disabled=true;submit.textContent=page==='signup'?'Creating account…':'Logging in…'}try{let result;if(page==='signup'){result=await sb.auth.signUp({email,password,options:{data:{username:String(fd.get('username')).trim()},emailRedirectTo:new URL('profile.html',location.href).href}});if(result.error)throw result.error;if(!result.data.user)throw new Error('Supabase did not return a new account. Please try again.');if(!result.data.session){form.innerHTML='<div class="signup-success"><div class="success-mark">✓</div><h2>Check your inbox</h2><p>We sent a verification link to <strong>'+esc(email)+'</strong>. Verify your email to activate your Division account, then log in.</p><a class="btn primary" href="login.html">Go to log in</a><button class="btn ghost" type="button" id="resendVerification">Resend verification email</button></div>';const resend=$('#resendVerification');if(resend)resend.onclick=async()=>{const rr=await sb.auth.resend({type:'signup',email,options:{emailRedirectTo:new URL('profile.html',location.href).href}});if(rr.error)toast(rr.error.message);else toast('Verification email sent again.')};return}currentUser=result.data.user;await loadDivisionState();if(!currentProfile)throw new Error('Your account was created, but the player profile is still being prepared. Please log in again in a moment.');location.href='profile.html'}else{result=await sb.auth.signInWithPassword({email,password});if(result.error)throw result.error;currentUser=result.data.user;await loadDivisionState();location.href=currentProfile?(currentProfile.role==='admin'&&email==='admin.division.games@gmail.com'?'admin.html':'profile.html'):'index.html'}}catch(err){toast(err.message||'Something went wrong. Please try again.');if(submit){submit.disabled=false;submit.textContent=page==='signup'?'Create account →':'Log in →'}}};const forgot=$('#forgotPassword');if(forgot)forgot.onclick=async()=>{const email=String($('input[name="email"]')?.value||'').trim().toLowerCase();if(!email)return toast('Enter your email address first.');const r=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/settings.html'});if(r.error)toast(r.error.message);else toast('Password reset email sent.')}}if(page==='profile'){document.querySelectorAll('[data-profile-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-profile-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.profile-tab-panel').forEach(x=>x.classList.toggle('hidden',x.id!=='profile-'+b.dataset.profileTab))});const out=$('#profileLogout');if(out)out.onclick=async()=>{if(sb)await sb.auth.signOut();currentUser=null;currentProfile=null;location.href='index.html'};const upload=$('#avatarUpload');if(upload)upload.onchange=async()=>{const file=upload.files&&upload.files[0];if(!file)return;if(!currentUser)return toast('Sign in to upload a profile photo.');if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>3*1024*1024)return toast('Choose a PNG, JPG or WEBP image under 3 MB.');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg',path=currentUser.id+'/'+Date.now()+'.'+ext;const up=await sb.storage.from('avatars').upload(path,file,{upsert:true,contentType:file.type});if(up.error)return toast(up.error.message);const pub=sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;const pr=await sb.from('profiles').update({avatar_url:pub}).eq('id',currentUser.id);if(pr.error)return toast(pr.error.message);await loadDivisionState();render();toast('Profile photo updated.')};}
if(page==='settings'){const panicForm=$('#panicSettingsForm');if(panicForm)panicForm.onsubmit=e=>{e.preventDefault();const input=$('#panicSettingsUrl');if(!validPanicUrl(input.value))return toast('Enter a valid http:// or https:// URL.');if(!savePanicUrl(input.value))return toast('Could not save in this browser.');input.value=panicSavedUrl();toast('Panic Key destination saved.')};const panicClassroom=$('#panicSettingsClassroom');if(panicClassroom)panicClassroom.onclick=()=>{if(savePanicUrl(PANIC_DEFAULT_URL)){$('#panicSettingsUrl').value=PANIC_DEFAULT_URL;toast('Google Classroom saved as your destination.')}else toast('Could not save in this browser.')};const panicTutorial=$('#panicSettingsTutorial');if(panicTutorial)panicTutorial.onclick=()=>openPanicSetup(true);const pw=$('#passwordForm');if(pw)pw.onsubmit=async e=>{e.preventDefault();const value=String($('#newPassword')?.value||'');if(value.length<8)return toast('Use at least 8 characters.');const r=await sb.auth.updateUser({password:value});if(r.error)toast(r.error.message);else{$('#newPassword').value='';toast('Password updated.')}};const prefs={sound:true,motion:false,public:true,...(currentProfile?.settings||{})};document.querySelectorAll('[data-setting]').forEach(b=>{let k=b.dataset.setting;b.classList.toggle('on',!!prefs[k]);b.onclick=async()=>{prefs[k]=!prefs[k];b.classList.toggle('on',prefs[k]);if(sb&&currentUser){const r=await sb.from('profiles').update({settings:prefs}).eq('id',currentUser.id);if(r.error)toast(r.error.message)}}});const form=$('#profileForm');if(form)form.onsubmit=async e=>{e.preventDefault();if(!sb||!currentUser)return toast('Please sign in first.');const fd=new FormData(form),username=String(fd.get('username')||'').trim(),email=String(fd.get('email')||'').trim().toLowerCase(),bio=String(fd.get('bio')||'').trim();const usernameChanged=username!==String(currentProfile?.username||'');if(usernameChanged&&currentProfile?.username_changed_at){const availableAt=new Date(new Date(currentProfile.username_changed_at).getTime()+30*24*60*60*1000);if(availableAt>Date.now())return toast('You can change your username again on '+availableAt.toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'})+'.')}const pr=await sb.from('profiles').update({username,bio}).eq('id',currentUser.id);if(pr.error){if(pr.error.message?.includes('once every 30 days'))return toast(pr.error.message);return toast(pr.error.message)}if(email!==currentUser.email){const er=await sb.auth.updateUser({email});if(er.error)return toast(er.error.message);toast('Username saved. Confirm the email change from your inbox.')}else toast('Profile updated.');await loadDivisionState()};const logout=$('#logout');if(logout)logout.onclick=async()=>{if(sb)await sb.auth.signOut();currentUser=null;currentProfile=null;location.href='index.html'}}
function openGameEditor(game){const editing=!!game;document.getElementById('gameEditorOverlay')?.remove();const val=(k,f='')=>esc(game?.[k]??f);document.body.insertAdjacentHTML('beforeend','<div class="game-editor-overlay" id="gameEditorOverlay"><section class="game-editor-modal" role="dialog" aria-modal="true" aria-labelledby="gameEditorTitle"><header class="game-editor-head"><div><div class="eyebrow">DIVISION GAME LIBRARY</div><h2 id="gameEditorTitle">'+(editing?'Edit game':'Add a new game')+'</h2><p>Fill in the game details below.</p></div><button type="button" class="game-editor-close" id="closeGameEditor" aria-label="Close">×</button></header><form id="gameEditorForm"><div class="game-editor-grid"><label>Game title<input class="field" name="title" required maxlength="90" value="'+val('name')+'" placeholder="Game name"></label><label>Category<select class="field" name="category"><option>Action</option><option>Driving</option><option>Shooting</option><option>Adventure</option><option>Racing</option><option>Simulation</option><option>Multiplayer</option><option>Puzzle</option><option>Sports</option></select></label><div class="admin-placement-options wide"><div class="admin-placement-title">Homepage placement</div><label class="admin-placement-option"><input type="checkbox" name="featured" '+(game?.featured===true?'checked':'')+'><span><b>Featured Games</b><small>Hand-picked games on the homepage</small></span></label><label class="admin-placement-option"><input type="checkbox" name="popular" '+(game?.popular===true?'checked':'')+'><span><b>Popular Games</b><small>Show this game in Popular Games</small></span></label><label class="admin-placement-option"><input type="checkbox" name="is_hot" '+(game?.is_hot===true?'checked':'')+'><span><b>Hot Games</b><small>Show this game in Hot Games</small></span></label><p class="admin-placement-note">Published games automatically enter New Games. Only the 7 newest published games are shown there.</p></div><label class="wide">Game URL<input class="field" name="game_url" type="url" required value="'+val('game_url')+'" placeholder="https://..."><small>Use the actual playable game URL.</small></label><label class="wide">Game image URL<input class="field" name="image_url" type="url" value="'+val('image_url')+'" placeholder="https://your-image-host.com/game-image"><small>Paste a public HTTPS image URL from an image host. The image preview is optional; the site will try to display the URL.</small></label><div class="game-image-preview-wrap wide"><div class="game-image-preview" id="gameImagePreview"><span>Image preview</span></div><p class="game-image-help" id="gameImageHelp">Paste an image link to preview it here.</p></div><label>Developer name<input class="field" name="developer_name" value="'+val('developer_name')+'" placeholder="Developer"></label><label class="wide">Description<textarea class="field" name="description" rows="3" placeholder="Short game description">'+val('description')+'</textarea></label><label class="wide">How to play<textarea class="field" name="instructions" rows="2" placeholder="Instructions">'+val('instructions')+'</textarea></label><label class="wide">Controls<textarea class="field" name="controls" rows="2" placeholder="Controls">'+val('controls')+'</textarea></label></div><div class="game-editor-footer"><span class="muted">'+(editing?'Changes apply to this game.':'New games are saved as drafts.')+'</span><div><button type="button" class="btn ghost" id="cancelGameEditor">Cancel</button><button type="submit" class="btn primary" id="saveGameEditor">'+(editing?'Save changes':'Create game')+'</button></div></div></form></section></div>');const overlay=$('#gameEditorOverlay'),form=$('#gameEditorForm'),category=form.elements.category;category.value=game?.category||'Action';if(game?.category&&!Array.from(category.options).some(o=>o.value===game.category)){const opt=document.createElement('option');opt.value=game.category;opt.textContent=game.category;category.appendChild(opt);category.value=game.category}const imageInput=form.elements.image_url,preview=$('#gameImagePreview'),help=$('#gameImageHelp');let imageLoaded=false;const showPreview=()=>{const url=normalizeImageUrl(imageInput.value);imageLoaded=false;preview.innerHTML=url?'<img src="'+esc(url)+'" alt="Game image preview">':'<span>Image preview</span>';help.textContent=imageInput.value.trim()&&!url?'This is a share/redirect link, not a direct image URL. Open the image itself and copy its image address.':'Paste a direct image link to preview it.';const img=preview.querySelector('img');if(img){img.onload=()=>{imageLoaded=true;help.textContent='Image loaded successfully.'};img.onerror=()=>{imageLoaded=false;preview.innerHTML='<span>Image could not load</span>';help.textContent='This link does not serve an image directly or access is blocked. Try a direct .jpg, .png or .webp URL.'}}};imageInput.addEventListener('input',showPreview);showPreview();const close=()=>overlay.remove();$('#closeGameEditor').onclick=close;$('#cancelGameEditor').onclick=close;overlay.addEventListener('click',e=>{if(e.target===overlay)close()});form.onsubmit=async e=>{e.preventDefault();const fd=new FormData(form),title=String(fd.get('title')||'').trim(),category=String(fd.get('category')||'Action'),game_url=String(fd.get('game_url')||'').trim(),imageRaw=String(fd.get('image_url')||'').trim(),image_url=normalizeImageUrl(imageRaw),developer_name=String(fd.get('developer_name')||'').trim(),description=String(fd.get('description')||'').trim(),instructions=String(fd.get('instructions')||'').trim(),controls=String(fd.get('controls')||'').trim();if(!title)return toast('Enter a game title.');try{const u=new URL(game_url);if(u.protocol!=='https:')throw 0}catch{return toast('Enter a valid HTTPS game URL.')}if(imageRaw&&!image_url)return toast('That image link is not a direct image URL. Use the actual image address, not a share.google link.');const save=$('#saveGameEditor');save.disabled=true;save.textContent='Saving…';const featured=fd.get('featured')==='on',popular=fd.get('popular')==='on',is_hot=fd.get('is_hot')==='on';const payload={title,category,description,instructions,controls,game_url,image_url:image_url||null,developer_name,featured,popular,is_hot};let result;if(editing)result=await sb.from('games').update(payload).eq('id',game.id);else{const id=title.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');result=await sb.from('games').insert({id,...payload,published:false,cover_color:'cover-1',symbol:'✦'})}if(result.error){save.disabled=false;save.textContent=editing?'Save changes':'Create game';return toast(result.error.message)}close();toast(editing?'Game updated.':'Game saved as draft.');await loadDivisionState();render()}}
if(page==='admin'&&currentUser&&currentProfile?.role==='admin'&&currentUser.email?.toLowerCase()==='admin.division.games@gmail.com'){const metrics=async()=>{const qs=await Promise.all([sb.from('games').select('id',{count:'exact',head:true}).eq('published',true),sb.from('profiles').select('id',{count:'exact',head:true}),sb.from('comments').select('id',{count:'exact',head:true}),sb.from('game_plays').select('id',{count:'exact',head:true})]);const nodes=document.querySelectorAll('#adminMetrics .metric strong');qs.forEach((q,i)=>{if(nodes[i])nodes[i].textContent=q.count??'—'} )};metrics();const refreshAdminPlayers=async()=>{const body=$('#adminPlayers');if(!body)return;const [pr,xr]=await Promise.all([sb.from('profiles').select('username,role,suspended,id').order('created_at',{ascending:false}),sb.from('player_xp').select('user_id,xp')]);if(pr.error){body.innerHTML='<tr><td colspan="6">Players could not load.</td></tr>';return}const xpById=new Map((xr.data||[]).map(x=>[x.user_id,Number(x.xp||0)]));body.innerHTML=(pr.data||[]).map(p=>{const xp=xpById.get(p.id)||0;return '<tr><td>'+esc(p.username||'Player')+'</td><td>'+esc(p.role||'user')+'</td><td>'+(p.suspended?'Suspended':'Active')+'</td><td>'+xp.toLocaleString()+'</td><td>'+ (Math.floor(xp/100)+1) +'</td><td>'+(p.role==='admin'?'Admin account':'<button class="btn" data-suspend="'+esc(p.username)+'" data-state="'+(p.suspended?'1':'0')+'">'+(p.suspended?'Restore':'Suspend')+'</button>')+'</td></tr>'}).join('')||'<tr><td colspan="6">No player profiles yet.</td></tr>';body.querySelectorAll('[data-suspend]').forEach(b=>b.onclick=async()=>{const username=b.dataset.suspend,was=b.dataset.state==='1';if(!confirm((was?'Restore':'Suspend')+' this account?'))return;const upd=await sb.from('profiles').update({suspended:!was}).eq('username',username);if(upd.error)toast(upd.error.message);else{toast(was?'Account restored.':'Account suspended.');await refreshAdminPlayers()}})};refreshAdminPlayers();sb.from('comments').select('id,body,game_id,user_id,created_at').order('created_at',{ascending:false}).limit(20).then(async r=>{const box=$('#adminComments');if(!box)return;box.innerHTML=(r.data||[]).map(c=>'<article class="comment-item"><p>'+esc(c.body)+'</p><small class="muted">Game '+esc(c.game_id)+'</small><button class="btn" data-admin-comment="'+esc(c.id)+'">Delete</button></article>').join('')||'<p class="muted">No comments yet.</p>';box.querySelectorAll('[data-admin-comment]').forEach(b=>b.onclick=async()=>{const q=await sb.from('comments').delete().eq('id',b.dataset.adminComment);if(q.error)toast(q.error.message);else{toast('Comment removed.');b.closest('.comment-item').remove()}})});const add=$('#addGame');if(add)add.onclick=()=>openGameEditor(null);document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const g=games.find(x=>x.id===b.dataset.edit);if(g)openGameEditor(g)});document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=async()=>{const g=games.find(x=>x.id===b.dataset.toggle);if(!g)return;const r=await sb.from('games').update({published:!g.published}).eq('id',g.id);if(r.error)toast(r.error.message);else{toast(g.published?'Game unpublished.':'Game published.');await loadDivisionState();render()}});document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this game and its game listing?'))return;const r=await sb.from('games').delete().eq('id',b.dataset.remove);if(r.error)toast(r.error.message);else{toast('Game deleted.');await loadDivisionState();render()}})}
if(page==='game'){const id=new URLSearchParams(location.search).get('game');const fav=favoriteIds.includes(id),likeBtn=$('#likeGame'),dislikeBtn=$('#dislikeGame'),commentJump=$('#gameCommentsJump'),favBtn=$('#favorite');const thumbUp='<i class="fa-solid fa-thumbs-up" aria-hidden="true"></i>',thumbDown='<i class="fa-solid fa-thumbs-down" aria-hidden="true"></i>';let currentVote=0, voteCounts={likes:0,dislikes:0},voteBusy=false;const updateVoteUI=()=>{if(likeBtn){likeBtn.classList.toggle('active',currentVote===1);likeBtn.setAttribute('aria-pressed',String(currentVote===1));likeBtn.innerHTML=thumbUp+'<span class="vote-count">'+voteCounts.likes+'</span>'}if(dislikeBtn){dislikeBtn.classList.toggle('active',currentVote===-1);dislikeBtn.setAttribute('aria-pressed',String(currentVote===-1));dislikeBtn.innerHTML=thumbDown+'<span class="vote-count">'+voteCounts.dislikes+'</span>'}};const refreshVotes=async()=>{if(!sb||!id)return;const all=await sb.from('game_votes').select('vote').eq('game_id',id);if(all.error){console.error('Vote count load failed:',all.error);return}const votes=all.data||[];voteCounts={likes:votes.reduce((n,v)=>n+(Number(v.vote)===1?1:0),0),dislikes:votes.reduce((n,v)=>n+(Number(v.vote)===-1?1:0),0)};if(currentUser){const mine=await sb.from('game_votes').select('vote').eq('game_id',id).eq('user_id',currentUser.id).maybeSingle();if(!mine.error)currentVote=Number(mine.data?.vote||0)}else currentVote=0;updateVoteUI()};const castVote=async value=>{if(voteBusy)return;if(!currentUser)return toast('Sign in to rate games.');if(!sb)return toast('Voting is temporarily unavailable.');voteBusy=true;[likeBtn,dislikeBtn].forEach(b=>{if(b)b.disabled=true});try{const existing=await sb.from('game_votes').select('vote').eq('game_id',id).eq('user_id',currentUser.id).maybeSingle();if(existing.error)throw existing.error;let result;if(Number(existing.data?.vote)===value)result=await sb.from('game_votes').delete().eq('game_id',id).eq('user_id',currentUser.id);else result=await sb.from('game_votes').upsert({game_id:id,user_id:currentUser.id,vote:value},{onConflict:'game_id,user_id'});if(result.error)throw result.error;currentVote=Number(existing.data?.vote)===value?0:value;await refreshVotes();toast(currentVote===value?(value===1?'Liked.':'Disliked.'):'Vote removed.')}catch(error){console.error('Vote save failed:',error);toast('Vote failed. Please refresh and try again.')}finally{voteBusy=false;[likeBtn,dislikeBtn].forEach(b=>{if(b)b.disabled=false})}};updateVoteUI();refreshVotes();if(likeBtn)likeBtn.onclick=()=>castVote(1);if(dislikeBtn)dislikeBtn.onclick=()=>castVote(-1);if(commentJump)commentJump.onclick=()=>$('#comments')?.scrollIntoView({behavior:'smooth',block:'start'});if(favBtn)favBtn.textContent=fav?'★ Favourited':'☆ Favourite';if(favBtn)favBtn.onclick=async()=>{if(!currentUser)return toast('Sign in to save favourites.');const r=favoriteIds.includes(id)?await sb.from('favorites').delete().eq('user_id',currentUser.id).eq('game_id',id):await sb.from('favorites').insert({user_id:currentUser.id,game_id:id});if(r.error)return toast(r.error.message);await loadUserLists();favBtn.textContent=favoriteIds.includes(id)?'★ Favourited':'☆ Favourite';toast('Favourites updated.')};const full=$('#fullscreen');if(full)full.onclick=()=>{const el=$('.game-frame');if(el?.requestFullscreen)el.requestFullscreen()};loadComments(id);const form=$('#commentForm');if(form)form.onsubmit=async e=>{e.preventDefault();const status=$('#commentStatus'),submit=form.querySelector('button[type="submit"]'),report=(message,type='error')=>{if(status){status.textContent=message;status.dataset.state=type}toast(message)};const body=String($('#commentText')?.value||'').trim();if(!body)return report('Write a comment before posting.');if(body.length>1200)return report('Comments must be 1,200 characters or fewer.');if(!sb)return report('Comments are temporarily unavailable. Refresh and try again.');if(submit){submit.disabled=true;submit.textContent='Posting…'}try{const sessionResult=await sb.auth.getSession();if(sessionResult.error)return report('Could not check your sign-in. Refresh and try again.');const activeUser=sessionResult.data?.session?.user;if(!activeUser){if(status){status.dataset.state='error';status.innerHTML='Sign in to comment. <a href="login.html">Log in</a> or <a href="signup.html">create an account</a>.'}toast('Sign in to comment.');return}currentUser=activeUser;let profileResult=await sb.from('profiles').select('id,username,role,suspended').eq('id',activeUser.id).maybeSingle();if(profileResult.error)return report('Could not verify your player profile. Refresh and try again.');if(!profileResult.data){const base=String(activeUser.user_metadata?.username||activeUser.email?.split('@')[0]||'Player').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,13)||'Player';const username=base+'_'+activeUser.id.slice(0,5);const created=await sb.from('profiles').insert({id:activeUser.id,username,role:'user'});if(created.error)return report('Your player profile is not ready for comments. Please sign out and sign back in.');profileResult=await sb.from('profiles').select('id,username,role,suspended').eq('id',activeUser.id).maybeSingle()}currentProfile=profileResult.data||currentProfile;if(currentProfile?.suspended)return report('This account cannot comment right now.');const gameResult=await sb.from('games').select('id,published').eq('id',id).maybeSingle();if(gameResult.error||!gameResult.data?.published)return report('This game is not currently available for comments.');const result=await sb.from('comments').insert({game_id:id,user_id:activeUser.id,body});if(result.error){console.error('Division comment insert failed:',result.error);return report(result.error.code==='42501'?'Your account does not have permission to comment on this game. Check that you are signed in and your account is active.':'Comment could not be posted. Please try again.')}$('#commentText').value='';if(status){status.textContent='Comment posted.';status.dataset.state='success'}await loadComments(id);toast('Comment posted.')}catch(error){console.error('Division comment submit failed:',error);report('Something went wrong while posting. Please try again.')}finally{if(submit){submit.disabled=false;submit.textContent='Post Comment'}}}
}
}
async function loadComments(gameId){const box=$('#commentList');if(!box||!sb)return;const r=await sb.from('comments').select('id,game_id,user_id,body,created_at,parent_id').eq('game_id',gameId).order('created_at',{ascending:true});if(r.error){box.innerHTML='<p class="muted">Comments could not be loaded.</p>';return}const comments=r.data||[],roots=comments.filter(c=>!c.parent_id);if(!roots.length){box.innerHTML='<p class="muted">No comments yet. Start the conversation.</p>';return}const profileCache=new Map();const getProfile=async id=>{if(!profileCache.has(id))profileCache.set(id,sb.from('profiles').select('id,username,avatar_url,role').eq('id',id).maybeSingle().then(x=>x.data||{}));return profileCache.get(id)};const authorMarkup=p=>'<a class="comment-profile-link" href="profile.html?id='+encodeURIComponent(p.id||'')+'">'+profileAvatarMarkup(p,'comment-avatar')+'<span class="comment-author-name">'+esc(p.username||'Player')+verifiedBadge(p.role)+'</span></a>';const html=await Promise.all(roots.map(async c=>{const p=await getProfile(c.user_id),name=p.username||'Player',mine=currentUser?.id===c.user_id;const replies=comments.filter(x=>x.parent_id===c.id);const replyMarkup=await Promise.all(replies.map(async x=>{const rp=await getProfile(x.user_id);return '<div class="comment-reply"><div class="comment-reply-author">'+authorMarkup(rp)+'</div><p>'+esc(x.body)+'</p></div>'}));return '<article class="comment-item"><div class="comment-author">'+authorMarkup(p)+'</div><p>'+esc(c.body)+'</p><div class="comment-actions"><button class="btn" data-reply="'+esc(c.id)+'">Reply</button>'+(mine?'<button class="btn" data-comment-edit="'+esc(c.id)+'">Edit</button>':'')+(mine||currentProfile?.role==='admin'?'<button class="btn" data-comment-delete="'+esc(c.id)+'">Delete</button>':'')+'</div>'+replyMarkup.join('')+'</article>'}));box.innerHTML=html.join('');box.querySelectorAll('[data-reply]').forEach(b=>b.onclick=async()=>{if(!currentUser)return toast('Sign in to reply.');const body=prompt('Write your reply:');if(!body?.trim())return;const r=await sb.from('comments').insert({game_id:gameId,user_id:currentUser.id,parent_id:b.dataset.reply,body:body.trim()});if(r.error)toast(r.error.message);else await loadComments(gameId)});box.querySelectorAll('[data-comment-edit]').forEach(b=>b.onclick=async()=>{const c=comments.find(x=>x.id===b.dataset.commentEdit);const body=prompt('Edit comment:',c?.body||'');if(!body?.trim())return;const r=await sb.from('comments').update({body:body.trim(),updated_at:new Date().toISOString()}).eq('id',c.id).eq('user_id',currentUser.id);if(r.error)toast(r.error.message);else await loadComments(gameId)});box.querySelectorAll('[data-comment-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Delete this comment?'))return;const r=await sb.from('comments').delete().eq('id',b.dataset.commentDelete);if(r.error)toast(r.error.message);else await loadComments(gameId)})}

async function refreshDivisionNotifications(){const list=$('#divisionNotificationList'),count=$('#divisionNotificationCount');if(!currentUser||!sb||!list)return;const r=await sb.from('notifications').select('id,type,title,body,game_id,comment_id,read_at,created_at').eq('recipient_id',currentUser.id).order('created_at',{ascending:false}).limit(30);if(r.error){list.innerHTML='<p class="muted">Notifications could not load.</p>';return}const rows=r.data||[],unread=rows.filter(n=>!n.read_at).length;if(count){count.textContent=unread>99?'99+':String(unread);count.hidden=!unread}if(!rows.length){list.innerHTML='<p class="muted division-notification-empty">You’re all caught up.</p>';return}list.innerHTML=rows.map(n=>'<button class="division-notification-item '+(n.read_at?'':'unread')+'" type="button" data-notification="'+esc(n.id)+'" data-game="'+esc(n.game_id||'')+'" data-comment="'+esc(n.comment_id||'')+'"><span class="division-notification-dot"></span><span class="division-notification-copy"><b>'+esc(n.title)+'</b><span>'+esc(n.body)+'</span><small>'+esc(new Date(n.created_at).toLocaleString())+'</small></span></button>').join('');list.querySelectorAll('[data-notification]').forEach(b=>b.onclick=async()=>{await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notification).eq('recipient_id',currentUser.id);if(b.dataset.game)location.href='game.html?game='+encodeURIComponent(b.dataset.game)+'#comments';else{await refreshDivisionNotifications()}})}
function setupDivisionNotifications(){const bell=$('#divisionNotifications'),panel=$('#divisionNotificationPanel'),mark=$('#divisionMarkAllRead');if(!bell||!panel||!currentUser||!sb)return;refreshDivisionNotifications();bell.onclick=async()=>{panel.hidden=!panel.hidden;if(!panel.hidden)await refreshDivisionNotifications()};if(mark)mark.onclick=async()=>{await sb.from('notifications').update({read_at:new Date().toISOString()}).eq('recipient_id',currentUser.id).is('read_at',null);await refreshDivisionNotifications()};if(!notificationBound){notificationBound=true;document.addEventListener('click',e=>{const p=$('#divisionNotificationPanel');if(p&&!e.target.closest('.division-notification-wrap'))p.hidden=true});try{notificationChannel=sb.channel('division-notifications-'+currentUser.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'recipient_id=eq.'+currentUser.id},()=>refreshDivisionNotifications()).subscribe()}catch(e){console.warn('Notification realtime unavailable',e)}}}
async function refreshAdminBroadcastHistory(){const box=$('#adminBroadcastHistory');if(!box||!sb||!currentUser)return;const r=await sb.from('admin_broadcasts').select('id,title,body,target_user,created_at').order('created_at',{ascending:false}).limit(50);if(r.error){box.innerHTML='<p class="muted">Broadcast history could not load.</p>';return}const rows=r.data||[];if(!rows.length){box.innerHTML='<p class="muted">No messages sent yet.</p>';return}box.innerHTML=rows.map(b=>'<article class="admin-broadcast-history-item"><div class="split"><strong>'+esc(b.title)+'</strong><small>'+esc(new Date(b.created_at).toLocaleString())+'</small></div><p>'+esc(b.body)+'</p><small class="muted">'+(b.target_user?'Sent to one account':'Sent to everyone')+'</small></article>').join('')}
async function setupAdminBroadcast(){const form=$('#adminBroadcastForm');if(!form||!sb||!currentUser||currentProfile?.role!=='admin')return;const target=form.elements.target;const p=await sb.from('profiles').select('id,username').order('username');if(target&&!p.error)target.innerHTML='<option value="">Everyone</option>'+(p.data||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.username||'Player')+'</option>').join('');await refreshAdminBroadcastHistory();form.onsubmit=async e=>{e.preventDefault();const title=String(form.elements.title.value||'').trim(),message=String(form.elements.message.value||'').trim(),targetId=String(target?.value||'')||null,btn=form.querySelector('[type="submit"]');if(!title||!message)return toast('Enter a title and message.');if(btn){btn.disabled=true;btn.textContent='Sending…'}try{const r=await sb.rpc('admin_send_broadcast',{p_title:title,p_message:message,p_target_user:targetId});if(r.error)toast('Message failed: '+r.error.message);else{toast('Sent to '+r.data+' account(s).');form.reset();await refreshAdminBroadcastHistory();await refreshDivisionNotifications()}}catch(err){toast('Message failed. Please try again.')}finally{if(btn){btn.disabled=false;btn.textContent='Send message'}}}}
let divisionLoaderStartedAt = Date.now();
function showDivisionLoader() {
  let loader = document.getElementById('division-page-loader');
  if (!loader) {
    loader = document.createElement('div');
    loader.id = 'division-page-loader';
    loader.className = 'division-page-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.innerHTML =
      '<div class="division-loader-content">' +
      '<div class="division-loader-mark" aria-hidden="true"><span class="division-loader-halo"></span><img src="assets/division-fox-logo.png" alt=""></div>' +
      '<strong>DIVISION</strong><small>LOADING YOUR NEXT GAME</small>' +
      '<span class="division-loader-track" aria-hidden="true"><span></span></span>' +
      '</div>';
    document.body.append(loader);
  }
  loader.classList.remove('is-hidden');
  divisionLoaderStartedAt = Date.now();
}
function hideDivisionLoader() {
  const loader = document.getElementById('division-page-loader');
  if (!loader) return;
  const wait = Math.max(0, 420 - (Date.now() - divisionLoaderStartedAt));
  setTimeout(() => {
    loader.classList.add('is-hidden');
    setTimeout(() => loader.remove(), 260);
  }, wait);
}

async function initSupabase(){
showDivisionLoader();
render();
maybeShowPanicIntro();
if(!sb){gamesLoadState='error';authReady=true;render();hideDivisionLoader();return}
sb.auth.onAuthStateChange((event,session)=>{
setTimeout(()=>{
(async()=>{
try{await loadDivisionState(session)}catch(error){console.error('Division session hydration failed:',error);authReady=true;render()}
try{await recordGamePlay()}catch(error){console.error('Division play history failed:',error)}
authReady=true;render()
})();
},0)
});
if(page==='game'){
const gameId=new URLSearchParams(location.search).get('game');
if(gameId)await fetchPublicGameById(gameId);
else{gamesLoadState='ready';render()}
}else{
await fetchPublicGames();
}
try{await recordGamePlay()}catch(error){console.error('Division play history failed:',error)}
hideDivisionLoader();

}

initSupabase().catch(error=>{console.error('Division startup failed:',error);gamesLoadState='error';authReady=true;render();hideDivisionLoader()});
// Browsers may restore a previously rendered page from the back-forward cache.
// Rehydrate the Supabase session and game list when that happens.
window.addEventListener('pageshow',event=>{if(event.persisted){showDivisionLoader();authReady=false;render();setTimeout(async()=>{try{await loadDivisionState();await recordGamePlay();authReady=true;render()}catch(error){console.error('Division pageshow refresh:',error);authReady=true;render()}finally{hideDivisionLoader()}},0)}});
})();