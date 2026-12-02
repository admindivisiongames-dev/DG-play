(() => {
'use strict';

const KEY = 'division_play_stats_v1';
const REQUESTS = 'division_game_requests_v1';

const read = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Division could not save local game stats:', error);
  }
};
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const page = document.body.dataset.page;
const gameId = new URLSearchParams(location.search).get('game');
let trackedGameId = '';

function getCards() {
  return [...document.querySelectorAll(
    '#gameGrid a[href*="game.html?game="], .game-rail a[href*="game.html?game="], .for-you-grid a[href*="game.html?game="]'
  )].filter((link, index, all) => all.findIndex(other => other.href === link.href) === index);
}
const idOf = link => {
  try { return new URL(link.href, location.href).searchParams.get('game'); }
  catch { return null; }
};
const rail = (heading, id, cards) => {
  if (!cards.length) return '';
  return '<section class="game-rail-section division-extra-section" id="' + id + '">' +
    '<div class="section-head"><h2>' + heading + '</h2></div>' +
    '<div class="game-rail division-extra-rail">' + cards.map(link => link.outerHTML).join('') + '</div></section>';
};

function addHomeFeatures() {
  const app = document.querySelector('#app');
  const home = app?.querySelector('.home-discovery');
  if (!home || home.dataset.extrasReady) return;

  const cards = getCards();
  if (!cards.length) return;
  home.dataset.extrasReady = '1';

  const stored = read(KEY, { plays: {}, unique: [], recent: [] });
  const localRecent = read('division_recent_games', []);
  const recentIds = [...new Set([
    ...(Array.isArray(localRecent) ? localRecent : []),
    ...(Array.isArray(stored.recent) ? stored.recent : [])
  ])].slice(0, 12);
  const recent = recentIds
    .map(id => cards.find(link => idOf(link) === String(id))).filter(Boolean).slice(0, 8);
  // Recently Played exists only when at least one valid played game is available.
  const recentNode = home.querySelector('#recently-played');
  if (recent.length) {
    const visibleRecentNode = recentNode || document.createElement('section');
    visibleRecentNode.className = 'game-rail-section recently-played-section';
    visibleRecentNode.id = 'recently-played';
    visibleRecentNode.innerHTML =
      '<div class="section-head"><h2>Recently Played</h2></div>' +
      '<div class="recently-played-grid">' + recent.map(link => {
        const card = link.cloneNode(true);
        card.className = 'game-card recent-card';
        card.removeAttribute('data-explore-id');
        return card.outerHTML;
      }).join('') + '</div>';
    if (!recentNode) {
      const requestPanelAnchor = home.querySelector('.division-request-panel');
      if (requestPanelAnchor) requestPanelAnchor.insertAdjacentElement('afterend', visibleRecentNode);
      else home.insertBefore(visibleRecentNode, home.firstChild);
    }
  } else {
    recentNode?.remove();
  }

  home.querySelector('.division-quick-actions')?.remove();
  const dashboard = document.createElement('section');
  dashboard.className = 'division-home-dashboard';
  dashboard.setAttribute('aria-label', 'Your Division dashboard');

  const quick = document.createElement('div');
  quick.className = 'division-quick-actions';
  quick.innerHTML =
    '<div class="division-welcome"><span class="division-live-dot"></span><span>YOUR ARCADE</span><strong>Ready for your next game?</strong><small>Jump into something new or suggest what we should add.</small></div>' +
    '<div class="division-action-stack">' +
      '<button class="division-quick-btn division-random-btn" id="divisionRandom" type="button"><span class="quick-btn-icon" aria-hidden="true">⤨</span><span class="quick-btn-copy"><strong>Surprise me</strong><small>Find a random game</small></span><span class="quick-btn-arrow" aria-hidden="true">→</span></button>' +
      '<button class="division-quick-btn division-request-btn" id="divisionRequestOpen" type="button"><span class="quick-btn-icon" aria-hidden="true">＋</span><span class="quick-btn-copy"><strong>Request a game</strong><small>Tell us what to add</small></span><span class="quick-btn-arrow" aria-hidden="true">→</span></button>' +
    '</div>' +
    '<div class="division-xp-card"><span class="xp-emblem" aria-hidden="true">✦</span><span class="xp-copy"><span class="division-xp-label">YOUR XP</span><strong id="divisionXP">0</strong></span><span class="xp-caption">Earn more as you play</span></div>';
  const xpClient = window.divisionSupabase;
  if (xpClient) xpClient.auth.getUser().then(({data}) => {
    const active = data && data.user;
    if (!active) return;
    return xpClient.from('player_xp').select('xp').eq('user_id', active.id).maybeSingle().then(({data: xpRow, error}) => {
      const node = document.getElementById('divisionXP');
      if (node && !error) node.textContent = Number(xpRow?.xp || 0).toLocaleString();
    });
  }).catch(error => console.warn('Division XP sync unavailable:', error));
  const featuredIntro = home.querySelector('.division-featured-today') || home.querySelector('.division-discovery-shortcuts');
  if (featuredIntro) featuredIntro.insertAdjacentElement('afterend', dashboard);
  else home.insertBefore(dashboard, home.firstChild);
  dashboard.append(quick);

  const modal = document.createElement('section');
  modal.className = 'division-request-panel';
  modal.id = 'divisionRequestPanel';
  modal.hidden = true;
  modal.innerHTML =
    '<div class="division-request-head"><h2>Request a game</h2>' +
    '<button type="button" id="divisionRequestClose" aria-label="Close">×</button></div>' +
    '<p>Suggest a game for the Division library. Your request is saved on this device.</p>' +
    '<form id="divisionRequestForm">' +
    '<input name="game" maxlength="90" placeholder="Game title" required>' +
    '<input name="link" type="url" placeholder="Official game or embed link (optional)">' +
    '<textarea name="reason" maxlength="350" rows="3" placeholder="Why should we add it? (optional)"></textarea>' +
    '<button class="btn primary" type="submit">Save request</button>' +
    '<p class="division-request-status" aria-live="polite"></p></form>' +
    '<div class="division-request-list"></div>';
  dashboard.insertAdjacentElement('afterend', modal);

  // A predictable daily pick: every visitor sees the same game for their local day.
  const dayKey = () => {
    const now = new Date();
    return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  };
  const today = dayKey();
  const dailyPool = [...cards].sort((a, b) => String(idOf(a)).localeCompare(String(idOf(b))));
  const dailyIndex = Math.floor(new Date(today + 'T12:00:00').getTime() / 86400000) % dailyPool.length;
  const dailyPick = dailyPool[dailyIndex];
  if (dailyPick) {
    const dailySection = document.createElement('section');
    dailySection.className = 'division-game-of-day';
    const pickCard = dailyPick.cloneNode(true);
    pickCard.className = 'game-card division-game-of-day-card';
    pickCard.removeAttribute('data-explore-id');
    dailySection.innerHTML =
      '<div class="division-feature-copy"><span class="eyebrow"><i aria-hidden="true">✦</i> DIVISION SPOTLIGHT <b>· TODAY</b></span>' +
      '<h2>Find your<br><em>next favourite.</em></h2>' +
      '<p>Today’s spotlight is ready. One click and you’re in the game.</p>' +
      '<a class="division-pick-cta" href="' + escapeHTML(pickCard.href) + '">Play spotlight <span aria-hidden="true">↗</span></a>' +
      '<span class="division-pick-note">Fresh discovery, every day</span></div>' +
      '<div class="division-pick-art-wrap"><span class="division-pick-art-label">TODAY’S SPOTLIGHT</span></div>';
    dailySection.append(pickCard);
    dashboard.append(dailySection);
  }

  const daily = stored.daily && stored.daily.date === today
    ? stored.daily
    : { date: today, unique: [] };
  const dailyUnique = Array.isArray(daily.unique) ? daily.unique : [];
  const challenge = document.createElement('section');
  challenge.className = 'division-daily-challenge panel';
  challenge.innerHTML =
    '<div class="mission-copy"><span class="eyebrow"><i aria-hidden="true">◈</i> DAILY CHALLENGE</span>' +
    '<h2>Explore beyond your usual.</h2>' +
    '<p>Play three different games today. Discover something you might have missed.</p>' +
    '<span class="mission-reset">↻ Progress refreshes daily</span></div>' +
    '<div class="division-challenge-progress"><div class="mission-progress-top"><span>YOUR DAILY PROGRESS</span><strong>' +
    Math.min(dailyUnique.length, 3) + '<small> / 3</small></strong></div>' +
    '<div class="mission-steps">' +
      [0,1,2].map(step => '<span class="mission-step' + (dailyUnique.length > step ? ' is-complete' : '') + '">' +
        (dailyUnique.length > step ? '✓' : String(step + 1)) + '</span>').join('') +
    '</div><div class="division-challenge-track"><span style="width:' +
    Math.min(dailyUnique.length, 3) / 3 * 100 + '%"></span></div><small class="mission-status">' +
    (dailyUnique.length >= 3 ? 'Challenge complete. Great exploring!' : (3 - Math.min(dailyUnique.length,3)) + ' different games left') +
    '</small></div>';
  dashboard.append(challenge);
  if (recent.length && recentNode) dashboard.insertAdjacentElement('afterend', recentNode);
  else if (recent.length && !recentNode) {
    const createdRecent = home.querySelector('#recently-played');
    if (createdRecent) dashboard.insertAdjacentElement('afterend', createdRecent);
  }

  quick.querySelector('#divisionRequestOpen')?.addEventListener('click', () => {
    modal.hidden = false;
    modal.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  quick.querySelector('#divisionRandom')?.addEventListener('click', () => {
    const pool = cards.filter(link => idOf(link));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) location.href = pick.href;
  });
  modal.querySelector('#divisionRequestClose')?.addEventListener('click', () => {
    modal.hidden = true;
  });

  const form = modal.querySelector('form');
  const list = modal.querySelector('.division-request-list');
  const status = modal.querySelector('.division-request-status');
  const showRequests = () => {
    const requests = read(REQUESTS, []);
    list.innerHTML = requests.length
      ? '<h3>Your saved requests</h3>' + requests.slice().reverse().map(request =>
          '<p><strong>' + escapeHTML(request.game) + '</strong><small>' +
          escapeHTML(new Date(request.date).toLocaleDateString()) + '</small></p>'
        ).join('')
      : '<p class="muted">No saved requests yet.</p>';
  };

  form?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('game') || '').trim();
    if (!name) return;
    const requests = read(REQUESTS, []);
    requests.push({
      game: name,
      link: String(data.get('link') || '').trim(),
      reason: String(data.get('reason') || '').trim(),
      date: new Date().toISOString()
    });
    save(REQUESTS, requests.slice(-50));
    form.reset();
    status.textContent = 'Saved on this device. It has not been sent to Division admin.';
    showRequests();
  });
  showRequests();
}

