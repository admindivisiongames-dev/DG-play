(() => {
'use strict';
const db = window.divisionSupabase;
const $ = (s, root=document) => root.querySelector(s);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const notify = message => {
  let node = $('#divisionFeatureToast');
  if (!node) { node=document.createElement('div'); node.id='divisionFeatureToast'; node.className='division-feature-toast'; node.setAttribute('role','status'); document.body.append(node); }
  node.textContent=message; node.classList.add('visible'); clearTimeout(node._timer); node._timer=setTimeout(()=>node.classList.remove('visible'),3200);
};
async function sessionUser() {
  if (!db) throw new Error('Division could not connect to its account service.');
  const {data,error}=await db.auth.getUser(); if(error) throw error;
  if(!data.user) throw new Error('Please log in first.');
  return data.user;
}
function addRequestBackend() {
  const form=$('#divisionRequestForm'); if(!form || form.dataset.backendBound) return;
  form.dataset.backendBound='1';
  form.addEventListener('submit', async event=>{
    event.preventDefault(); event.stopImmediatePropagation();
    const status=$('.division-request-status',form), button=$('button[type="submit"]',form);
    const data=new FormData(form), title=String(data.get('game')||'').trim();
    if(!title) return;
    button.disabled=true; status.textContent='Sending your request…';
    try {
      const user=await sessionUser();
      const {error}=await db.from('game_requests').insert({user_id:user.id,game_title:title,game_url:String(data.get('link')||'').trim()||null,reason:String(data.get('reason')||'').trim()||null});
      if(error) throw error;
      form.reset(); status.textContent='Request submitted! Division admin can now review it.';
      await loadMyRequests();
    } catch(error) { status.textContent=error.message || 'Could not submit your request.'; }
    finally { button.disabled=false; }
  }, true);
  loadMyRequests();
  loadRequestBoard();
}
async function loadMyRequests() {
  const list=$('.division-request-list'); if(!list || !db) return;
  try {
    const user=await sessionUser();
    const {data,error}=await db.from('game_requests').select('id,game_title,status,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(8);
    if(error) throw error;
    list.innerHTML=data?.length?'<h3>Your submitted requests</h3>'+data.map(r=>'<p><strong>'+esc(r.game_title)+'</strong><small>'+esc(r.status)+' · '+new Date(r.created_at).toLocaleDateString()+'</small></p>').join(''):'<p class="muted">You have not requested a game yet.</p>';
  } catch(error) { list.innerHTML='<p class="muted">'+esc(error.message)+'</p>'; }
}

async function loadRequestBoard() {
  const modal=$('#divisionRequestPanel'); if(!modal||!db) return;
  let board=$('#divisionRequestBoard',modal);
  if(!board){board=document.createElement('section');board.id='divisionRequestBoard';board.className='division-request-board';board.innerHTML='<h3>Community requests</h3><p class="muted">Vote for games you want to see on Division.</p><div class="division-request-board-list">Loading…</div>';modal.append(board);}
  const list=$('.division-request-board-list',board);
  try {
    const user=await sessionUser();
    const [requests,votes]=await Promise.all([
      db.from('game_request_board').select('id,game_title,reason,status,created_at,vote_count').order('vote_count',{ascending:false}).limit(30),
      db.from('game_request_votes').select('request_id').eq('user_id',user.id)
    ]);
    if(requests.error) throw requests.error;if(votes.error) throw votes.error;
    const mine=new Set((votes.data||[]).map(v=>v.request_id));
    list.innerHTML=requests.data?.length?requests.data.map(r=>'<article class="division-request-vote"><div><strong>'+esc(r.game_title)+'</strong><small>'+esc(r.status)+' · '+Number(r.vote_count||0)+' votes</small><p>'+esc(r.reason||'')+'</p></div><button type="button" data-vote-request="'+r.id+'" data-voted="'+mine.has(r.id)+'">'+(mine.has(r.id)?'✓ Voted':'↑ Vote')+'</button></article>').join(''):'<p class="muted">No community requests yet. Be the first to suggest a game.</p>';
    list.querySelectorAll('[data-vote-request]').forEach(button=>button.addEventListener('click',async()=>{
      button.disabled=true;const id=button.dataset.voteRequest;
      const result=button.dataset.voted==='true'
        ? await db.from('game_request_votes').delete().eq('request_id',id).eq('user_id',user.id)
        : await db.from('game_request_votes').insert({request_id:id,user_id:user.id});
      if(result.error) notify(result.error.message); else await loadRequestBoard();
      button.disabled=false;
    }));
  } catch(error) { list.innerHTML='<p class="muted">'+esc(error.message)+'</p>'; }
}

async function addPlayerStats() {
  if(document.body.dataset.page!=='profile' || !db || $('#divisionPlayerStats')) return;
  const anchor=$('.profile-content'); if(!anchor) return;
  const panel=document.createElement('section'); panel.id='divisionPlayerStats'; panel.className='panel division-feature-panel';
  panel.innerHTML='<div class="section-head"><h2>Player statistics</h2><span class="muted">Your Division activity</span></div><div class="division-stat-grid"><div><strong>—</strong><span>Total plays</span></div><div><strong>—</strong><span>Unique games</span></div><div><strong>—</strong><span>XP earned</span></div><div><strong>—</strong><span>Top category</span></div></div>';
  anchor.insertBefore(panel,anchor.firstChild);
  try {
    const user=await sessionUser();
    const [plays,xp]=await Promise.all([
      db.from('game_plays').select('game_id,played_at').eq('user_id',user.id).order('played_at',{ascending:false}).limit(1000),
      db.from('player_xp').select('xp,unique_games_count').eq('user_id',user.id).maybeSingle()
    ]);
    if(plays.error) throw plays.error; if(xp.error) throw xp.error;
    const rows=plays.data||[], ids=[...new Set(rows.map(x=>x.game_id))];
    let category='—';
    if(ids.length){const result=await db.from('games').select('category').in('id',ids);if(!result.error){const counts={};(result.data||[]).forEach(x=>counts[x.category]=(counts[x.category]||0)+1);category=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';}}
    const values=[rows.length,ids.length,Number(xp.data?.xp||0).toLocaleString(),category];
    panel.querySelectorAll('.division-stat-grid>div').forEach((node,i)=>node.querySelector('strong').textContent=values[i]);
  } catch(error) { panel.querySelector('.division-stat-grid').innerHTML='<p class="muted">'+esc(error.message)+'</p>'; }
}
function addReportForm() {
  if(document.body.dataset.page!=='report') return;
  const content=$('.policy-content'); if(!content || $('#divisionReportForm')) return;
  const form=document.createElement('form'); form.id='divisionReportForm'; form.className='division-report-form';
  form.innerHTML='<h2>Submit a report</h2><p>Sign in to send a report directly to the Division moderation queue.</p><label>Game title<input name="game_title" maxlength="100" required placeholder="Which game?"></label><label>Issue type<select name="issue_type" required><option value="game_not_loading">Game is not loading</option><option value="broken_link">Broken game link</option><option value="inappropriate_content">Inappropriate content</option><option value="technical_issue">Technical issue</option><option value="other">Other</option></select></label><label>What happened?<textarea name="details" rows="4" minlength="10" maxlength="1200" required placeholder="Describe the issue…"></textarea></label><button class="btn primary" type="submit">Submit report</button><p class="division-report-status" role="status" aria-live="polite"></p>';
  content.append(form);
  form.addEventListener('submit',async e=>{
    e.preventDefault(); const status=$('.division-report-status',form),button=$('button',form),data=new FormData(form);
    button.disabled=true; status.textContent='Submitting…';
    try {
      const user=await sessionUser();
      const title=String(data.get('game_title')).trim();
      const game=await db.from('games').select('id').eq('title',title).maybeSingle();
      if(game.error) throw game.error;
      const {error}=await db.from('game_reports').insert({user_id:user.id,game_id:game.data?.id||null,game_title:title,issue_type:data.get('issue_type'),details:String(data.get('details')).trim(),page_url:location.href});
      if(error) throw error;
      form.reset(); status.textContent='Report submitted. Thank you for helping keep Division working well.';
    } catch(error) { status.textContent=error.message||'Could not submit the report.'; }
    finally {button.disabled=false;}
  });
}
async function addAdminQueues() {
  if(document.body.dataset.page!=='admin'||!db||$('#divisionAdminQueues')) return;
  const root=$('#app'); if(!root || !$('#adminMetrics')) return;
  try {
    const user=await sessionUser();
    const profile=await db.from('profiles').select('role').eq('id',user.id).maybeSingle();
    if(profile.error||profile.data?.role!=='admin') return;
  } catch { return; }
  const wrap=document.createElement('section'); wrap.id='divisionAdminQueues'; wrap.className='panel division-feature-panel';
  wrap.innerHTML='<h2>Community requests & reports</h2><p class="muted">Review player-submitted game ideas and technical reports.</p><div class="division-admin-columns"><section><h3>Game requests</h3><div id="divisionAdminRequests">Loading…</div></section><section><h3>Game reports</h3><div id="divisionAdminReports">Loading…</div></section></div>';
  const comments=$('#moderation'); comments?.insertAdjacentElement('beforebegin',wrap);
  await Promise.all([loadAdminRequests(),loadAdminReports()]);
}
async function loadAdminRequests() {
  const node=$('#divisionAdminRequests'); if(!node) return;
  const [requests,votes]=await Promise.all([
    db.from('game_requests').select('id,game_title,game_url,reason,status,created_at').order('created_at',{ascending:false}).limit(100),
    db.from('game_request_votes').select('request_id')
  ]);
  if(requests.error||votes.error){node.textContent=(requests.error||votes.error).message;return;}
  const counts={};(votes.data||[]).forEach(v=>counts[v.request_id]=(counts[v.request_id]||0)+1);
  node.innerHTML=requests.data?.length?requests.data.map(r=>'<article class="division-admin-item"><strong>'+esc(r.game_title)+'</strong><small>'+Number(counts[r.id]||0)+' votes · '+new Date(r.created_at).toLocaleDateString()+'</small><p>'+esc(r.reason||'No reason provided')+'</p>'+(r.game_url?'<a href="'+esc(r.game_url)+'" target="_blank" rel="noopener">Suggested link</a>':'')+'<label>Status<select data-request-status="'+r.id+'"><option value="pending" '+(r.status==='pending'?'selected':'')+'>Pending</option><option value="reviewing" '+(r.status==='reviewing'?'selected':'')+'>Reviewing</option><option value="accepted" '+(r.status==='accepted'?'selected':'')+'>Accepted</option><option value="declined" '+(r.status==='declined'?'selected':'')+'>Declined</option><option value="added" '+(r.status==='added'?'selected':'')+'>Added</option></select></label></article>').join(''):'<p class="muted">No game requests yet.</p>';
  node.querySelectorAll('[data-request-status]').forEach(select=>select.addEventListener('change',async()=>{const {error}=await db.from('game_requests').update({status:select.value}).eq('id',select.dataset.requestStatus);if(error)notify(error.message);else notify('Request status updated.');}));
}
async function loadAdminReports() {
  const node=$('#divisionAdminReports'); if(!node) return;
  const {data,error}=await db.from('game_reports').select('id,game_title,issue_type,details,status,created_at').order('created_at',{ascending:false}).limit(100);
  if(error){node.textContent=error.message;return;}
  node.innerHTML=data?.length?data.map(r=>'<article class="division-admin-item"><strong>'+esc(r.game_title)+'</strong><small>'+esc(r.issue_type.replaceAll('_',' '))+' · '+new Date(r.created_at).toLocaleDateString()+'</small><p>'+esc(r.details)+'</p><label>Status<select data-report-status="'+r.id+'"><option value="open" '+(r.status==='open'?'selected':'')+'>Open</option><option value="reviewing" '+(r.status==='reviewing'?'selected':'')+'>Reviewing</option><option value="resolved" '+(r.status==='resolved'?'selected':'')+'>Resolved</option><option value="dismissed" '+(r.status==='dismissed'?'selected':'')+'>Dismissed</option></select></label></article>').join(''):'<p class="muted">No reports yet.</p>';
  node.querySelectorAll('[data-report-status]').forEach(select=>select.addEventListener('change',async()=>{const {error}=await db.from('game_reports').update({status:select.value}).eq('id',select.dataset.reportStatus);if(error)notify(error.message);else notify('Report status updated.');}));
}
async function addNewGamesPage() {
  if(document.body.dataset.page!=='new-games'||!db) return;
  const root=$('#divisionNewGames'); if(!root||root.dataset.loaded) return;root.dataset.loaded='1';
  root.innerHTML='<p class="muted">Loading the latest games…</p>';
  const {data,error}=await db.from('games').select('id,title,category,image_url,created_at').eq('published',true).order('created_at',{ascending:false}).limit(100);
  if(error){root.innerHTML='<p class="muted">Could not load new games. Please refresh.</p>';return;}
  root.innerHTML=data?.length?'<div class="division-new-games-grid">'+data.map(g=>'<a class="game-card division-new-game-card" href="game.html?game='+encodeURIComponent(g.id)+'">'+(g.image_url?'<img class="game-thumb" src="'+esc(g.image_url)+'" alt="" loading="lazy">':'<span class="game-thumb game-thumb-placeholder">'+esc(g.title.slice(0,2))+'</span>')+'<span class="game-card-copy"><span class="game-name">'+esc(g.title)+'</span><small>'+esc(g.category)+'</small></span></a>').join('')+'</div>':'<p class="muted">No games published yet.</p>';
}
function boot() { addRequestBackend();addPlayerStats();addReportForm();addAdminQueues();addNewGamesPage(); }
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
const app=$('#app');if(app)new MutationObserver(boot).observe(app,{childList:true,subtree:true});
})();
