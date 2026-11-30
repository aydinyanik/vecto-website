// Browser hints select a desktop download; they never determine installer compatibility.
export function detectPlatform({ platform = '', userAgent = '', maxTouchPoints = 0 } = {}) {
  if (/android|iphone|ipad|ipod|cros/i.test(userAgent) || (/mac/i.test(platform) && maxTouchPoints > 1)) return '';
  if (/win/i.test(platform)) return 'windows';
  if (/mac/i.test(platform)) return 'macos';
  if (/linux/i.test(platform)) return 'linux';
  if (/windows/i.test(userAgent)) return 'windows';
  if (/macintosh|mac os x/i.test(userAgent)) return 'macos';
  if (/linux/i.test(userAgent) && !/cros/i.test(userAgent)) return 'linux';
  return '';
}
const names = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };
const shapes = {
  windows: '<path fill="currentColor" d="M2 4.5 11 3.3v8.2H2zm10-1.4L22 1.7v9.8H12zM2 12.5h9v8.2l-9-1.2zm10 0h10v9.8l-10-1.4z"/>',
  macos: '<path fill="currentColor" d="M17.1 12.3c0-2 1.6-3 1.7-3.1-1-1.5-2.5-1.7-3.1-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.8-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.8 1.1 9 .8 1.1 1.6 2.3 2.7 2.2 1.1 0 1.5-.7 2.8-.7 1.3 0 1.7.7 2.8.7 1.2 0 1.9-1 2.6-2.1.9-1.2 1.3-2.5 1.3-2.6-.1 0-2.2-.9-2.2-3.9zM15 5.9c.6-.8 1.1-1.8 1-2.9-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.8-1 2.8 1.1.1 2.2-.6 2.9-1.4z"/>',
  linux: '<path fill="currentColor" d="M8 8c-1-6 9-6 8 0 0 3 3 5 3 9 0 3-3 4-7 4s-7-1-7-4c0-4 3-6 3-9z"/><ellipse cx="12" cy="15" rx="4.2" ry="5.2" fill="white"/><ellipse cx="10.3" cy="7.6" rx="1.4" ry="1.8" fill="white"/><ellipse cx="13.7" cy="7.6" rx="1.4" ry="1.8" fill="white"/><circle cx="10.6" cy="7.8" r=".6"/><circle cx="13.4" cy="7.8" r=".6"/><path d="m9.5 9.5 2.5-1 2.5 1-2.5 2zM4 19l4-1 2 3-6 1zm16 0-4-1-2 3 6 1z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/>',
  unknown: '<rect x="3" y="3" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 16v5m-5 0h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
};
if (typeof window !== 'undefined') {
  const detected = detectPlatform({ platform: navigator.userAgentData?.platform || navigator.platform, userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints });
  let selected = detected;
  const listeners = new Set();
  class PlatformIcon extends HTMLElement {
    connectedCallback() {
      this.update = () => {
        const platform = this.getAttribute('platform') || selected;
        const label = names[platform] ? `for ${names[platform]}` : 'Choose an operating system';
        const size = this.hasAttribute('compact') ? 18 : 25;
        (this.shadowRoot || this.attachShadow({ mode: 'open' })).innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" role="img" aria-label="${label}" style="display:block"><title>${label}</title>${shapes[platform] || shapes.unknown}</svg>`;
        this.style.display = 'inline-flex';
      };
      listeners.add(this.update);
      this.update();
    }
    disconnectedCallback() { listeners.delete(this.update); }
  }
  class PlatformSelect extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      this.attachShadow({mode: 'open'}).innerHTML = `<style>:host{display:block;font:inherit;color:inherit}label{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;font-weight:700}select{font:inherit;color:inherit;background:#fff;border:2.5px solid #17131F;border-radius:999px;padding:10px 38px 10px 16px;cursor:pointer;min-height:44px}select:focus-visible{outline:3px solid #17131F;outline-offset:4px}p{font-size:14px;line-height:1.5;margin:12px 0 0}</style><label>Operating system<select aria-label="Download operating system" title="Choose the operating system you want to download Vecto for"><option value="">Choose an OS</option>${Object.entries(names).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label><p>${detected ? `${names[detected]} detected. You can choose a different operating system.` : 'Choose Windows, macOS or Linux for your desktop computer.'}</p>`;
      const select = this.shadowRoot.querySelector('select');
      select.value = selected;
      select.addEventListener('change', () => { selected = select.value; listeners.forEach(update => update()); });
    }
  }
  customElements.define('download-platform-icon', PlatformIcon);
  customElements.define('download-platform-select', PlatformSelect);
}
