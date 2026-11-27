'use strict';

const stories = {
  david: ['David and Goliath', "David’s Big Day", '1 Samuel 17', 8, 5, 'A young shepherd faces a giant with courage and faith.', [
    ['The armies face off', '17:1–11', '17:4', 'And there went out a champion out of the camp of the Philistines, named Goliath, of Gath, whose height was six cubits and a span.'],
    ['David arrives', '17:12–30', '17:20', 'And David rose up early in the morning, and left the sheep with a keeper, and took, and went, as Jesse had commanded him.'],
    ['I come in the name of the LORD', '17:31–51', '17:45', 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts, the God of the armies of Israel, whom thou hast defied.']
  ]],
  noah: ["Noah’s Ark", "Noah’s Ark", 'Genesis 6–9', 7, 5, 'Noah builds an ark, shelters his family and the animals, and sees a rainbow after the flood.', [
    ['Build the ark', '6:14', '6:14', 'Make thee an ark of gopher wood.'],
    ['The flood', '7:17', '7:17', 'And the flood was forty days upon the earth.'],
    ['The rainbow', '9:13', '9:13', 'I do set my bow in the cloud, and it shall be for a token of a covenant between me and the earth.']
  ]],
  jonah: ['Jonah', 'Jonah', 'Jonah 1–4', 9, 6, 'Jonah runs from his task, prays from inside a great fish, and gets a second chance.', [
    ['Jonah flees', '1:3', '1:3', 'But Jonah rose up to flee unto Tarshish from the presence of the LORD.'],
    ['Jonah prays', '2:1', '2:1', 'Then Jonah prayed unto the LORD his God out of the fish’s belly.'],
    ['A second chance', '3:3', '3:3', 'So Jonah arose, and went unto Nineveh, according to the word of the LORD.']
  ]],
  creation: ['Creation', 'God Made It All', 'Genesis 1', 6, 4, 'The Bible opens with the creation of the heavens and the earth.', [
    ['The beginning', '1:1', '1:1', 'In the beginning God created the heaven and the earth.'],
    ['Light', '1:3', '1:3', 'And God said, Let there be light: and there was light.'],
    ['Creation is good', '1:31', '1:31', 'And God saw every thing that he had made, and, behold, it was very good.']
  ]],
  samaritan: ['The Good Samaritan', 'The Good Samaritan', 'Luke 10:25–37', 6, 4, 'Jesus tells a story about a traveler who stops to help a stranger.', [
    ['On the road', '10:30', '10:30', 'A certain man went down from Jerusalem to Jericho, and fell among thieves.'],
    ['The Samaritan stops', '10:33', '10:33', 'But a certain Samaritan, as he journeyed, came where he was: and when he saw him, he had compassion on him.'],
    ['Go and do likewise', '10:37', '10:37', 'Then said Jesus unto him, Go, and do thou likewise.']
  ]]
};
const plan = [
  ['1 Samuel 16:1–13', 'What does God look for in a leader?'],
  ['1 Samuel 16:14–23', 'How did David help Saul?'],
  ['1 Samuel 17:1–30', 'What gave David his courage?'],
  ['1 Samuel 18:1–5', 'What does friendship look like here?'],
  ['1 Samuel 24:1–12', 'What choice did David make?'],
  ['2 Samuel 5:1–5', 'How did David’s role change?'],
  ['Psalm 23', 'Which image from the psalm stays with you?']
];
const seed = {
  guest: false, kids: false, day: 3, wifi: true, offline: true,
  done: {1:[true,true], 2:[true,true], 3:[true,false,false]},
  last: {id:'david', version:'adult', time:240},
  downloads: {'david/adult':100, 'noah/kids':100, 'samaritan/adult':64}
};
const key = 'animated-bible-prototype-v1';
let state = structuredClone(seed);
try { Object.assign(state, JSON.parse(localStorage.getItem(key)) || {}); } catch {}
const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
const app = document.querySelector('#app');
let screen, storyId, version, time, playing = false, follow = true, lastScene = -1;
let undo, undoTimer, holdTimer, query = '';
const keys = Object.keys(stories);
const title = (id, mode = 'adult') => stories[id][mode === 'kids' ? 1 : 0];
const duration = (id, mode) => stories[id][mode === 'kids' ? 4 : 3] * 60;
const stamp = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2,'0');
const img = id => '<img src="./assets/' + id + '.webp" alt="">';
const href = (page, id, mode, start) => '#' + [page, id, mode, start].filter(x => x !== undefined).join('/');
const link = (label, url, cls = 'primary') => '<a class="' + cls + '" href="' + url + '">' + label + '</a>';
const button = (label, action, cls = 'primary') => '<button type="button" class="' + cls + '" data-action="' + action + '">' + label + '</button>';
const review = '<span class="chip review">Illustrative review</span>';
const mode = () => state.kids ? 'kids' : 'adult';
const home = () => state.kids ? '#kids' : '#home';
const screenWrap = (body, cls = '') => '<section class="screen ' + cls + '">' + body + '</section>';
const modeSwitch = () => '<div class="seg" aria-label="Audience mode">' +
  ['adult','kids'].map(v => '<button type="button" data-action="mode/' + v + '" aria-pressed="' + (v === mode()) + '">' + (v === 'adult' ? 'Adult' : 'Kids') + '</button>').join('') + '</div>';