function trackRecent() {
  if (page !== 'game' || !gameId || trackedGameId === gameId) return;

  // Only count a published game after the real player iframe has rendered.
  // The app initially renders a loading/invalid state before Supabase returns.
  const player = document.querySelector('.game-player-card .game-iframe');
  if (!player || !player.getAttribute('src')) return;

  const stored = read(KEY, { plays: {}, unique: [], recent: [] });
  const stats = {
    plays: stored.plays && typeof stored.plays === 'object' ? stored.plays : {},
    unique: Array.isArray(stored.unique) ? stored.unique : [],
    recent: Array.isArray(stored.recent) ? stored.recent : []
  };

  stats.plays[gameId] = (Number(stats.plays[gameId]) || 0) + 1;
  if (!stats.unique.includes(gameId)) stats.unique.push(gameId);
  stats.recent = [gameId, ...stats.recent.filter(id => id !== gameId)].slice(0, 15);
  const today = [new Date().getFullYear(), String(new Date().getMonth() + 1).padStart(2, '0'), String(new Date().getDate()).padStart(2, '0')].join('-');
  if (!stats.daily || stats.daily.date !== today) stats.daily = { date: today, unique: [] };
  if (!Array.isArray(stats.daily.unique)) stats.daily.unique = [];
  if (!stats.daily.unique.includes(gameId)) stats.daily.unique.push(gameId);
  stats.lastPlayed = gameId;
  stats.xp = stats.unique.length * 10;
  save(KEY, stats);
  trackedGameId = gameId;

  const awards = [
    ['First Play', 1],
    ['Explorer', 5],
    ['Division Regular', 10],
    ['Game Master', 25]
  ];
  const box = document.createElement('section');
  box.className = 'division-achievements panel';
  box.innerHTML =
    '<h2>Division Achievements</h2><p><strong>' + stats.xp +
    ' XP</strong> · ' + stats.unique.length + ' unique games played</p>' +
    '<div class="division-badges">' + awards.map(([name, threshold]) =>
      '<span class="division-achievement ' +
      (stats.unique.length >= threshold ? 'unlocked' : 'locked') + '">' +
      (stats.unique.length >= threshold ? '✓' : '🔒') + ' ' + name +
      ' <small>' + threshold + ' games</small></span>'
    ).join('') + '</div>';

  const target = document.querySelector('.game-lower-layout');
  if (target && !document.querySelector('.division-achievements')) target.after(box);
}


