// Minimal DOM stand-in used only for tests. Supports exactly the element
// features app.js touches (id/tag lookups, textContent/innerHTML,
// classList, select.add, and a tiny flat-tag innerHTML parser for the
// skipped-cards history rows). Not a general-purpose DOM.

class ClassList {
  constructor() { this.set = new Set(); }
  add(c) { this.set.add(c); }
  remove(c) { this.set.delete(c); }
  contains(c) { return this.set.has(c); }
}

export class Element {
  constructor(tag) {
    this.tagName = (tag || 'div').toLowerCase();
    this._html = '';
    this._text = '';
    this.classList = new ClassList();
    this.attributes = {};
    this.children = [];
    this.options = [];
    this.onclick = null;
    this.onchange = null;
    this.hidden = false;
    this.value = '';
    this.title = '';
    this.offsetWidth = 0;
  }
  set innerHTML(html) {
    this._html = html;
    this.children = parseFlatHtml(html);
  }
  get innerHTML() { return this._html; }
  set textContent(text) {
    this._text = text;
    this._html = '';
    this.children = [];
  }
  get textContent() { return this._text; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return this.attributes[name]; }
  add(option) { this.options.push(option); }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; this._html = ''; this._text = ''; }
  querySelector(selector) {
    const tag = selector.replace('#', '').replace('.', '').toLowerCase();
    return this.children.find(child => child.tagName === tag) || null;
  }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

// Parses the single flat template app.js builds for history rows, e.g.
// '<small></small><p></p><button>Play this card</button>'.
function parseFlatHtml(html) {
  const children = [];
  const re = /<(\w+)[^>]*>([\s\S]*?)<\/\1>/g;
  let match;
  while ((match = re.exec(html))) {
    const el = new Element(match[1]);
    el.textContent = match[2];
    children.push(el);
  }
  return children;
}

export function createDocument() {
  const byId = new Map();
  const byTag = new Map();
  const ensure = (selector) => {
    if (selector.startsWith('#')) {
      const id = selector.slice(1);
      if (!byId.has(id)) byId.set(id, new Element('div'));
      return byId.get(id);
    }
    const tag = selector.toLowerCase();
    if (!byTag.has(tag)) byTag.set(tag, new Element(tag));
    return byTag.get(tag);
  };
  return {
    querySelector(selector) { return ensure(selector); },
    createElement(tag) { return new Element(tag); },
    _byId: byId,
  };
}

export function createLocalStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
    clear() { data.clear(); },
    get _data() { return data; },
  };
}
