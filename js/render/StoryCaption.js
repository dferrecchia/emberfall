export class StoryCaption {
  constructor() {
    this.el = null;
  }

  mount(el) {
    this.el = el || null;
    this.clear();
    return Boolean(this.el);
  }

  sync(snapshot) {
    if (!this.el) return;
    const visible = Boolean(snapshot?.visible && snapshot.text);
    this.el.hidden = !visible;
    this.el.textContent = visible ? snapshot.text : '';
    this.el.style.opacity = visible ? String(snapshot.opacity ?? 1) : '0';
  }

  clear() {
    if (!this.el) return;
    this.el.hidden = true;
    this.el.textContent = '';
    this.el.style.opacity = '0';
  }
}