const nav = () => '<nav class="nav" aria-label="Main navigation">' +
  [['home','⌂','Home'],['plan','▤','Plans'],['downloads','↓','Downloads']].map(([id, icon, label]) =>
    '<a href="' + (id === 'home' ? home() : '#' + id) + '"' + (screen === id || (id === 'home' && screen === 'kids') ? ' aria-current="page"' : '') + '><span aria-hidden="true">' + icon + '</span>' + label + '</a>').join('') +
  '<a href="#welcome" data-action="profile"><span aria-hidden="true">♙</span>Profile</a></nav>';
const storyCard = (id, audience) => '<a class="story card" href="' + href('story', id, audience) + '">' +
  img(id) + '<div class="meta stack"><strong>' + title(id, audience) + '</strong>' +
  (audience === 'adult' ? '<small>' + stories[id][2] + ' · ' + stories[id][3] + ' min</small><div><span class="chip">Free</span> ' + review + '</div>' : '') +
  '</div></a>';
function results() {
  const search = query.trim().toLowerCase().replaceAll("'", '’');
  if (!search) return [['Old Testament',['noah','jonah','creation','david']],['New Testament',['samaritan']]].map(([group, ids]) =>
    '<section class="stack"><h2>' + group + '</h2><div class="grid adult">' + ids.map(id => storyCard(id,'adult')).join('') + '</div></section>').join('');
  const found = keys.filter(id => stories[id].slice(0,3).join(' ').toLowerCase().includes(search) ||
    stories[id][6].some(scene => (stories[id][2].split(/ \d/)[0] + ' ' + scene[2]).toLowerCase().includes(search)));
  return '<section class="stack"><h2>Search results</h2>' + (found.length ?
    '<div class="grid adult">' + found.map(id => storyCard(id,'adult')).join('') + '</div>' :
    '<p>No stories found. Try a title, person, or Bible reference.</p>') + '</section>';
}
function welcome() {
  return screenWrap('<img class="illustration" src="./assets/welcome.webp" alt=""><div class="stack"><h1 tabindex="-1">Bible stories you can see.</h1><p class="muted">Watch animated Bible stories side by side with the verses they come from.</p><div><span class="chip">Every core story free</span> <span class="chip">No ads</span> <span class="chip">No account needed</span></div></div><div></div><div class="stack">' +
    button('Start watching free as a guest','guest','primary wide') +
    '<p class="notice">Interactive prototype. Playback, downloads, and review status are illustrative.</p></div>', 'welcome tall');
}
function homeScreen() {
  const {id, version: lastVersion, time: lastTime} = state.last;
  return screenWrap('<header class="spread"><div><small>Welcome back, guest</small><h1 tabindex="-1">Stories</h1></div>' + modeSwitch() + '</header>' +
    '<div class="search"><label for="search">Search stories</label><input type="search" id="search" placeholder="Search stories, people, or verses" autocomplete="off"></div>' +
    '<a class="card row continue" href="' + href('player',id,lastVersion,lastTime) + '">' + img(id) + '<div class="grow stack"><small>Continue watching</small><strong>' +
    title(id,lastVersion) + '</strong><progress aria-label="Playback progress" max="' + duration(id,lastVersion) + '" value="' + lastTime + '"></progress><small>' +
    stamp(lastTime) + ' of ' + stamp(duration(id,lastVersion)) + ' · ' + stories[id][2] + '</small></div><span aria-hidden="true">▶</span></a>' +
    '<a class="card streak spread continue" href="#plan"><span><strong>7 Days with David</strong><br><small>Day ' + state.day + ' of 7</small></span><strong>Go</strong></a>' +
    '<div id="results" class="stack" style="gap:14px" aria-live="polite">' + results() + '</div>') + nav();
}
function kidsScreen() {
  return screenWrap('<header class="spread"><h1 tabindex="-1">Story time!</h1>' + modeSwitch() + '</header><p>Pick a story to watch</p><div class="grid">' +
    ['noah','david','jonah','creation'].map(id => storyCard(id,'kids')).join('') +
    '</div><p class="card verse-note"><strong>Today’s verse</strong><br>“Be strong and of a good courage.” <small>Joshua 1:9</small></p>' +
    button('Grown-ups: hold to leave Kids mode','adult-hold','plain hold wide')) + nav();
}
function storyScreen() {
  const story = stories[storyId];
  const downloadKey = storyId + '/' + version;
  const download = state.downloads[downloadKey];
  return '<div class="hero">' + img(storyId) + link('Back to stories',home(),'back') + '</div>' +
    screenWrap('<div class="stack"><h1 tabindex="-1">' + title(storyId,version) + '</h1><p class="muted">' + story[2] + ' · ' + duration(storyId,version)/60 + ' min · <span class="chip">Free</span></p><p>' + story[5] + '</p></div>' +
    '<div class="card review stack"><strong>Illustrative review status</strong><p>This sample badge shows where a scripture review would appear. Review has not been verified.</p></div>' +
    '<section class="stack"><h2>Version</h2><div class="seg">' + ['adult','kids'].map(v => '<button data-action="version/' + v + '" aria-pressed="' + (version === v) + '">' + (v === 'adult' ? 'Adult' : 'Kids') + ' · ' + duration(storyId,v)/60 + ' min</button>').join('') + '</div></section>' +
    '<div class="spread wrap">' + link('▶ Play simulation',href('player',storyId,version,0)) +
    (download !== undefined ? link('View downloads', '#downloads','secondary') : button('Simulate download','download','secondary')) + '</div>' +
    '<p id="download-status" class="notice status" role="status"></p><section class="stack"><h2>Scenes</h2><div class="scene-list">' +
    story[6].map(([name,ref], i) => '<button data-action="scene/' + i + '" class="spread"><span>' + (i + 1) + '. ' + name + '</span><small>' + ref + '</small></button>').join('') + '</div></section>');
}
function playerScreen() {
  return '<div class="hero">' + img(storyId) + link('Back to story',href('story',storyId,version),'back') +
    '<span id="scene-label" class="scene-label"></span></div><div class="transport">' +
    '<label for="position">Simulated playback · accelerated timeline</label><input type="range" id="position" min="0" max="' + duration(storyId,version) + '" step="1" value="' + time + '">' +
    '<div class="spread"><small id="clock"></small>' + button('Play','play','plain') + '</div></div>' +
    screenWrap('<header class="stack"><small>' + title(storyId,version) + '</small><div class="spread"><h1 tabindex="-1">' + stories[storyId][2] +
    '</h1><label class="switch"><input type="checkbox" id="follow"' + (follow ? ' checked' : '') + '>Follow video</label></div><small>King James Version · selected excerpts</small></header>' +
    '<div class="card reader" tabindex="0" aria-label="Scripture excerpts">' + stories[storyId][6].map(([, ,ref, text], i) =>
      '<article class="verse" data-verse="' + i + '"><strong>' + ref + '</strong><p>' + text + '</p></article>').join('') +
    '</div><div>' + review + '</div><p class="notice">Verse highlights follow the simulated timeline. Review status is illustrative.</p>');
}
function downloadsScreen() {
  return screenWrap('<div class="banner"><strong>' + (state.offline ? 'Offline simulation is on.' : 'Online simulation is on.') + '</strong> ' +
    (state.offline ? 'Saved stories can still open in the simulated player.' : 'Queued downloads can now progress.') + '</div>' +
    '<header class="stack"><h1 tabindex="-1">Downloads</h1><p class="notice">Downloads are simulated. No media files are stored.</p></header>' +
    '<div class="card"><div id="download-list">' + downloadRows() + '</div></div>' +
    '<div class="card stack"><label class="switch"><input id="offline" type="checkbox"' + (state.offline ? ' checked' : '') + '> Simulate offline mode</label>' +
    '<label class="switch"><input id="wifi" type="checkbox"' + (state.wifi ? ' checked' : '') + '> Download on Wi-Fi only</label><small>Wi-Fi preference is illustrative.</small></div>' +
    '<div id="undo-region" aria-live="polite">' + (undo ? '<div class="toast spread"><span>“' + title(undo.id,undo.version) + '” removed</span>' + button('Undo','undo','plain') + '</div>' : '') + '</div>') + nav();
}
function downloadRows() {
  const rows = Object.entries(state.downloads);
  return rows.length ? rows.map(([idVersion, percent]) => {
    const [id,v] = idVersion.split('/');
    return '<div class="row download">' + img(id) + '<div class="grow stack"><strong>' + title(id,v) + '</strong><small>' + (v === 'adult' ? 'Adult' : 'Kids') +
      ' · ' + duration(id,v)/60 + ' min · <span data-percent="' + idVersion + '">' + downloadLabel(percent) + '</span></small>' +
      '<progress aria-label="' + title(id,v) + ' simulated download progress" max="100" value="' + percent + '"></progress>' +
      (percent === 100 ? link('Play',href('player',id,v,0),'plain') : '') + '</div>' +
      '<button class="plain" data-action="remove/' + idVersion + '" aria-label="Remove ' + title(id,v) + ' ' + v + ' download">Remove</button></div>';
  }).join('') : '<p>No simulated downloads yet. Add one from any story.</p>';
}
const downloadLabel = p => p === 100 ? 'Saved (simulated)' : (state.offline ? 'Paused offline · ' : 'Downloading · ') + p + '%';
function planScreen() {
  const day = state.day;
  const [ref, prompt] = plan[day - 1];
  const tasks = [['Read ' + ref, '5 min'], ...(day === 3 ? [['Watch “David and Goliath,” scene 3', 'Verses 31–51 · 3 min']] : []), ['Reflect',prompt + ' · 4 min']];
  const completed = state.done[day] || [];
  const watched = day !== 3 || completed[1];
  const count = Object.values(state.done).filter(items => items.every(Boolean)).length;
  return screenWrap('<header class="stack"><small>Reading plan</small><h1 tabindex="-1">7 Days with David</h1></header>' +
    '<div class="card"><div class="spread"><strong>Day ' + day + ' of 7</strong><small>' + count + ' of 7 days complete</small></div><div class="days" aria-label="Choose a day">' +
    plan.map((_,i) => {
      const mark = state.done[i+1];
      return '<button data-action="day/' + (i+1) + '" aria-label="Day ' + (i+1) + '" class="' + (mark && mark.every(Boolean) && mark.length ? 'done' : '') + '" aria-pressed="' + (day === i+1) + '">' + (i+1) + '</button>';
    }).join('') + '</div></div><section class="stack"><h2>Day ' + day + ' · about ' + (day === 3 ? 12 : 9) + ' minutes</h2><div class="card">' +
    tasks.map(([label, sub],i) => '<label class="task"><input type="checkbox" data-task="' + i + '"' + (completed[i] ? ' checked' : '') +
      '><span class="stack"><strong>' + label + '</strong><small>' + sub + '</small></span></label>').join('') + '</div></section>' +
    (!watched ? link('▶ Continue: watch scene 3',href('player','david','adult',320),'primary wide') : '') +
    '<p class="notice">Sample plan and starting progress. Your changes are saved in this browser.</p>') + nav();
}

