// Tutorials overview: renders the catalog by track, with search and track filters.

(() => {
  const tracks = window.TUTORIAL_TRACKS;
  const tutorials = window.TUTORIALS;
  const list = document.getElementById('tracks');
  const filters = document.getElementById('filters');
  const search = document.getElementById('tutorial-search');
  const clear = document.getElementById('clear');
  const onlyLive = document.getElementById('only-live');
  const statusLine = document.getElementById('search-status');
  const empty = document.getElementById('empty');

  let activeTrack = 'all';

  // Numbering follows the catalog order, so it matches the tutorial pages.
  tutorials.forEach((tutorial, index) => {
    tutorial.number = String(index + 1).padStart(2, '0');
  });

  function chip(id, label, accent) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'track-chip';
    button.dataset.track = id;
    button.style.setProperty('--accent', accent);
    button.textContent = label;
    button.addEventListener('click', () => {
      activeTrack = id;
      render();
    });
    return button;
  }

  filters.appendChild(chip('all', 'All', '#fff'));
  tracks.forEach((track) => filters.appendChild(chip(track.id, track.title, track.accent)));

  function card(tutorial, accent) {
    const live = Boolean(tutorial.href);
    const element = document.createElement(live ? 'a' : 'div');
    element.className = 'tut-card' + (live ? ' live' : '');
    element.style.setProperty('--accent', accent);
    if (live) {
      element.href = tutorial.href;
    }
    const time = tutorial.minutes ? tutorial.minutes + ' min' : 'Coming soon';
    element.innerHTML =
      '<span class="tut-num"></span>' +
      '<h3></h3>' +
      '<p></p>' +
      '<span class="tut-meta"><span class="tut-level"></span><span class="tut-time"></span></span>';
    element.querySelector('.tut-num').textContent = tutorial.number;
    element.querySelector('h3').textContent = tutorial.title + (live ? ' →' : '');
    element.querySelector('p').textContent = tutorial.text;
    element.querySelector('.tut-level').textContent = tutorial.level;
    const timeLabel = element.querySelector('.tut-time');
    timeLabel.textContent = time;
    timeLabel.classList.toggle('soon', !live);
    return element;
  }

  function matches(tutorial, query) {
    if (onlyLive.checked && !tutorial.href) {
      return false;
    }
    if (activeTrack !== 'all' && tutorial.track !== activeTrack) {
      return false;
    }
    if (!query) {
      return true;
    }
    const track = tracks.find((t) => t.id === tutorial.track);
    const haystack = (tutorial.title + ' ' + tutorial.text + ' ' + track.title + ' ' + tutorial.level).toLowerCase();
    return query.split(/\s+/).every((word) => haystack.includes(word));
  }

  function render() {
    const query = search.value.trim().toLowerCase();
    clear.hidden = !query;
    filters.querySelectorAll('.track-chip').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.track === activeTrack));
    });

    list.innerHTML = '';
    let shown = 0;
    for (const track of tracks) {
      const items = tutorials.filter((tutorial) => tutorial.track === track.id && matches(tutorial, query));
      if (!items.length) {
        continue;
      }
      shown += items.length;
      const section = document.createElement('section');
      section.className = 'track';
      section.style.setProperty('--accent', track.accent);
      section.innerHTML = '<div class="track-head"><h2></h2><p></p></div><div class="tut-grid"></div>';
      section.querySelector('h2').textContent = track.title;
      section.querySelector('p').textContent = track.blurb;
      const grid = section.querySelector('.tut-grid');
      items.forEach((tutorial) => grid.appendChild(card(tutorial, track.accent)));
      list.appendChild(section);
    }
    empty.hidden = shown > 0;
    statusLine.textContent = shown + (shown === 1 ? ' tutorial' : ' tutorials') + ' shown';
  }

  search.addEventListener('input', render);
  onlyLive.addEventListener('change', render);
  clear.addEventListener('click', () => {
    search.value = '';
    search.focus();
    render();
  });
  document.querySelector('.search').addEventListener('submit', (event) => event.preventDefault());

  const live = tutorials.filter((t) => t.href).length;
  document.getElementById('live-count').textContent = live + ' of ' + tutorials.length + ' available';

  render();
})();
