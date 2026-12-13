/* =====================================================================
   kit.js: the chat bubble. Handles typing out lines, buttons and
   text input. It doesn't know the story; game.js tells it what to say.

   Kit.say(lines, options) returns a Promise:
     - resolves when all lines are typed (no options), or
     - resolves with the chosen value   (options.choices = [{label, value}]), or
     - resolves with the typed string   (options.input = {placeholder})
   Calls queue up, so lines never overlap.
   ===================================================================== */

const Kit = {
  el: null, log: null, actions: null,
  fill: (t) => t,          // replaced by game.js to fill {name}, {time}...
  queue: Promise.resolve(),
  typingSpeed: 22,         // ms per character
  linePause: 650,          // ms between lines
  _skip: false,

  init(opts) {
    this.el = document.getElementById("kit");
    this.log = document.getElementById("kit-log");
    this.actions = document.getElementById("kit-actions");
    if (opts && opts.fill) this.fill = opts.fill;

    document.getElementById("kit-toggle").addEventListener("click", () => (this.el.classList.contains("collapsed") ? this.open() : this.close()));
    document.getElementById("kit-close").addEventListener("click", () => this.close());
    document.getElementById("kit-hint").addEventListener("click", () => opts && opts.onHint && opts.onHint());
    // Clicking the log finishes the line being typed.
    this.log.addEventListener("click", () => { this._skip = true; });
  },

  open()  { this.el.classList.remove("collapsed"); },
  close() { if (!document.body.classList.contains("kit-focus")) this.el.classList.add("collapsed"); },
  setSub(text) { document.getElementById("kit-sub").textContent = text; },

  /** Center-stage mode for the finale. */
  focus(on) {
    document.body.classList.toggle("kit-focus", on);
    if (on) this.open();
  },

  clear() { this.log.innerHTML = ""; this.actions.innerHTML = ""; },

  say(lines, options) {
    const run = () => this._say(Array.isArray(lines) ? lines : [lines], options || {});
    this.queue = this.queue.then(run, run);
    return this.queue;
  },

  async _say(lines, options) {
    this.open();
    for (const raw of lines) {
      await this._typeLine(this.fill(raw, options.extra));
      await this._wait(this.linePause);
    }
    if (options.choices) return this._choose(options.choices);
    if (options.input) return this._input(options.input);
    return null;
  },

  _typeLine(text) {
    return new Promise((resolve) => {
      const bubble = document.createElement("div");
      bubble.className = "kit-msg";
      this.log.appendChild(bubble);
      this._skip = false;
      let i = 0;
      const tick = () => {
        if (this._skip) i = text.length; else i++;
        bubble.textContent = text.slice(0, i);
        this.log.scrollTop = this.log.scrollHeight;
        if (i >= text.length) return resolve();
        setTimeout(tick, this.typingSpeed);
      };
      tick();
    });
  },

  _choose(choices) {
    return new Promise((resolve) => {
      this.actions.innerHTML = "";
      choices.forEach((c) => {
        const b = document.createElement("button");
        b.className = "kit-btn";
        b.textContent = this.fill(c.label);
        b.addEventListener("click", () => {
          this.actions.innerHTML = "";
          this._echo(b.textContent);
          resolve(c.value);
        });
        this.actions.appendChild(b);
      });
    });
  },

  _input(cfg) {
    return new Promise((resolve) => {
      this.actions.innerHTML = "";
      const form = document.createElement("form");
      form.className = "kit-form";
      const input = document.createElement("input");
      input.type = "text";
      input.placeholder = cfg.placeholder || "";
      input.maxLength = 60;
      const go = document.createElement("button");
      go.className = "kit-btn";
      go.textContent = cfg.button || "Send";
      form.append(input, go);
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val) return;
        this.actions.innerHTML = "";
        this._echo(val);
        resolve(val);
      });
      this.actions.appendChild(form);
      setTimeout(() => input.focus(), 50);
    });
  },

  /** Show what the player chose/typed in the log. */
  _echo(text) {
    const mine = document.createElement("div");
    mine.className = "kit-msg mine";
    mine.textContent = text;
    this.log.appendChild(mine);
    this.log.scrollTop = this.log.scrollHeight;
  },

  _wait(ms) { return new Promise((r) => setTimeout(r, ms)); },
};
