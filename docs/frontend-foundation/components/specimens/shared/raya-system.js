/* Raya component system: shared behaviour for every specimen (unification pass, 7 Dec 2026).
   Tooltip arrows (USER-RULES 21): every floating tooltip points at its trigger. The specimens position
   their own tooltips; this only reads where the tooltip landed relative to the last hovered or focused
   control and sets data-arrow plus --rs-arrow-x on it. No motion is added here. */
(function () {
  var anchor = null;
  function remember(e) {
    var t = e.target;
    if (!(t instanceof Element) || t.closest('.tip, #tip')) return;
    var a = t.closest('button, a, [role], [data-tip], [tabindex], .kbd, .chip, .prv, .ptag, .prov, .has-tip');
    if (a) anchor = a;
  }
  document.addEventListener('pointerover', remember, true);
  document.addEventListener('focusin', remember, true);
  function findAnchor(tip, fixed) {
    if (!fixed) {
      var sib = tip.previousElementSibling || tip.nextElementSibling;
      if (sib && !sib.matches('.tip, #tip')) return sib;
      return tip.parentElement;
    }
    if (anchor && anchor.isConnected && anchor.offsetParent !== null) return anchor;
    var label = (tip.textContent || '').trim().split(/\s{2,}|\n/)[0];
    var all = document.querySelectorAll('[data-tip]');
    for (var i = 0; i < all.length; i++) {
      var d = all[i].getAttribute('data-tip');
      if (d && label.indexOf(d) === 0 && all[i].offsetParent !== null) return all[i];
    }
    return null;
  }
  function place(tip) {
    var cs = getComputedStyle(tip);
    if (tip.hidden || cs.display === 'none') return;
    var a = findAnchor(tip, cs.position === 'fixed');
    if (!a) { tip.dataset.arrow = 'none'; return; }
    var r = tip.getBoundingClientRect(), b = a.getBoundingClientRect();
    if (!r.width) return;
    if (a === tip.parentElement && cs.position !== 'fixed') return;   /* absolute inside its anchor: CSS decides */
    var side = 'none';
    if (r.bottom <= b.top + 3) side = 'down';
    else if (r.top >= b.bottom - 3) side = 'up';
    else if (r.right <= b.left + 3) side = 'right';
    else if (r.left >= b.right - 3) side = 'left';
    if (tip.dataset.arrow !== side) tip.dataset.arrow = side;
    var x = b.left + b.width / 2 - r.left;
    var v = Math.round(Math.max(10, Math.min(r.width - 10, x))) + 'px';
    if (tip.style.getPropertyValue('--rs-arrow-x') !== v) tip.style.setProperty('--rs-arrow-x', v);
  }
  function watch() {
    document.querySelectorAll('.tip, #tip').forEach(function (tip) {
      if (tip.__rsWatched) return; tip.__rsWatched = true;
      new MutationObserver(function () { requestAnimationFrame(function () { place(tip); }); })
        .observe(tip, { attributes: true, attributeFilter: ['style', 'class', 'hidden'], childList: true });
      requestAnimationFrame(function () { place(tip); });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
  new MutationObserver(watch).observe(document.documentElement, { childList: true, subtree: true });
})();

/* Card footer secondaries (USER-RULES 1 and 37): a dismissal is a link, any other footer action is a
   neutral tonal button. Classified by label so the specimens' own markup stays untouched. */
(function () {
  var FOOT = '.cf, .cfoot, .c-foot, .sh-foot, .sc-foot, .cc-foot, .bf, .card-foot, .pop-foot';
  var DISMISS = /^(discard|dismiss|not now|reject|skip|cancel|see plans|bring back|decline|keep editing)\b/i;
  function classify() {
    document.querySelectorAll(FOOT).forEach(function (f) {
      f.querySelectorAll('.btn.ghost, .btn.v-ghost').forEach(function (b) {
        var label = (b.textContent || '').trim();
        if (!label) return;                                   /* icon-only stays a ghost icon button */
        b.classList.toggle('rs-link', DISMISS.test(label));
        b.classList.toggle('rs-tonal-n', !DISMISS.test(label));
      });
    });
  }
  var queued = false;
  function soon() { if (queued) return; queued = true; requestAnimationFrame(function () { queued = false; classify(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', classify); else classify();
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();


/* Named people share one tint by normalized name, independent of avatar size or surface. */
(function () {
  const userGlyph = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 2c-4.2 0-8 2.3-8 5.1V21h16v-1.9c0-2.8-3.8-5.1-8-5.1Z"/></svg>';
  function renderPeople() {
    for (const avatar of document.querySelectorAll('[data-avatar]:not([data-avatar-ready])')) {
      const name = avatar.dataset.avatar.trim().normalize('NFKC');
      const initials = name.split(/\s+/).slice(0, 2).map(part => [...part][0]).join('').toUpperCase();
      let hash = 0;
      for (const char of name.toLocaleLowerCase('en-IN')) hash = (Math.imul(hash, 31) + char.codePointAt(0)) >>> 0;
      avatar.dataset.avatarReady = '';
      avatar.dataset.tint = String(hash % 8 + 1);
      if (!name) avatar.innerHTML = userGlyph;
      else {
        const photo = avatar.querySelector('img');
        if (!photo) avatar.textContent = initials;
        else photo.decode().then(() => photo.classList.add('ok'), () => photo.remove());
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renderPeople);
  else renderPeople();
  new MutationObserver(renderPeople).observe(document.documentElement, {childList: true, subtree: true});
})();


/* The workshop uses filled silhouettes for shared informative glyphs. */
(function () {
  const shapes = {
    briefcase: 'M9 3h6a2 2 0 0 1 2 2v2h2a3 3 0 0 1 3 3v1a18 18 0 0 1-9 2.4V12h-2v1.4A18 18 0 0 1 2 11v-1a3 3 0 0 1 3-3h2V5a2 2 0 0 1 2-2Zm0 4h6V5H9v2Zm-7 6.3a20 20 0 0 0 9 2.1V17h2v-1.6a20 20 0 0 0 9-2.1V18a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-4.7Z',
    building: 'M5 2h14a2 2 0 0 1 2 2v16h1v2h-8v-4h-4v4H2v-2h1V4a2 2 0 0 1 2-2Zm2 5v2h3V7H7Zm7 0v2h3V7h-3Zm-7 5v2h3v-2H7Zm7 0v2h3v-2h-3Z',
    calendar: 'M6 2h2v3h8V2h2v3h1a3 3 0 0 1 3 3v1H2V8a3 3 0 0 1 3-3h1V2ZM2 11h20v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-8Zm5 4v2h2v-2H7Zm4 0v2h2v-2h-2Zm4 0v2h2v-2h-2Z',
    chart: 'M3 3h2v16h16v2H3V3Zm4 8h3v6H7v-6Zm5-5h3v11h-3V6Zm5 2h3v9h-3V8Z',
    doc: 'M6 2h8l5 5v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Zm8 2v4h4l-4-4ZM7 11v2h9v-2H7Zm0 4v2h9v-2H7Z',
    dollar: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 4v1a3 3 0 0 0 0 6h2a1 1 0 1 1 0 2H8v2h3v1h2v-1a3 3 0 0 0 0-6h-2a1 1 0 1 1 0-2h5V7h-3V6h-2Z',
    sms: 'M5 4h14a3 3 0 0 1 3 3v1l-9 5a2 2 0 0 1-2 0L2 8V7a3 3 0 0 1 3-3Zm17 6v7a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3v-7l8 4.5a4 4 0 0 0 4 0l8-4.5Z',
  };
  const aliases = {'calendar-1':'calendar', 'document-text':'doc', document:'doc', 'status-up':'chart', 'money-2':'dollar'};
  function refineTiles() {
    const icons = document.querySelectorAll('.ch-ic svg, .c-head .tile svg, .sc-tile svg, .sh-icon svg, .ch-tile svg, .cc-tile svg, .ch .tile svg, .dlg-head .sh-icon svg');
    for (const svg of icons) {
      if (svg.hasAttribute('data-workshop-solid') || svg.closest('button,.face,.tg,.logo')) continue;
      const use = svg.querySelector('use');
      const glyph = (svg.dataset.glyph || svg.dataset.name || use?.getAttribute('href')?.slice(3) || '').replace(/-(?:bulk|bold)$/, '');
      const shape = shapes[glyph] || shapes[aliases[glyph]];
      if (!shape) continue;
      svg.dataset.workshopSolid = '';
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.innerHTML = `<path d="${shape}" fill="currentColor" fill-rule="evenodd" stroke="none"/>`;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refineTiles);
  else refineTiles();
  new MutationObserver(refineTiles).observe(document.documentElement, {childList: true, subtree: true});
})();


/* Truncated feed text exposes its full label when the displayed width actually clips it. */
(function () {
  const targets = '.cc-title > .cc-open, .row-t .tt, .row-m > span:not(.sep)';
  let queued = false;
  function update() {
    queued = false;
    for (const el of document.querySelectorAll(targets)) {
      if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).textOverflow === 'ellipsis') {
        if (!el.hasAttribute('title')) {
          el.title = el.textContent.trim();
          el.dataset.overflowTitle = '';
        }
      } else if (el.hasAttribute('data-overflow-title')) {
        el.removeAttribute('title');
        delete el.dataset.overflowTitle;
      }
    }
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  }
  if (document.documentElement.dataset.spec !== 'c7') return;
  window.addEventListener('resize', schedule);
  document.fonts.ready.then(schedule);
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
})();

/* Keep categorical states with their heading and secondary facts on the line below. */
(function () {
  const slots = {
    c1: ['.card .ch', '.ch-t', ':scope > .chipsw'],
    c2: ['.card .c-head', '.card-identity', ':scope > .stat-slot'],
    c4: ['[data-proposal] .sh-head', '.sh-title', ':scope > .chip'],
    c5: ['.card .ch', '.ch-tt', ':scope > .ch-st'],
    c6: ['#chg .ch', '.card-identity', ':scope > .ch-tools .chip'],
    c7: ['.cc .cc-head', '.cc-id', ':scope > .cc-end .chipslot:has(.chip)'],
    c8: ['.card .ch', '.ch-t', ':scope > .ch-r .ast'],
  };
  const cluster = document.documentElement.dataset.spec;
  const current = slots[cluster];
  const footers = '.cf,.c-foot,.cfoot,.sc-foot,.cc-foot,.sh-foot';
  function groupStatuses() {
    if (!current) return;
    const [headers, identitySelector, statusSelector] = current;
    for (const header of document.querySelectorAll(headers)) {
      const identity = header.querySelector(identitySelector);
      const status = header.querySelector(statusSelector);
      const title = identity?.querySelector(':scope > h3,:scope > b,:scope > .ch-title,:scope > .ch-t');
      if (!title || !status) continue;
      const line = document.createElement('div');
      line.className = 'card-title-line';
      title.before(line);
      line.append(title, status);
    }
  }
  function tagCounts() {
    for (const footer of document.querySelectorAll(footers)) {
      for (const button of footer.querySelectorAll('button')) {
        const label = button.textContent.trim();
        if (!/^(?:apply|approve(?: all| and send)?|retry|send|undo|reject)\b/i.test(label)) continue;
        const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
        const candidates = [];
        while (walker.nextNode()) candidates.push(walker.currentNode);
        for (const node of candidates) {
          if (node.parentElement.closest('.cta-tag,.kbd,kbd,svg')) continue;
          const text = node.textContent;
          const amount = text.match(/^(.*?)([0-9]+s?)\s*$/);
          if (!amount) continue;
          if (amount[1].trim() && !/\s$/.test(amount[1])) continue;
          const tag = document.createElement('span');
          tag.className = 'cta-tag';
          tag.textContent = amount[2];
          node.after(tag);
          node.textContent = amount[1] || ' ';
        }
      }
    }
  }
  function refineHeaders() {
    groupStatuses();
    tagCounts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refineHeaders);
  else refineHeaders();
  new MutationObserver(refineHeaders).observe(document.documentElement, {childList: true, subtree: true, characterData: true});
})();
