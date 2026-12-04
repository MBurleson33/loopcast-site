// "What people say" on the home page.
// Real quotes only: add one to QUOTES below after the person has said it's OK to share.
//   { quote: 'What they said.', name: 'Their name', role: 'Role, Organization' }
// While the list is empty the section only shows the "Share your experience" invitation.
(() => {
  const QUOTES = [
  ];

  const sec = document.getElementById('words');
  if (!sec) return;
  const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const list = sec.querySelector('.quotes');
  if (QUOTES.length) {
    sec.classList.add('has');
    list.innerHTML = QUOTES.map(q => `<figure class="quote"><blockquote>“${esc(q.quote)}”</blockquote><figcaption><b>${esc(q.name)}</b>${q.role ? `<span>${esc(q.role)}</span>` : ''}</figcaption></figure>`).join('');
    list.hidden = false;
  }

  // The share form: a LoopCast-styled dialog. Messages are emailed to hello@loopcast.space;
  // nothing appears on the site until it's added to QUOTES above.
  const ENDPOINT_POST = 'https://formsubmit.co/hello@loopcast.space';
  const count = name => { try { window.goatcounter && window.goatcounter.count({ path: name, title: name, event: true }); } catch {} };

  function open() {
    const wrap = document.createElement('div');
    wrap.className = 'lc-modal';
    wrap.innerHTML = `
      <div class="lc-box share" role="dialog" aria-modal="true" aria-labelledby="shT">
        <p class="lc-k">Share your experience</p>
        <h2 id="shT">How did LoopCast work for you?</h2>
        <p>A sentence or two is plenty. We read every one.</p>
        <form novalidate>
          <label for="shMsg">What you used it for, and how it went</label>
          <textarea id="shMsg" name="message" rows="4" required maxlength="1200" placeholder="We ran our walk-in slides at a 300-person conference…"></textarea>
          <div class="sh-two">
            <div><label for="shName">Your name</label><input id="shName" name="name" required maxlength="80" autocomplete="name"></div>
            <div><label for="shRole">Role and organization <small>(optional)</small></label><input id="shRole" name="role" maxlength="120" placeholder="Media director, First Church"></div>
          </div>
          <label for="shEmail">Email <small>(optional, never shown)</small></label>
          <input id="shEmail" name="email" type="email" maxlength="120" autocomplete="email">
          <label for="shPhoto">A photo of LoopCast in action <small>(optional, up to 5 MB)</small></label>
          <input id="shPhoto" name="attachment" type="file" accept="image/*" class="sh-file">
          <label class="sh-ok"><input type="checkbox" name="ok_to_share" value="yes" checked> It’s OK to show my words and name on loopcast.space</label>
          <input type="text" name="_honey" class="sr" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="sh-err" role="alert" hidden></p>
          <div class="lc-act"><button type="button" class="btn ghost sm sh-no">Cancel</button><button type="submit" class="btn solid sm">Send</button></div>
        </form>
        <div class="sh-done" hidden><h2>Thank you!</h2><p>Your note is on its way. If you said it’s OK to share, it may show up on the site soon.</p><div class="lc-act"><button type="button" class="btn solid sm sh-no">Close</button></div></div>
      </div>`;
    const form = wrap.querySelector('form'), err = wrap.querySelector('.sh-err'), send = form.querySelector('[type=submit]');
    const close = () => { wrap.remove(); document.removeEventListener('keydown', esc2); btn.focus(); };
    const esc2 = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc2);
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('.sh-no')) close(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(form);
      const msg = (f.get('message') || '').trim(), name = (f.get('name') || '').trim();
      if (!msg || !name) { err.textContent = !msg ? 'Write a sentence or two first.' : 'Add your name, please.'; err.hidden = false; (msg ? form.name : form.message).focus(); return; }
      const email = (f.get('email') || '').trim();
      if (email && !form.email.checkValidity()) { err.textContent = 'That email doesn’t look right. You can also leave it empty.'; err.hidden = false; form.email.focus(); return; }
      const photo = form.attachment.files[0];
      if (photo && photo.size > 5 * 1024 * 1024) { err.textContent = 'That photo is over 5 MB. Pick a smaller one, or email it to hello@loopcast.space.'; err.hidden = false; return; }
      err.hidden = true; send.disabled = true; send.textContent = photo ? 'Uploading…' : 'Sending…';
      try {
        // A regular (not AJAX) form post, into a hidden frame: FormSubmit only attaches files that way.
        const fields = { _subject: 'LoopCast feedback from ' + name, _template: 'table', _captcha: 'false',
          from: new URLSearchParams(location.search).get('from') === 'app' ? 'The LoopCast app' : 'The website', page: location.href,
          _next: location.origin + '/feedback/sent.html' };
        form.querySelectorAll('input[data-x]').forEach(el => el.remove());
        for (const [k, v] of Object.entries(fields)) { const h = document.createElement('input'); h.type = 'hidden'; h.name = k; h.value = v; h.dataset.x = '1'; form.appendChild(h); }
        form.ok_to_share.value = form.ok_to_share.checked ? 'Yes' : 'No';
        if (!form.ok_to_share.checked) { const h = document.createElement('input'); h.type = 'hidden'; h.name = 'ok_to_share'; h.value = 'No'; h.dataset.x = '1'; form.appendChild(h); }
        if (!photo) form.attachment.disabled = true; // no empty attachment field
        const frame = document.createElement('iframe'); frame.name = 'lcSend' + Date.now(); frame.hidden = true; document.body.appendChild(frame);
        form.action = ENDPOINT_POST; form.method = 'POST'; form.enctype = 'multipart/form-data'; form.target = frame.name;
        await new Promise((resolve, reject) => {
          const t = setTimeout(() => reject(new Error('timeout')), 60000);
          frame.addEventListener('load', () => { clearTimeout(t); resolve(); }, { once: true });
          HTMLFormElement.prototype.submit.call(form);
        });
        form.attachment.disabled = false;
        count('testimonial-sent');
        form.hidden = true; wrap.querySelector('.share > .lc-k').hidden = true; wrap.querySelector('#shT').hidden = true;
        wrap.querySelector('.share > p:not(.lc-k)').hidden = true;
        const done = wrap.querySelector('.sh-done'); done.hidden = false; done.querySelector('button').focus();
      } catch {
        err.textContent = 'That didn’t go through. Try again in a moment, or email hello@loopcast.space.';
        err.hidden = false; send.disabled = false; send.textContent = 'Send';
      }
    });
    document.body.appendChild(wrap);
    form.message.focus();
  }
  const btn = sec.querySelector('.share-btn');
  btn.addEventListener('click', open);
  // The feedback page (where the app's "Share" button goes) opens the form straight away.
  if (sec.dataset.autopen != null) open();
})();
