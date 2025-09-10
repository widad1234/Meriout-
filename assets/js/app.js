document.addEventListener('DOMContentLoaded', () => {
  try { if (window.feather) window.feather.replace(); } catch (e) {}

  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'dark') document.documentElement.classList.add('dark');
  document.querySelectorAll('[data-action="toggle-theme"]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      localStorage.setItem('theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    });
  });

  document.body.addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.like-btn');
    if (likeBtn) {
      const liked = likeBtn.getAttribute('data-liked') === 'true';
      likeBtn.setAttribute('data-liked', (!liked).toString());
      const post = likeBtn.closest('.post');
      if (post) {
        const likesEl = post.querySelector('.likes b');
        if (likesEl) {
          const numeric = parseInt(likesEl.dataset.base || likesEl.textContent.replace(/\D/g, '') || '0', 10);
          if (!likesEl.dataset.base) likesEl.dataset.base = numeric;
          const newCount = numeric + (liked ? 0 : 1);
          try { likesEl.textContent = newCount.toLocaleString('ar-EG'); } catch (_) { likesEl.textContent = newCount; }
        }
      }
    }

    const saveBtn = e.target.closest('.save-btn');
    if (saveBtn) {
      const saved = saveBtn.getAttribute('data-saved') === 'true';
      saveBtn.setAttribute('data-saved', (!saved).toString());
      showToast(saved ? 'أزيل من المحفوظات' : 'حُفظ في المحفوظات');
    }
  });

  document.querySelectorAll('.post .media').forEach(media => {
    let lastTap = 0;
    media.addEventListener('click', () => {
      const now = Date.now();
      if (now - lastTap < 350) {
        const likeBtn = media.closest('.post')?.querySelector('.like-btn');
        if (likeBtn && likeBtn.getAttribute('data-liked') !== 'true') likeBtn.click();
        quickHeart(media);
      }
      lastTap = now;
    });
  });

  function quickHeart(container) {
    const heartWrap = document.createElement('div');
    heartWrap.innerHTML = (window.feather && window.feather.icons && window.feather.icons.heart)
      ? window.feather.icons.heart.toSvg({ width: 64, height: 64 })
      : '❤';
    const heart = heartWrap.firstElementChild || heartWrap;
    Object.assign(heart.style, {
      position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%) scale(0.5)',
      opacity: '0.0', color: 'var(--like)', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.4))', pointerEvents: 'none'
    });
    const was = getComputedStyle(container).position;
    if (was === 'static') container.style.position = 'relative';
    container.appendChild(heart);
    requestAnimationFrame(() => {
      heart.style.transition = 'transform .35s ease, opacity .35s ease';
      heart.style.opacity = '1';
      heart.style.transform = 'translate(-50%, -50%) scale(1)';
      setTimeout(() => {
        heart.style.opacity = '0';
        heart.style.transform = 'translate(-50%, -50%) scale(0.2)';
        setTimeout(() => heart.remove(), 350);
      }, 400);
    });
  }

  document.querySelectorAll('.post .add-comment').forEach(form => {
    const input = form.querySelector('input');
    const button = form.querySelector('button');
    const list = form.closest('.post').querySelector('.comments');
    button?.addEventListener('click', () => {
      if (!input.value.trim()) return;
      const item = document.createElement('div');
      item.innerHTML = `<span class="user">أنت</span> ${escapeHtml(input.value)}`;
      list?.appendChild(item);
      input.value = '';
    });
  });

  const storyViewer = document.querySelector('.story-viewer');
  let storyTimer;
  document.querySelectorAll('.story').forEach(item => {
    item.addEventListener('click', () => {
      if (!storyViewer) return;
      storyViewer.classList.add('active');
      const imgSrc = item.dataset.story || item.querySelector('img')?.src;
      const img = storyViewer.querySelector('img');
      if (img && imgSrc) img.src = imgSrc;
      const bar = storyViewer.querySelector('.story-progress .bar');
      let progress = 0;
      bar.style.width = '0';
      clearInterval(storyTimer);
      storyTimer = setInterval(() => {
        progress += 2;
        bar.style.width = progress + '%';
        if (progress >= 100) {
          clearInterval(storyTimer);
          storyViewer.classList.remove('active');
        }
      }, 60);
    });
  });
  storyViewer?.addEventListener('click', (e) => {
    if (e.target.closest('.story-content')) return;
    storyViewer.classList.remove('active');
    clearInterval(storyTimer);
  });

  const composer = document.querySelector('.chat .composer input');
  const sendBtn = document.querySelector('.chat .composer button');
  const area = document.querySelector('.chat .messages-area');
  function sendMessage() {
    const text = composer?.value.trim();
    if (!text) return;
    const div = document.createElement('div');
    div.className = 'bubble me';
    div.textContent = text;
    area?.appendChild(div);
    area?.scrollTo({ top: area.scrollHeight, behavior: 'smooth' });
    composer.value = '';
  }
  sendBtn?.addEventListener('click', sendMessage);
  composer?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendMessage(); } });

  function showToast(msg) {
    const toast = document.querySelector('.toast');
    if (!toast) return alert(msg);
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 1600);
  }
  function escapeHtml(str) { const p = document.createElement('p'); p.textContent = str; return p.innerHTML; }

  const current = (location.pathname.split('/').pop() || 'index.html').replace(/^#/, '');
  document.querySelectorAll('.bottom-nav a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if ((href === './' && current === 'index.html') || href === current) {
      a.classList.add('active');
    }
  });
});
