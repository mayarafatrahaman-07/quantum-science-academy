(() => {
  'use strict';
  const form = document.getElementById('qdForm');
  if (!form) return;
  const messages = document.getElementById('qdMessages');
  const question = document.getElementById('qdQuestion');
  const send = document.getElementById('qdSend');
  const status = document.getElementById('qdStatus');
  const working = document.getElementById('qdWorking');
  const clear = document.getElementById('qdClear');
  const fileInput = document.getElementById('qdImage');
  const preview = document.getElementById('qdPreview');
  const previewImg = document.getElementById('qdPreviewImg');
  const fileName = document.getElementById('qdFileName');
  let attachment = null;
  let requestController = null;
  let activeTyping = null;
  let nextIntent = 'doubt';
  const NO_KEY = "Quantum AI isn't connected yet. The academy still has to add its AI key, so your question was not answered.";
  const OFFLINE = "Quantum AI isn't connected yet. The academy's AI server was not found from this page, so your question was not answered.";
  // Says plainly when real answers are not possible right now.
  const link = on => { status.textContent = on ? '' : "Not connected yet, so questions can't be answered. Tests and notes work without it."; };
  // Age and a parent's yes come first. The answer stays on this device; the server refuses questions without it.
  const AGE_KEY = 'qsa-ai-age', gate = document.getElementById('qdGate'), body = gate.parentElement, parent = document.getElementById('qdParent'), parentOk = document.getElementById('qdParentOk'), gateNote = document.getElementById('qdGateNote');
  let age = '';
  const open = value => { age = value; body.classList.toggle('locked', !value); };
  try { const kept = localStorage.getItem(AGE_KEY); if (['adult', 'parent-agreed'].includes(kept)) open(kept); } catch { /* asks again next time */ }
  gate.addEventListener('change', () => { const v = gate.elements.age.value; parent.hidden = v !== 'teen'; if (v !== 'teen') parentOk.checked = false; gateNote.textContent = v === 'under13' ? 'Quantum AI is for students aged 13 or older. Please ask your teacher or a parent instead.' : ''; });
  gate.addEventListener('submit', event => {
    event.preventDefault();
    const v = gate.elements.age.value;
    if (v === 'under13') { gateNote.textContent = 'Quantum AI is for students aged 13 or older. Please ask your teacher or a parent instead.'; return; }
    if (v === 'teen' && !parentOk.checked) { gateNote.textContent = 'Please read this page with a parent or guardian first, then tick the box.'; parentOk.focus(); return; }
    open(v === 'adult' ? 'adult' : 'parent-agreed'); try { localStorage.setItem(AGE_KEY, age); } catch { /* works until the page is closed */ }
    scrollTo(0, 0); if (!touch.matches) question.focus({ preventScroll: true });
  });
  const askAge = () => { try { localStorage.removeItem(AGE_KEY); } catch { /* nothing was kept */ } gate.reset(); parent.hidden = true; gateNote.textContent = ''; open(''); gate.scrollIntoView({ block: 'nearest' }); gate.elements.age[0].focus({ preventScroll: true }); };
  document.getElementById('qdAgeAgain').addEventListener('click', askAge);
  const history = [];
  // One chat for every subject. It stays until "New chat" or until this tab is closed.
  const CHAT_KEY = 'qsa-ai-chat', kept = [];
  const keep = () => { try { sessionStorage.setItem(CHAT_KEY, JSON.stringify(kept.slice(-30))); } catch { /* still works until a reload */ } };
  let lastPhoto = null; // goes along with follow-up questions, so "and part b?" works
  const configuredApiBase = String(window.QSA_API_BASE_URL || '').trim().replace(/\/+$/, '');
  const apiOrigin = () => {
    if (!configuredApiBase) return location.protocol === 'file:' ? '' : location.origin;
    try {
      const url = new URL(configuredApiBase, location.href);
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.origin : '';
    } catch { return ''; }
  };
  const apiEndpoint = route => {
    const origin = apiOrigin();
    return origin ? `${origin}/api/${route}` : '';
  };
  // Shows the steps as steps and the result as the result. Text only, never HTML from an answer.
  const shape = (box, text) => {
    let part = null;
    const start = (name, label, words) => { part = make('div', '', name); if (label) part.append(label); const p = make('div', words); part.append(p); part.words = p; box.append(part); };
    text.replace(/\*\*|^#+\s*/gm, '').split('\n').forEach(line => {
      const step = /^\s*Step\s*(\d+)\s*[:.)-]\s*(.*)$/i.exec(line), end = /^\s*(?:Final answer|Answer)\s*:\s*(.*)$/i.exec(line);
      if (step) { const n = make('b', step[1]); n.setAttribute('aria-label', 'Step ' + step[1]); start('sol-step', n, step[2]); }
      else if (end) start('sol-final', make('small', 'Answer'), end[1]);
      else if (!line.trim()) { if (part && part.className !== 'sol-step') part = null; else if (part) part.words.textContent += '\n'; }
      else if (part) part.words.textContent += (part.words.textContent ? '\n' : '') + line;
      else start('sol-text', null, line);
    });
    box.querySelectorAll('.sol-step>div').forEach(p => { p.textContent = p.textContent.trim().replace(/\n{3,}/g, '\n\n'); });
  };
  const addMessage = (role, text, sources = [], photo = null) => {
    body.classList.remove('fresh');
    const node = make('div', '', 'msg ' + role); node.append(make('span', role === 'user' ? 'You' : 'Quantum AI', 'sr-only'));
    if (photo) { const img = make('img', '', 'msg-photo'); img.alt = 'Your question photo'; img.src = URL.createObjectURL(photo); node.append(img); }
    const words = make('div', '', 'msg-content'); if (role === 'assistant') shape(words, text); else words.textContent = text;
    node.append(words);
    const pages = (Array.isArray(sources) ? sources : []).filter(s => /^https?:\/\//.test(s?.url || ''));
    if (pages.length) {
      const list = make('div', 'From the internet:', 'msg-sources');
      pages.forEach(s => { const a = make('a', s.title || s.url); a.href = s.url; a.target = '_blank'; a.rel = 'noopener noreferrer nofollow'; list.append(a); });
      node.append(list);
    }
    messages.append(node);
    return node;
  };
  // After an answer: the usual next questions, only under the newest one.
  const addNext = node => {
    messages.querySelectorAll('.next-asks').forEach(n => n.remove());
    const row = make('div', '', 'next-asks'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Ask next');
    [['Explain it more simply', 'Explain this more simply, with an example from daily life.'], ['Why does this work?', 'Why does this work? Explain the idea behind it.'], ['Give me one to try', 'Give me one similar question to try. Do not show the answer until I reply.']].forEach(([label, ask]) => {
      const b = make('button', label); b.type = 'button';
      b.addEventListener('click', () => { if (requestController) return; const draft = question.value; question.value = ask; form.requestSubmit(); question.value = draft; grow(); });
      row.append(b);
    });
    node.append(row);
  };
  const showAnswer = item => {
    const node = addMessage('assistant', item.a, item.s);
    const tools = make('div', '', 'message-tools'), copy = make('button', 'Copy'); copy.type = 'button';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(item.a); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select the text to copy it'; } });
    tools.append(copy); node.append(tools); addReport(node, { question: item.q, answer: item.a, photo: !!item.p });
    if (!item.x) addNext(node);
    return node;
  };
  const make = (tag, text, name = '') => { const el = document.createElement(tag); el.textContent = text; if (name) el.className = name; return el; };
  const addReport = (node, about) => {
    let tools = node.querySelector('.message-tools'); if (!tools) { tools = make('div', '', 'message-tools'); node.append(tools); }
    const start = make('button', 'Report this answer'); start.type = 'button'; tools.append(start);
    start.addEventListener('click', () => {
      if (node.querySelector('.ai-report')) return;
      const box = make('form', '', 'ai-report'), label = make('label', 'What is wrong with this answer?'), pick = document.createElement('select'), say = make('p', 'Your question and this answer are saved for the academy to check. Your name and photo are not.'), row = make('div', ''), go = make('button', 'Send report', 'qsa-button compact primary'), stop = make('button', 'Cancel', 'qsa-button compact');
      [['wrong', 'It is wrong'], ['unsafe', 'It is unsafe or not suitable'], ['private', 'It shows private details'], ['other', 'Something else']].forEach(([v, t]) => pick.append(new Option(t, v)));
      say.setAttribute('role', 'status'); stop.type = 'button'; label.append(pick); row.append(go, stop); box.append(label, say, row); node.append(box); pick.focus();
      stop.addEventListener('click', () => { box.remove(); start.focus(); });
      box.addEventListener('submit', async event => {
        event.preventDefault(); go.disabled = true;
        try {
          const r = await fetch(apiEndpoint('report'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...about, reason: pick.value }) });
          const d = await r.json().catch(() => ({})); if (!r.ok || !d.saved) throw new Error(d.error || '');
          const done = make('p', 'Thank you. The report is saved for the academy.', 'ai-reported'); done.tabIndex = -1; box.replaceWith(done); start.remove(); done.focus({ preventScroll: true });
        } catch (error) { go.disabled = false; say.textContent = !(error instanceof TypeError) && error.message || 'The report was not sent. Check your internet and try again, or tell your teacher.'; }
      });
    });
  };
  // The page scrolls, not the chat box: the newest question goes to the top, so its answer is in view under it.
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), touch = window.matchMedia('(pointer: coarse)');
  const bring = node => node.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  const inView = node => { const box = node.getBoundingClientRect(); return node.isConnected && box.bottom > 0 && box.top < window.innerHeight; };
  const grow = () => { question.style.height = 'auto'; question.style.height = question.value ? Math.min(question.scrollHeight, 200) + 'px' : ''; };
  question.addEventListener('input', grow);
  form.querySelector('.compose').addEventListener('click', event => { if (event.target === event.currentTarget) question.focus(); });
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => { question.value = button.dataset.prompt; nextIntent = button.dataset.intent || 'doubt'; grow(); question.focus(); }));
  document.getElementById('qdAttach')?.addEventListener('click', () => fileInput.click());
  const clearAttachment = () => {
    if (previewImg.src.startsWith('blob:')) URL.revokeObjectURL(previewImg.src);
    attachment = null;
    if (fileInput) fileInput.value = '';
    preview.classList.remove('show');
    previewImg.removeAttribute('src');
    fileName.textContent = '';
  };
  // Phone photos are large: they are made smaller here, so they upload fast and nobody has to resize one.
  const shrink = async file => {
    const pic = await createImageBitmap(file), most = Math.max(pic.width, pic.height), by = Math.min(1, 1800 / most);
    if (by === 1 && file.size < 1.5e6) return file;
    const canvas = document.createElement('canvas'); canvas.width = Math.round(pic.width * by); canvas.height = Math.round(pic.height * by);
    const pen = canvas.getContext('2d'); pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(pic, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .88)); if (!blob) throw new Error('no picture');
    return new File([blob], file.name, { type: 'image/jpeg' });
  };
  const attach = async file => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 30e6) { working.textContent = 'Please choose a JPG, PNG or WEBP photo.'; fileInput.value = ''; return; }
    try {
      const small = await shrink(file); if (small.size > 4 * 1024 * 1024) throw new Error('large');
      clearAttachment(); attachment = small; previewImg.src = URL.createObjectURL(small); fileName.textContent = 'Photo added'; preview.classList.add('show'); working.textContent = '';
      if (!touch.matches) question.focus({ preventScroll: true });
    } catch { fileInput.value = ''; working.textContent = 'This photo could not be opened. Please try another one.'; }
  };
  fileInput?.addEventListener('change', () => attach(fileInput.files?.[0]));
  question.addEventListener('paste', event => { const file = [...(event.clipboardData?.files || [])].find(f => f.type.startsWith('image/')); if (file) { event.preventDefault(); attach(file); } });
  document.getElementById('qdRemoveFile')?.addEventListener('click', () => {
    clearAttachment(); working.textContent = ''; question.focus({ preventScroll: true });
  });
  clear?.addEventListener('click', () => {
    requestController?.abort();
    requestController = null;
    activeTyping?.remove();
    activeTyping = null;
    nextIntent = 'doubt';
    clearAttachment();
    history.length = 0; kept.length = 0; lastPhoto = null; keep();
    messages.textContent = ''; body.classList.add('fresh'); busy(false);
    question.value = ''; grow(); working.textContent = ''; scrollTo(0, 0); question.focus({ preventScroll: true });
  });
  question.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !touch.matches) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  const fileAsDataURL = file => new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the attached image. Please try another image.'));
    reader.readAsDataURL(file);
  });
  // While an answer is on its way, the send button stops it.
  const busy = on => { send.classList.toggle('stop', on); send.setAttribute('aria-label', on ? 'Stop' : 'Send question'); };
  send.addEventListener('click', event => { if (!requestController) return; event.preventDefault(); stopped = true; requestController.abort(); });
  let stopped = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (requestController) return;
    const text = question.value.trim();
    if (!text && !attachment) return;
    if (!age) { askAge(); return; }
    if (text.length > 3000) { working.textContent = 'Please keep your message under 3,000 characters.'; return; }
    const userText = text || 'Please read and solve the question in my photo step by step.';
    const prior = history.slice(-8), sentFile = attachment, photo = sentFile || lastPhoto;
    messages.querySelectorAll('.next-asks').forEach(n => n.remove());
    const asked = addMessage('user', userText, [], sentFile);
    const sentIntent = nextIntent; nextIntent = 'doubt';
    question.value = ''; grow(); clearAttachment(); stopped = false;
    busy(true); working.textContent = '';
    const typing = addMessage('assistant', 'Thinking…'); typing.classList.add('typing'); activeTyping = typing;
    const dots = make('span', '', 'think'); dots.setAttribute('aria-hidden', 'true'); dots.append(make('i', ''), make('i', ''), make('i', '')); typing.querySelector('.sol-text>div').prepend(dots);
    const slow = setTimeout(() => { typing.querySelector('.sol-text>div').lastChild.textContent = 'Still working. A long question can take a minute.'; }, 9000);
    if (touch.matches) question.blur(); // closes the keyboard, so the answer is not hidden behind it
    bring(asked);
    const controller = new AbortController();
    requestController = controller;
    let requestTimedOut = false;
    const timeoutId = setTimeout(() => { requestTimedOut = true; controller.abort(); }, 100_000);
    try {
      const payload = { question: userText, history: prior, intent: sentIntent, age };
      if (photo) { payload.image = await fileAsDataURL(photo); payload.earlierPhoto = !sentFile; }
      const endpoint = apiEndpoint('doubt');
      if (!endpoint) throw new Error(OFFLINE);
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        let message = data.error || `Request failed (${response.status}).`;
        if (response.status === 404 || response.status === 405) message = OFFLINE;
        if (response.status === 503 && data.code === 'AI_NOT_CONFIGURED') message = NO_KEY;
        throw new Error(message);
      }
      const answer = String(data.answer || '').trim();
      if (!answer) throw new Error('Quantum AI returned an empty answer. Please rephrase and try again.');
      typing.remove(); activeTyping = null;
      const item = { q: userText, a: answer, s: data.sources, p: !!photo, x: !!data.stopped };
      showAnswer(item); if (inView(asked)) bring(asked);
      if (!data.stopped) { history.push({ role: 'user', content: userText }, { role: 'assistant', content: answer }); if (sentFile) lastPhoto = sentFile; kept.push(item); keep(); }
      if (history.length > 8) history.splice(0, history.length - 8);
    } catch (error) {
      typing.remove();
      if (activeTyping === typing) activeTyping = null;
      if (error.name === 'AbortError' && !requestTimedOut && !stopped) return;
      const message = stopped ? 'Stopped.' : requestTimedOut
        ? 'Quantum AI did not respond within 100 seconds. Please retry the question.'
        : error instanceof TypeError
          ? 'Quantum AI could not be reached. Check your internet connection, then retry. Your question was not answered.'
          : error.message || 'Quantum AI is temporarily unavailable.';
      const errorBubble = addMessage('assistant', message);
      if (!stopped) errorBubble.classList.add('error'); if (inView(asked)) bring(asked);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'qsa-ai-retry';
      retry.textContent = 'Try again';
      retry.setAttribute('aria-label', 'Try again: ' + userText.slice(0, 80));
      retry.addEventListener('click', () => {
        nextIntent = sentIntent;
        if (requestController) return;
        errorBubble.remove(); asked.remove();
        question.value = userText;
        if (sentFile) {
          attachment = sentFile;
          previewImg.src = URL.createObjectURL(sentFile);
          fileName.textContent = 'Photo added';
          preview.classList.add('show');
        }
        form.requestSubmit();
      });
      errorBubble.append(retry);
    } finally {
      clearTimeout(timeoutId); clearTimeout(slow);
      if (requestController === controller) {
        requestController = null;
        busy(false);
        if (!touch.matches) question.focus({ preventScroll: true });
      }
    }
  });
  // After a reload in the same tab the chat is still there.
  try {
    for (const item of JSON.parse(sessionStorage.getItem(CHAT_KEY) || '[]')) {
      addMessage('user', String(item.q)); showAnswer(item); kept.push(item); history.push({ role: 'user', content: String(item.q) }, { role: 'assistant', content: String(item.a) });
    }
    history.splice(0, Math.max(0, history.length - 8));
  } catch { /* starts with an empty chat */ }
  // A lightweight connection check gives a useful status before the first question.
  const healthEndpoint = apiEndpoint('health');
  if (!healthEndpoint) {
    link(false);
  } else {
    const healthController = new AbortController();
    const healthTimeout = setTimeout(() => healthController.abort(), 5_000);
    fetch(healthEndpoint, { signal: healthController.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { link(!!data.aiConfigured); })
      .catch(() => link(false))
      .finally(() => clearTimeout(healthTimeout));
  }
})();

