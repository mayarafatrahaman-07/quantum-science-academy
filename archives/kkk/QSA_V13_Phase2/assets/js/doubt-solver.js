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
  let subject = 'Physics';
  let attachment = null;
  let requestController = null;
  let activeTyping = null;
  let nextIntent = 'doubt';
  const history = [];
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
  const addMessage = (role, text, badge = '') => {
    const node = document.createElement('div'); node.className = `msg ${role}`;
    const label = document.createElement('small'); label.textContent = role === 'user' ? 'YOU' : 'QUANTUM AI';
    if (badge) { const tag = document.createElement('span'); tag.className = 'message-badge'; tag.textContent = badge; node.append(label, tag); } else node.append(label);
    const body = document.createElement('div'); body.className = 'msg-content'; body.textContent = text;
    node.append(body);
    if (role === 'assistant' && text !== 'Thinking through the steps…' && !/temporarily unavailable|could not|not configured|limit has been|rejected|server was not found/i.test(text)) {
      const tools = document.createElement('div'); tools.className = 'message-tools';
      const copy = document.createElement('button'); copy.type = 'button'; copy.textContent = 'Copy answer';
      copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select text to copy'; } });
      tools.append(copy); node.append(tools);
    }
    messages.append(node); messages.scrollTop = messages.scrollHeight;
    return node;
  };
  document.querySelectorAll('[data-subject]').forEach(button => button.addEventListener('click', () => {
    subject = button.dataset.subject;
    document.querySelectorAll('[data-subject]').forEach(b => {
      const selected = b === button;
      b.classList.toggle('active', selected);
      b.setAttribute('aria-pressed', String(selected));
    });
    status.textContent = `Ready to help · ${subject} selected`;
  }));
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => { question.value = button.dataset.prompt; nextIntent = button.dataset.intent || 'doubt'; question.focus(); }));
  document.getElementById('qdAttach')?.addEventListener('click', () => fileInput.click());
  const clearAttachment = () => {
    if (previewImg.src.startsWith('blob:')) URL.revokeObjectURL(previewImg.src);
    attachment = null;
    if (fileInput) fileInput.value = '';
    preview.classList.remove('show');
    previewImg.removeAttribute('src');
    fileName.textContent = '';
  };
  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0]; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 4 * 1024 * 1024) {
      working.textContent = 'Please choose a JPG, PNG or WEBP image smaller than 4 MB.'; fileInput.value = ''; return;
    }
    if (previewImg.src.startsWith('blob:')) URL.revokeObjectURL(previewImg.src);
    attachment = file; previewImg.src = URL.createObjectURL(file); fileName.textContent = file.name;
    preview.classList.add('show'); working.textContent = 'Question image attached.';
  });
  document.getElementById('qdRemoveFile')?.addEventListener('click', () => {
    clearAttachment(); working.textContent = 'Image removed.';
  });
  clear?.addEventListener('click', () => {
    requestController?.abort();
    requestController = null;
    activeTyping?.remove();
    activeTyping = null;
    nextIntent = 'doubt';
    send.disabled = false;
    clearAttachment();
    history.length = 0;
    messages.innerHTML = '<div class="msg assistant"><small>QUANTUM AI</small><div class="msg-content">New conversation started. What would you like to understand?</div></div>';
    question.value = ''; working.textContent = 'New chat ready.'; status.textContent = `Ready to help · ${subject} selected`; question.focus();
  });
  question.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  const fileAsDataURL = file => new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the attached image. Please try another image.'));
    reader.readAsDataURL(file);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const text = question.value.trim();
    if (!text && !attachment) return;
    if (text.length > 3000) { working.textContent = 'Please keep your message under 3,000 characters.'; return; }
    const userText = text || 'Please read and solve the attached question step by step.';
    addMessage('user', attachment ? `${userText}\n[Question image attached: ${attachment.name}]` : userText);
    const prior = history.slice(-8); const sentFile = attachment;
    const sentIntent = nextIntent; nextIntent = 'doubt';
    question.value = ''; clearAttachment();
    send.disabled = true; working.textContent = 'Quantum AI is thinking through your question…';
    const typing = addMessage('assistant', 'Thinking through the steps…'); typing.classList.add('typing'); activeTyping = typing;
    const controller = new AbortController();
    requestController = controller;
    let requestTimedOut = false;
    const timeoutId = setTimeout(() => { requestTimedOut = true; controller.abort(); }, 100_000);
    try {
      const payload = { subject, question: userText, history: prior, intent: sentIntent };
      if (sentFile) payload.image = await fileAsDataURL(sentFile);
      const endpoint = apiEndpoint('doubt');
      if (!endpoint) throw new Error('Open the academy page through its Node server, or set QSA_API_BASE_URL to the API origin.');
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: controller.signal });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        let message = data.error || `Request failed (${response.status}).`;
        if (response.status === 404 || response.status === 405) message = 'Quantum AI server was not found. Start the academy Node server or configure QSA_API_BASE_URL.';
        if (response.status === 502 && data.code === 'AI_PROVIDER_BAD_REQUEST') message = `${message} Ask the website administrator to check AI_PROVIDER and the selected model in server/.env.`;
        if (response.status === 503 && data.code === 'AI_NOT_CONFIGURED') message = `${message} AI setup is still pending.`;
        throw new Error(message);
      }
      const answer = String(data.answer || '').trim();
      if (!answer) throw new Error('Quantum AI returned an empty answer. Please rephrase and try again.');
      const providerNotice = data.fallbackFrom === 'gemini' ? 'Gemini unavailable · answered with OpenAI fallback' : '';
      const messageBadge = [data.contentLabel, providerNotice].filter(Boolean).join(' · ');
      typing.remove(); activeTyping = null; addMessage('assistant', answer, messageBadge);
      history.push({ role: 'user', content: userText }, { role: 'assistant', content: answer });
      if (history.length > 8) history.splice(0, history.length - 8);
      working.textContent = providerNotice ? `Answered · ${subject} · OpenAI fallback` : `Answered · ${subject}`;
    } catch (error) {
      typing.remove();
      if (activeTyping === typing) activeTyping = null;
      if (error.name === 'AbortError' && !requestTimedOut) return;
      const message = requestTimedOut
        ? 'Quantum AI did not respond within 100 seconds. Please retry the question.'
        : error instanceof TypeError
          ? 'The QSA API could not be reached. Check the Node server or QSA_API_BASE_URL, then retry.'
          : error.message || 'Quantum AI is temporarily unavailable.';
      const errorBubble = addMessage('assistant', message);
      errorBubble.classList.add('error');
      errorBubble.querySelector('.message-tools')?.remove();
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'qsa-ai-retry';
      retry.textContent = 'Retry this question';
      retry.addEventListener('click', () => {
        nextIntent = sentIntent;
        errorBubble.remove();
        const lastUserMessage = messages.querySelector('.msg.user:last-of-type');
        if (lastUserMessage) lastUserMessage.remove();
        question.value = userText;
        if (sentFile) {
          attachment = sentFile;
          previewImg.src = URL.createObjectURL(sentFile);
          fileName.textContent = sentFile.name;
          preview.classList.add('show');
        }
        form.requestSubmit();
      });
      errorBubble.append(retry);
      working.textContent = 'Could not complete the request. You can retry when the service is ready.';
    } finally {
      clearTimeout(timeoutId);
      if (requestController === controller) {
        requestController = null;
        send.disabled = false;
        question.focus();
      }
    }
  });
  // A lightweight connection check gives a useful status before the first question.
  const healthEndpoint = apiEndpoint('health');
  if (!healthEndpoint) {
    working.textContent = 'Open this page through the academy Node server, or set QSA_API_BASE_URL for a separate API origin.';
  } else {
    const healthController = new AbortController();
    const healthTimeout = setTimeout(() => healthController.abort(), 5_000);
    fetch(healthEndpoint, { signal: healthController.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => { if (!send.disabled) working.textContent = data.aiConfigured ? `AI server ready · ${data.provider || 'provider configured'}.` : 'AI server is reachable, but no provider key is configured yet.'; })
      .catch(() => { working.textContent = 'The QSA API is not reachable at this site origin. Run the Node server or configure QSA_API_BASE_URL.'; })
      .finally(() => clearTimeout(healthTimeout));
  }
})();