function render() {
  app.classList.toggle('kids', state.kids);
  const views = {welcome, home:homeScreen, kids:kidsScreen, story:storyScreen, player:playerScreen, downloads:downloadsScreen, plan:planScreen};
  app.innerHTML = views[screen]();
  if (screen === 'player') updatePlayer();
  const search = document.querySelector('#search');
  if (search) search.value = query;
}

function route() {
  const [requested, id, v, start] = location.hash.slice(1).split('/');
  const known = ['welcome','home','kids','story','player','downloads','plan'];
  const validStory = keys.includes(id);
  let next = known.includes(requested) ? requested : state.guest ? (state.kids ? 'kids' : 'home') : 'welcome';
  if (!state.guest) next = 'welcome';
  if (['story','player'].includes(next) && !validStory) next = state.kids ? 'kids' : 'home';
  if (next === 'kids' && !state.kids) next = 'home';
  if (next === 'home' && state.kids) next = 'kids';
  if (screen === 'player') save();
  playing = false;
  follow = true;
  lastScene = -1;
  screen = next;
  storyId = validStory ? id : 'david';
  version = v === 'kids' ? 'kids' : 'adult';
  time = Math.min(duration(storyId,version), Math.max(0, Number(start) || 0));
  render();
  window.scrollTo(0,0);
  app.querySelector('h1').focus({preventScroll:true});
}
function updatePlayer() {
  const total = duration(storyId,version);
  const scene = Math.min(2, Math.floor(time / (total / 3)));
  document.querySelector('#scene-label').textContent = 'Scene ' + (scene + 1) + ' of 3';
  const slider = document.querySelector('#position');
  slider.value = time;
  slider.setAttribute('aria-valuetext',stamp(time) + ' of ' + stamp(total));
  document.querySelector('#clock').textContent = stamp(time) + ' / ' + stamp(total);
  document.querySelector('[data-action=play]').textContent = playing ? 'Pause' : (time === total ? 'Replay' : 'Play');
  for (const verse of document.querySelectorAll('.verse')) {
    const active = follow && Number(verse.dataset.verse) === scene;
    verse.classList.toggle('current',active);
    if (active) {
      verse.setAttribute('aria-current','true');
      if (scene !== lastScene) document.querySelector('.reader').scrollTop = Math.max(0, verse.offsetTop - 12);
    } else verse.removeAttribute('aria-current');
  }
  lastScene = follow ? scene : -1;
}
function record() {
  state.last = {id:storyId, version, time};
  save();
}
function setMode(kids) {
  state.kids = kids;
  save();
  location.hash = home();
}
function rerenderAt(selector) {
  render();
  app.querySelector(selector)?.focus();
}

