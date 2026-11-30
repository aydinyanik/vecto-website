(() => {
  const categories = vectoFeatureCategories;

  const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const count = category => category.groups.reduce((sum, group) => sum + group.items.length, 0);
  const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  class FeatureDirectory extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.active = 'tools';
      this.query = '';
      this.group = '';
    }
    connectedCallback() {
      if (this.shadowRoot.childElementCount) return;
      const initial = this.getAttribute('start-category');
      if (categories.some(category => category.id === initial)) this.active = initial;
      this.shadowRoot.innerHTML = `
        <style>
          :host{display:block;scroll-margin-top:96px;color:#17131F;font-family:'Instrument Sans',system-ui,sans-serif}
          *{box-sizing:border-box}button,input,select{font:inherit;color:inherit}button,select{cursor:pointer}
          :focus-visible{outline:3px solid #2E4BFF;outline-offset:4px}
          .search{display:flex;align-items:center;gap:14px;border:2.5px solid #17131F;border-radius:20px;padding:8px 18px;background:#fff;margin:0 5px 36px 0}
          .search svg{flex:none}input{width:100%;min-width:0;border:0;background:none;padding:13px 0;font-size:18px;outline:none}input:focus-visible{outline:none}input::placeholder{color:#6b6275;opacity:1}
          .search:focus-within{background:#E6FFF2}.clear{border:0;background:#F4F0FA;border-radius:99px;padding:8px 12px;font-weight:700}
          .layout{display:grid;grid-template-columns:218px minmax(0,1fr);gap:clamp(24px,4vw,56px);align-items:start}
          nav{position:sticky;top:96px;display:grid;gap:7px}.eyebrow{font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:0 0 14px}
          .category{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;padding:12px 14px;border:2px solid transparent;border-radius:14px;background:transparent;font-size:16px;font-weight:700;transition:transform .2s,background .2s}
          .category:hover{background:#F4F0FA;transform:translateX(3px)}.category[aria-pressed=true]{background:var(--accent);border-color:#17131F}
          .count{font-family:'JetBrains Mono',monospace;font-size:11px;border:1.5px solid #17131F;background:white;border-radius:99px;padding:2px 6px;min-width:27px;text-align:center}
          .mobile{display:none}.lead{border:2.5px solid #17131F;border-radius:22px;background:var(--accent);padding:24px 28px;margin-bottom:26px;position:relative}
          .lead h3{font-family:'Bricolage Grotesque',sans-serif;font-size:clamp(32px,3.3vw,48px);line-height:1.05;letter-spacing:-.035em;margin:0 0 10px;font-weight:800}
          .lead p{font-size:17px;line-height:1.5;margin:0;max-width:48ch}.lead .eyebrow{font-size:11px;margin-bottom:13px}
          .filter{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 26px;font-weight:700;font-size:14px}
          select{max-width:100%;border:2px solid #17131F;border-radius:12px;padding:10px 36px 10px 12px;background:#fff;min-height:44px}
          .group{margin-bottom:34px}.group h4{font-size:12px;font-family:'JetBrains Mono',monospace;letter-spacing:.04em;text-transform:uppercase;margin:0 0 5px;display:flex;align-items:center;gap:10px;line-height:1.6}
          .group h4::before{content:'';width:9px;height:9px;border:1.5px solid #17131F;border-radius:50%;background:var(--accent);flex:none}
          ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:32px}
          li{border-bottom:1px solid #ded7e5;padding:18px 0 20px;break-inside:avoid}
          h5{font-family:'Bricolage Grotesque',sans-serif;font-size:21px;line-height:1.2;font-weight:800;letter-spacing:-.025em;margin:0 0 7px;overflow-wrap:anywhere}
          li p{font-size:15px;line-height:1.55;color:#554c60;margin:0;max-width:40ch}.tag{display:block;font-size:11px;font-weight:700;color:#64556f;margin:0 0 8px}
          .empty{padding:28px;border:2px dashed #a89bb2;border-radius:20px;background:#F4F0FA}.empty p{line-height:1.6;margin:0 0 14px}
          .reset{border:2px solid #17131F;background:#FFE26A;border-radius:99px;font-weight:700;padding:10px 18px}
          .note{font-size:12px;line-height:1.6;color:#6b6275;margin:22px 0 0;max-width:22ch}
          .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
          @media(max-height:900px){nav{position:static}}
          @media(max-width:760px){.layout{grid-template-columns:1fr;gap:22px}nav{display:none}.mobile{display:grid;gap:8px;font-size:13px;font-weight:700;margin-bottom:22px}.mobile select{width:100%}.search{margin-bottom:24px}.lead{padding:22px}.note{max-width:none}}
          @media(max-width:480px){ul{grid-template-columns:1fr}.search{gap:10px;padding:6px 12px}input{font-size:16px}.clear{font-size:12px}h5{font-size:21px}.lead h3{font-size:34px}}
          @media(prefers-reduced-motion:reduce){*{transition:none!important}}
        </style>
        <div class="search" role="search" aria-label="Feature directory">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
          <label class="sr" for="feature-search">Search all features</label>
          <input id="feature-search" type="search" placeholder="Search features… try blur, paint or noise" autocomplete="off" aria-controls="results">
          <button class="clear" type="button" hidden>Clear</button>
        </div>
        <label class="mobile">Browse a category<select id="mobile-category">${categories.map(c => `<option value="${c.id}">${c.name} (${count(c)})</option>`).join('')}</select></label>
        <div class="layout">
          <nav aria-label="Feature categories"><p class="eyebrow">Feature categories</p>${categories.map(c => `<button type="button" class="category" data-category="${c.id}" style="--accent:${c.color}" aria-pressed="false" aria-controls="results"><span>${c.name}</span><span class="count">${count(c)}</span></button>`).join('')}</nav>
          <div><p class="sr" role="status" aria-live="polite" id="status"></p><div id="results"></div></div>
        </div>`;
      this.shadowRoot.querySelector('input').addEventListener('input', e => {
        this.query = e.target.value;
        this.renderResults();
      });
      this.shadowRoot.querySelector('input').addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.query) { e.preventDefault(); this.clearSearch(); }
      });
      this.shadowRoot.querySelector('.clear').addEventListener('click', () => this.clearSearch());
      this.shadowRoot.addEventListener('click', e => {
        const category = e.target.closest('[data-category]');
        if (category) this.selectCategory(category.dataset.category);
        if (e.target.closest('.reset')) this.clearSearch();
      });
      this.shadowRoot.addEventListener('change', e => {
        if (e.target.id === 'mobile-category') this.selectCategory(e.target.value);
        if (e.target.id === 'subgroup') {
          this.group = e.target.value;
          this.renderResults();
          this.shadowRoot.querySelector('#subgroup').focus({ preventScroll: true });
        }
      });
      this.renderResults();
    }
    selectCategory(id) {
      this.active = id;
      this.group = '';
      this.query = '';
      this.shadowRoot.querySelector('input').value = '';
      this.renderResults();
      const results = this.shadowRoot.querySelector('#results');
      const headerHeight = document.querySelector('header')?.getBoundingClientRect().height || 0;
      window.scrollTo({
        top: window.scrollY + results.getBoundingClientRect().top - headerHeight - 20,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
      });
    }
    clearSearch() {
      this.query = '';
      this.shadowRoot.querySelector('input').value = '';
      this.renderResults();
      this.shadowRoot.querySelector('input').focus({ preventScroll: true });
    }
    renderResults() {
      const current = categories.find(c => c.id === this.active);
      const query = normalize(this.query.trim());
      const groups = query ? categories.flatMap(c => c.groups.map(g => ({
        name: `${c.name} / ${g.name}`, color: c.color,
        items: g.items.filter(item => query.split(/\s+/).every(word => normalize(`${item.name} ${item.description} ${c.name} ${g.name}`).includes(word)))
      }))).filter(g => g.items.length) : current.groups.filter(g => !this.group || g.name === this.group).map(g => ({...g, color:current.color}));
      const total = groups.reduce((sum, group) => sum + group.items.length, 0);
      this.shadowRoot.querySelector('.clear').hidden = !this.query;
      this.shadowRoot.querySelectorAll('[data-category]').forEach(button => button.setAttribute('aria-pressed', String(!query && button.dataset.category === this.active)));
      this.shadowRoot.querySelector('#mobile-category').value = this.active;
      this.shadowRoot.querySelector('#status').textContent = `${total} ${query ? 'search results' : 'entries in ' + current.name}`;
      this.shadowRoot.querySelector('#results').innerHTML = `
        <div class="lead" style="--accent:${query ? '#FFE26A' : current.color}">
          <p class="eyebrow">${total} ${query ? 'matches across the directory' : escape(current.tagline)}</p>
          <h3>${query ? 'Found your next move?' : current.name}</h3>
          <p>${query ? `Results for “${escape(this.query.trim())}”` : current.intro}</p>
        </div>
        ${!query && current.id === 'fx' ? `<label class="filter">Explore a family<select id="subgroup"><option value="">All visual FX</option>${current.groups.map(g => `<option ${this.group === g.name ? 'selected' : ''} value="${escape(g.name)}">${escape(g.name)}</option>`).join('')}</select></label>` : ''}
        ${groups.map(g => `<section class="group" style="--accent:${g.color}"><h4>${escape(g.name)}</h4><ul>${g.items.map(item => `<li><h5>${escape(item.name)}</h5><p>${escape(item.description)}</p></li>`).join('')}</ul></section>`).join('')}
        ${!total ? '<div class="empty"><p>No matches this time. Try a shorter name or something you want to do, like “paint”, “color” or “curve”.</p><button type="button" class="reset">Clear search</button></div>' : ''}`;
    }
  }
  customElements.define('vecto-feature-directory', FeatureDirectory);
})();