async function addGameRecommendations() {
  if (page !== 'game' || !gameId || document.getElementById('division-you-may-like')) return;
  const player = document.querySelector('.game-player-card .game-iframe');
  const lower = document.querySelector('.game-lower-layout');
  const comments = document.querySelector('.comments-panel');
  const client = window.divisionSupabase;
  if (!player || !lower || !client) return;

  const section = document.createElement('section');
  section.className = 'panel division-recommendations';
  section.id = 'division-you-may-like';
  section.innerHTML = '<div class="section-head"><h2>You May Also Like</h2><p class="muted">More games in the same category</p></div><div class="game-rail division-recommendation-rail"><p class="muted">Finding games for you…</p></div>';
  (comments || lower).insertAdjacentElement('beforebegin', section);

  try {
    const current = await client.from('games').select('category').eq('id', gameId).eq('published', true).maybeSingle();
    if (current.error) throw current.error;
    let query = client.from('games').select('id,title,image_url,category').eq('published', true).neq('id', gameId);
    if (current.data?.category) query = query.eq('category', current.data.category);
    const result = await query.order('created_at', { ascending: false }).limit(8);
    if (result.error) throw result.error;
    const games = result.data || [];
    const rail = section.querySelector('.division-recommendation-rail');
    if (!games.length) {
      section.remove();
      return;
    }
    rail.innerHTML = games.map(game => {
      let image = '';
      try {
        const url = new URL(game.image_url || '', location.href);
        if (url.protocol === 'https:' || url.origin === location.origin) image = url.href;
      } catch {}
      return '<a class="game-card category-card division-recommendation-card" href="game.html?game=' +
        encodeURIComponent(game.id) + '" aria-label="Play ' + escapeHTML(game.title) + '">' +
        (image ? '<img class="game-thumb" src="' + escapeHTML(image) + '" alt="' + escapeHTML(game.title) +
          '" loading="lazy" decoding="async">' : '<div class="game-thumb image-missing"></div>') +
        '<span class="game-name">' + escapeHTML(game.title) + '</span></a>';
    }).join('');
  } catch (error) {
    console.warn('Division recommendations unavailable:', error);
    section.remove();
  }
}