app.addEventListener('click', e => {
  const control = e.target.closest('[data-action]');
  if (!control) return;
  const [action, arg, variant] = control.dataset.action.split('/');
  switch (action) {
    case 'guest':
      state.guest = true;
      save();
      if (location.hash === home()) route();
      else location.hash = home();
      break;
    case 'mode':
      if (arg === 'adult' && state.kids) showAdultDialog();
      else setMode(arg === 'kids');
      break;
    case 'adult-hold':
      if (state.kids) showAdultDialog();
      break;
    case 'profile':
      e.preventDefault();
      showDialog('Guest profile','Progress is saved in this browser for the prototype.','Close');
      break;
    case 'version':
      location.replace(href('story',storyId,arg));
      break;
    case 'scene':
      location.hash = href('player',storyId,version,Number(arg) * duration(storyId,version) / 3);
      break;
    case 'download': {
      state.downloads[storyId + '/' + version] = 0;
      save();
      rerenderAt('a[href="#downloads"]');
      document.querySelector('#download-status').textContent = state.offline ? 'Queued in simulation. Turn off simulated offline mode in Downloads to start.' : 'Simulated download started.';
      break;
    }
    case 'play':
      if (time >= duration(storyId,version)) time = 0;
      playing = !playing;
      record();
      updatePlayer();
      break;
    case 'remove': {
      const idVersion = arg + '/' + variant;
      undo = {id:arg, version:variant, percent:state.downloads[idVersion]};
      delete state.downloads[idVersion];
      clearTimeout(undoTimer);
      undoTimer = setTimeout(() => {
        undo = undefined;
        const region = document.querySelector('#undo-region');
        if (region?.contains(document.activeElement)) document.querySelector('#offline').focus();
        if (region) region.textContent = '';
      }, 15000);
      save();
      rerenderAt('[data-action=undo]');
      break;
    }
    case 'undo':
      if (!undo) break;
      state.downloads[undo.id + '/' + undo.version] = undo.percent;
      undo = undefined;
      clearTimeout(undoTimer);
      save();
      rerenderAt('#offline');
      break;
    case 'day':
      state.day = Number(arg);
      save();
      rerenderAt('[data-action="day/' + arg + '"]');
      break;
  }
});

