/*
 * Door Lock Card for Home Assistant
 * One card, any number of doors. Combines a lock entity with an optional
 * door open/closed sensor. Single file, no build step, no dependencies.
 */
const CARD_VERSION = '1.0.0';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => String(s).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

const STYLE = `
:host{display:block}
ha-card{overflow:hidden;background:var(--ha-card-background,var(--card-background-color,transparent))}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.title{padding:12px 14px 0;font-size:16px;font-weight:700;color:var(--primary-text-color)}
.row{--c:var(--success-color,#2e9e5b)}
.row.warn{--c:var(--warning-color,#f5a524)}
.row.bad{--c:var(--error-color,#e5484d)}
.row.na{--c:var(--disabled-text-color,#9a9da6)}
.bright .row{--c:#22c55e}
.bright .row.warn{--c:#fbbf24}
.bright .row.bad{--c:#ff4d4f}
.bright .row.na{--c:#9a9da6}
.row+.row{border-top:1px solid var(--divider-color)}
.main{display:flex;align-items:center;gap:10px;padding:10px 12px}
.bd{width:40px;height:40px;border-radius:50%;background:var(--c);display:grid;place-items:center;flex:none;cursor:pointer;margin-top:2px;transition:background .3s}
.bd ha-icon{--mdc-icon-size:22px;color:#111;display:inline-flex}
.txt{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;cursor:pointer}
.name{font-size:16px;font-weight:700;line-height:1;margin-top:-1px;color:var(--primary-text-color);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{display:block;margin-top:3px;padding:2px 11px;border-radius:999px;font-size:12px;line-height:1.4;background:color-mix(in srgb,var(--c) 18%,transparent);color:var(--c);transition:background .3s}
.bright .pill{background:var(--c);color:#111;font-weight:600}
.tg{margin-left:auto;flex:none;width:84px;padding:8px 0;border-radius:12px;background:var(--primary-color);color:var(--text-primary-color,#fff);font-weight:500;font-size:13px;text-align:center}
.tg:disabled{opacity:.45;cursor:default}
.err{margin:0 12px 10px;padding:6px 10px;border-radius:10px;font-size:12px;background:color-mix(in srgb,var(--error-color,#e5484d) 16%,transparent);color:var(--error-color,#e5484d);cursor:pointer}
.bright .err{background:#ff4d4f;color:#111;font-weight:600}
.row.pulse .bd{animation:pulse 1.4s ease-in-out infinite}
@keyframes pulse{50%{opacity:.45}}
.empty{padding:16px;color:var(--secondary-text-color);text-align:center}
`;

/** Work out what a door should look like from its lock and door-sensor states. */
function describe(lock, door) {
  const ls = lock ? lock.state : 'unavailable';
  const has = !!door && !['unavailable', 'unknown'].includes(door.state);
  const open = has && door.state === 'on';
  const withDoor = (word) => (has ? `${open ? 'Open' : 'Closed'} (${word})` : word);
  switch (ls) {
    case 'locked':
      return { tone: open ? 'bad' : 'ok', icon: open ? 'mdi:alert-outline' : 'mdi:lock', text: withDoor('Locked'), action: 'unlock', banner: open ? 'Door is open while the lock is engaged. Close it before relying on the lock.' : '' };
    case 'unlocked':
    case 'open':
    case 'opening':
      return { tone: open ? 'bad' : 'warn', icon: open ? 'mdi:door-open' : 'mdi:lock-open-variant', text: withDoor('Unlocked'), action: 'lock', banner: '' };
    case 'locking':
    case 'unlocking':
      return { tone: 'warn', icon: 'mdi:lock-clock', text: `${cap(ls)}…`, action: null, banner: '' };
    case 'jammed':
      return { tone: 'bad', icon: 'mdi:lock-alert', text: 'Jammed', action: 'lock', banner: 'The lock reports a jam. Check the door and bolt.' };
    default:
      return { tone: 'na', icon: 'mdi:lock-question', text: cap(ls), action: null, banner: '' };
  }
}

class DoorLockCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._pending = {};
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
  }

  static getStubConfig(_hass, entities) {
    return { doors: [{ name: 'Door', lock: (entities || []).find((e) => e.startsWith('lock.')) || '' }] };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'title', selector: { text: {} } },
        { name: 'pill_style', selector: { select: { mode: 'dropdown', options: [{ value: 'bright', label: 'Bright' }, { value: 'soft', label: 'Soft' }] } } },
        {
          name: 'doors',
          selector: {
            object: {
              multiple: true,
              label_field: 'name',
              fields: {
                name: { label: 'Name', selector: { text: {} } },
                lock: { label: 'Lock', required: true, selector: { entity: { domain: 'lock' } } },
                door: { label: 'Door sensor', selector: { entity: { domain: 'binary_sensor' } } },
              },
            },
          },
        },
      ],
      computeLabel: (s) => cap(s.name),
    };
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.doors) || !config.doors.length) throw new Error('Specify at least one entry under "doors".');
    config.doors.forEach((d, i) => { if (!d || !d.lock) throw new Error(`doors[${i}] needs a "lock" entity.`); });
    this._config = { pill_style: 'bright', ...config };
    this._render();
  }

  getCardSize() { return this._config ? this._config.doors.length + (this._config.title ? 1 : 0) : 1; }

  _ids() { return this._config.doors.flatMap((d) => [d.lock, d.door]).filter(Boolean); }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    this._config.doors.forEach((d, i) => { if (old && old.states[d.lock] !== hass.states[d.lock]) delete this._pending[i]; });
    if (!old || this._ids().some((id) => old.states[id] !== hass.states[id])) this._render();
  }

  _onClick(e) {
    const t = e.target.closest('[data-more],[data-act]');
    if (!t || !this._hass) return;
    if (t.dataset.more) {
      this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: t.dataset.more }, bubbles: true, composed: true }));
      return;
    }
    const i = Number(t.dataset.i);
    const door = this._config.doors[i];
    this._hass.callService('lock', t.dataset.act, { entity_id: door.lock });
    this._pending[i] = true;
    this._render();
    setTimeout(() => { if (this._pending[i]) { delete this._pending[i]; this._render(); } }, 10000);
  }

  _render() {
    const c = this._config;
    if (!c || !this._hass) return;
    const rows = c.doors.map((d, i) => {
      const lock = this._hass.states[d.lock];
      const door = d.door ? this._hass.states[d.door] : undefined;
      const info = describe(lock, door);
      const name = d.name || lock?.attributes?.friendly_name || d.lock;
      const disabled = !info.action || this._pending[i];
      const label = info.action ? cap(info.action) : '…';
      const pulse = info.tone === 'bad' && info.banner;
      return `<div class="row ${info.tone} ${pulse ? 'pulse' : ''}">
        <div class="main">
          <div class="bd" data-more="${esc(d.lock)}"><ha-icon icon="${info.icon}"></ha-icon></div>
          <div class="txt" data-more="${esc(d.lock)}"><div class="name">${esc(name)}</div><div class="pill">${esc(info.text)}</div></div>
          <button class="tg" data-i="${i}" data-act="${info.action || ''}" ${disabled ? 'disabled' : ''}>${label}</button>
        </div>
        ${info.banner ? `<div class="err" data-more="${esc(d.door || d.lock)}">${esc(info.banner)}</div>` : ''}
      </div>`;
    });
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card class="${c.pill_style === 'soft' ? '' : 'bright'}">${c.title ? `<div class="title">${esc(c.title)}</div>` : ''}${rows.join('')}</ha-card>`;
  }
}

if (!customElements.get('multidoor-lock-card')) customElements.define('multidoor-lock-card', DoorLockCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'multidoor-lock-card',
  name: 'Multidoor Lock Card',
  description: 'Lock and door-sensor status for one or more doors in a single card.',
  preview: true,
});

console.info(`%c multidoor-lock-card %c ${CARD_VERSION}`, 'color:white;background:blue;font-weight:700', 'color:blue;background:white;font-weight:700');