function setupScrollRailArrows() {
  const rails = document.querySelectorAll('.game-rail, .recently-played-grid, .division-extra-rail');
  rails.forEach(rail => {
    const host = rail.closest('section') || rail.parentElement;
    if (!host) return;
    host.classList.add('division-scroll-arrow-host');
    let controls = host.querySelector(':scope > .division-scroll-arrow-controls');
    if (!controls) {
      controls = document.createElement('div');
      controls.className = 'division-scroll-arrow-controls';
      controls.innerHTML =
        '<button type="button" class="division-scroll-arrow division-scroll-arrow-left" aria-label="Scroll games left" title="Scroll left"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' +
        '<button type="button" class="division-scroll-arrow division-scroll-arrow-right" aria-label="Scroll games right" title="Scroll right"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>';
      host.append(controls);
      const left = controls.querySelector('.division-scroll-arrow-left');
      const right = controls.querySelector('.division-scroll-arrow-right');
      left.addEventListener('click', () => rail.scrollBy({ left: -Math.max(220, rail.clientWidth * 0.72), behavior: 'smooth' }));
      right.addEventListener('click', () => rail.scrollBy({ left: Math.max(220, rail.clientWidth * 0.72), behavior: 'smooth' }));
      rail.addEventListener('scroll', () => updateScrollRailArrows(rail, controls), { passive: true });
    }
    updateScrollRailArrows(rail, controls);
  });
}
function updateScrollRailArrows(rail, controls) {
  const canScroll = rail.scrollWidth > rail.clientWidth + 8;
  controls.hidden = !canScroll;
  const left = controls.querySelector('.division-scroll-arrow-left');
  const right = controls.querySelector('.division-scroll-arrow-right');
  if (!left || !right) return;
  left.disabled = rail.scrollLeft <= 3;
  right.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 3;
  const host = controls.parentElement;
  const railRect = rail.getBoundingClientRect();
  const hostRect = host.getBoundingClientRect();
  controls.style.top = Math.max(0, railRect.top - hostRect.top + rail.clientHeight / 2 - 22) + 'px';
}

function boot() {
  addHomeFeatures();
  trackRecent();
  addGameRecommendations();
  setupScrollRailArrows();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

const observer = new MutationObserver(boot);
observer.observe(document.querySelector('#app') || document.body, {
  childList: true,
  subtree: true
});
})();