function showDialog(heading, message, label, confirm) {
  if (app.querySelector('dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.innerHTML = '<form method="dialog" class="stack"><h2 id="dialog-title">' + heading + '</h2><p>' + message +
    '</p><div class="spread">' + (confirm ? '<button class="secondary" value="cancel">Cancel</button>' : '') +
    '<button class="primary" value="ok">' + label + '</button></div></form>';
  app.append(dialog);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (dialog.returnValue === 'ok') confirm?.();
  });
  dialog.showModal();
}
function showAdultDialog() {
  showDialog('Leave Kids mode?','Confirm to return to Adult mode. This is a prototype grown-up control.','Switch to Adult',() => setMode(false));
}
app.addEventListener('pointerdown', e => {
  if (!e.target.closest('[data-action=adult-hold]') || e.button !== 0) return;
  holdTimer = setTimeout(showAdultDialog, 650);
});
for (const event of ['pointerup','pointercancel','pointerout']) {
  app.addEventListener(event, () => clearTimeout(holdTimer));
}
app.addEventListener('input', e => {
  if (e.target.id === 'search') {
    query = e.target.value;
    document.querySelector('#results').innerHTML = results();
  }
  if (e.target.id === 'position') {
    time = e.target.valueAsNumber;
    if (time === duration(storyId,version)) playing = false;
    record();
    updatePlayer();
  }
});
app.addEventListener('change', e => {
  const input = e.target;
  if (input.id === 'follow') {
    follow = input.checked;
    updatePlayer();
  } else if (['offline','wifi'].includes(input.id)) {
    state[input.id] = input.checked;
    save();
    rerenderAt('#' + input.id);
  } else if (input.dataset.task !== undefined) {
    const i = Number(input.dataset.task);
    const done = state.done[state.day] || Array(state.day === 3 ? 3 : 2).fill(false);
    done[i] = input.checked;
    state.done[state.day] = done;
    save();
    rerenderAt('[data-task="' + i + '"]');
  }
});

setInterval(() => {
  if (screen === 'player' && playing) {
    time = Math.min(duration(storyId,version),time + 4);
    if (time === duration(storyId,version)) playing = false;
    record();
    updatePlayer();
  }
  if (state.offline) return;
  for (const [idVersion, percent] of Object.entries(state.downloads)) {
    if (percent === 100) continue;
    const next = Math.min(100,percent + 8);
    state.downloads[idVersion] = next;
    save();
    if (screen !== 'downloads') continue;
    const label = document.querySelector('[data-percent="' + idVersion + '"]');
    label.textContent = downloadLabel(next);
    label.closest('.grow').querySelector('progress').value = next;
    if (next === 100) {
      const [id,v] = idVersion.split('/');
      label.closest('.grow').insertAdjacentHTML('beforeend',link('Play',href('player',id,v,0),'plain'));
    }
  }
}, 500);

addEventListener('hashchange',route);
route();
