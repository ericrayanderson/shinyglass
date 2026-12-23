import { byId as el, copy, fileLink } from '../studio.js';

function gallery({apps, launchers}) {
  const order = ['weather', 'sales', 'maps', 'health', 'media', 'calendar', 'modeling', 'kitchen-sink'];
  const rank = app => order.includes(app.name) ? order.indexOf(app.name) : order.length;
  apps.sort((a, b) => rank(a) - rank(b));
  let selected, mode, lang, device;
  const scheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const phone = window.matchMedia('(max-width: 620px)').matches;
  const choose = key => document.querySelector('input[name="' + key + '"]:checked').value;
  const version = { plain: 'Original', light: 'Liquid Glass in light mode', dark: 'Liquid Glass in dark mode' };
  const prepare = (name, width, appearance) => lang + '/' + name + '-' + width + '-' + appearance + '.webp';

  function appLink(app) {
    return '?' + new URLSearchParams({app: app.name, lang, device, mode});
  }

  function applyLocation() {
    const params = new URLSearchParams(location.search);
    // pkgdown appends a search query followed by the matched heading.
    const name = params.get('app') || location.hash.replace(/^#app-/, '');
    selected = apps.find(app => app.name === name) || apps[0];
    for (const [key, fallback] of Object.entries({mode:scheme, lang:'r', device:phone ? 'phone' : 'desktop'})) {
      const radios = [...document.getElementsByName(key)];
      (radios.find(radio => radio.value === params.get(key)) || radios.find(radio => radio.value === fallback)).checked = true;
    }
    update();
  }

  function update() {
    lang = choose('lang');
    device = choose('device');
    mode = choose('mode');
    const { name, title, description } = selected;
    const language = lang === 'r' ? 'R' : 'Python';
    const width = device === 'phone' ? 390 : 1280;
    const caption = [title, language, device, version[mode]].join(' · ');
    const shot = el('shot');
    shot.src = prepare(name, width, mode);
    shot.alt = caption;
    shot.width = width;
    shot.height = width === 390 ? 844 : 900;
    el('zoom').dataset.device = device;
    el('view-status').textContent = caption;
    document.title = title + ' · Shiny app gallery · shinyglass';
    el('title').textContent = title;
    el('description').textContent = description;
    const {glass, plain} = launchers[lang];
    el('minus').textContent = plain;
    el('plus').textContent = glass;
    const source = mode === 'plain' ? selected[lang].replace(glass, plain) : selected[lang];
    const file = lang === 'r' ? 'app.R' : 'app.py';
    el('code').textContent = source;
    el('instructions').textContent = 'Save as ' + file + (lang === 'r' ? ' and run in R.' : ' and run in your terminal.');
    el('run').textContent = lang === 'r' ? 'shiny::runApp("app.R")' : 'shiny run app.py';
    el('source-title').textContent = title + ' · ' + file + (mode === 'plain' ? ' · Original' : '');
    el('download').textContent = 'Download ' + file;
    fileLink(el('download'), source, file);
    for (const app of apps) {
      app.link.href = appLink(app);
      const path = prepare(app.name, 1280, mode);
      if (app.thumbnail.getAttribute('src') !== path) app.thumbnail.src = path;
      if (app === selected) app.link.setAttribute('aria-current', 'page');
      else app.link.removeAttribute('aria-current');
    }
  }

  function filter() {
    const words = el('filter').value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const app of apps) {
      const info = [app.name, app.title, app.description].join(' ').toLowerCase().replaceAll('-', ' ');
      const matches = words.every(word => info.includes(word)) || app.name === words.join('-');
      app.link.parentNode.hidden = !matches;
      if (matches) count++;
    }
    el('count').textContent = count + (count === 1 ? ' app' : ' apps');
    el('empty').hidden = count > 0;
  }

  for (const app of apps) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    const thumbnail = document.createElement('img');
    thumbnail.loading = 'lazy';
    thumbnail.alt = '';
    thumbnail.width = 1280;
    thumbnail.height = 900;
    const title = document.createElement('h3');
    title.textContent = app.title;
    const description = document.createElement('p');
    description.textContent = app.description;
    link.append(thumbnail, title, description);
    row.append(link);
    el('grid').append(row);
    app.link = link;
    app.thumbnail = thumbnail;
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      history.pushState(null, '', link.href);
      applyLocation();
      el('title').focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  el('filter').addEventListener('input', filter);
  el('clear').addEventListener('click', () => {
    el('filter').value = '';
    filter();
    el('filter').focus();
  });
  el('total').textContent = apps.length;
  el('feature').addEventListener('change', () => {
    update();
    history.replaceState(null, '', appLink(selected));
  });
  window.addEventListener('popstate', applyLocation);
  el('zoom').addEventListener('click', () => {
    el('large').src = el('shot').src;
    el('large').alt = el('shot').alt;
    el('photo-title').textContent = selected.title;
    el('photo').showModal();
    el('large').parentElement.scrollTo(0, 0);
  });
  el('source').addEventListener('click', () => {
    el('code-dialog').showModal();
    el('code').parentElement.scrollTo(0, 0);
  });
  el('copy').addEventListener('click', () => copy(launchers[lang].glass, 'Copied the new line'));
  el('share').addEventListener('click', () => copy(new URL(appLink(selected), location.href).href, 'Copied gallery link'));
  el('copy-app').addEventListener('click', () => copy(el('code').textContent, 'Copied source', el('code-status')));
  applyLocation();
  filter();
  el('feature').hidden = false;
  el('loading').hidden = true;
  if (location.hash === '#browse') el('browse').scrollIntoView();
}

fetch('starters.json').then(response => {
  if (!response.ok) throw new Error('Starter catalog unavailable');
  return response.json();
}).then(gallery).catch(() => {
  el('loading').textContent = 'The app gallery could not load. Try again or open the starter guide above.';
});
