(function () {
  'use strict';

  if (window.__HEXO_SLIDE_POST_STYLE_LOADED__) {
    return;
  }

  window.__HEXO_SLIDE_POST_STYLE_LOADED__ = true;

  const enterFullscreenLabel = '进入全屏';
  const exitFullscreenLabel = '退出全屏';

  function decodePath(path) {
    return path
      .split('/')
      .map((part) => {
        try {
          return decodeURIComponent(part);
        } catch (error) {
          return part;
        }
      })
      .join('/');
  }

  function normalizePath(value) {
    let pathname;

    try {
      pathname = new URL(value, document.baseURI).pathname;
    } catch (error) {
      return '';
    }

    pathname = decodePath(pathname)
      .replace(/\\/g, '/')
      .replace(/\/+/g, '/')
      .replace(/\/index\.html$/i, '/');

    if (!pathname.startsWith('/')) {
      pathname = `/${pathname}`;
    }

    if (!pathname.endsWith('/') && !/\/[^/]+\.[^/]+$/.test(pathname)) {
      pathname += '/';
    }

    return pathname;
  }

  function createBadge(className) {
    const badge = document.createElement('span');

    badge.className = className;
    badge.dataset.slidePostBadge = 'true';
    badge.textContent = 'Slides';

    return badge;
  }

  function clearGeneratedState() {
    document
      .querySelectorAll('[data-slide-post-badge="true"]')
      .forEach((badge) => badge.remove());
    document.body?.classList.remove('slide-post-page');
    document
      .querySelectorAll('.post-page-container.slide-post-page')
      .forEach((container) => container.classList.remove('slide-post-page'));
  }

  function decorateSlidePosts() {
    clearGeneratedState();

    const slidePosts = Array.isArray(window.__HEXO_SLIDE_POSTS__)
      ? window.__HEXO_SLIDE_POSTS__
      : [];
    const postsByPath = new Map(
      slidePosts
        .map((post) => [normalizePath(post.path), post])
        .filter(([path]) => path),
    );

    if (!postsByPath.size) {
      return;
    }

    document
      .querySelectorAll('.home-article-item')
      .forEach((card) => {
        const link = card.querySelector('.home-article-title a[href]');

        if (!link || !postsByPath.has(normalizePath(link.href))) {
          return;
        }

        if (card.querySelector('.slide-post-badge, .home-slide-badge')) {
          return;
        }

        card
          .querySelector('.home-article-title')
          ?.append(' ', createBadge('home-slide-badge'));
      });

    document
      .querySelectorAll('.archive-list-container a[href]')
      .forEach((link) => {
        if (!postsByPath.has(normalizePath(link.href))) {
          return;
        }

        if (link.querySelector('.archive-slide-badge')) {
          return;
        }

        const title = link.querySelector('.article-title');

        if (title) {
          link.insertBefore(createBadge('archive-slide-badge'), title);
        }
      });

    const currentPost = postsByPath.get(normalizePath(window.location.href));

    if (!currentPost) {
      return;
    }

    document.body?.classList.add('slide-post-page');
    const postContainer = document.querySelector('.post-page-container');

    if (postContainer) {
      postContainer.classList.add('slide-post-page');
      postContainer.classList.remove('show-toc');
    }
  }

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement;
  }

  function syncFullscreenButtons() {
    const activeElement = fullscreenElement();

    document
      .querySelectorAll('.reveal-fullscreen-button')
      .forEach((button) => {
        const wrapper = button.closest('.hexo-reveal-embed');
        const isActive = Boolean(wrapper && activeElement === wrapper);
        const label = isActive ? exitFullscreenLabel : enterFullscreenLabel;

        button.dataset.fullscreenActive = String(isActive);
        button.setAttribute('aria-label', label);
        button.setAttribute('title', label);
        button.setAttribute('aria-pressed', String(isActive));
      });
  }

  function requestElementFullscreen(element) {
    const request = element.requestFullscreen
      || element.webkitRequestFullscreen;

    return request ? request.call(element) : undefined;
  }

  function exitDocumentFullscreen() {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;

    return exit ? exit.call(document) : undefined;
  }

  function createFullscreenButton() {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'reveal-fullscreen-button';
    button.dataset.fullscreenActive = 'false';
    button.setAttribute('aria-label', enterFullscreenLabel);
    button.setAttribute('title', enterFullscreenLabel);
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = [
      '<svg aria-hidden="true" viewBox="0 0 24 24">',
      '<path class="reveal-fullscreen-icon-enter"',
      ' d="M9 4H4v5 M15 4h5v5 M9 20H4v-5 M15 20h5v-5"></path>',
      '<path class="reveal-fullscreen-icon-exit"',
      ' d="M4 9h5V4 M20 9h-5V4 M4 15h5v5 M20 15h-5v5"></path>',
      '</svg>',
    ].join('');

    return button;
  }

  function initializeRevealFullscreen() {
    const canRequestFullscreen = Boolean(
      document.documentElement.requestFullscreen
      || document.documentElement.webkitRequestFullscreen,
    );

    document
      .querySelectorAll('.hexo-reveal-embed > iframe')
      .forEach((iframe) => {
        const wrapper = iframe.parentElement;
        const allow = iframe.getAttribute('allow') || '';

        iframe.setAttribute('allowfullscreen', '');
        if (!/\bfullscreen\b/i.test(allow)) {
          iframe.setAttribute(
            'allow',
            `${allow}${allow.trim() ? '; ' : ''}fullscreen`,
          );
        }

        if (
          !canRequestFullscreen
          || wrapper.dataset.revealFullscreenReady === 'true'
        ) {
          return;
        }

        wrapper.dataset.revealFullscreenReady = 'true';
        const button = createFullscreenButton();

        button.addEventListener('click', async () => {
          try {
            if (fullscreenElement() === wrapper) {
              await Promise.resolve(exitDocumentFullscreen());
            } else {
              await Promise.resolve(requestElementFullscreen(wrapper));
            }
          } catch (error) {
            button.dataset.fullscreenActive = 'false';
          } finally {
            syncFullscreenButtons();
          }
        });
        wrapper.append(button);
      });

    syncFullscreenButtons();
  }

  function initializePage() {
    decorateSlidePosts();
    initializeRevealFullscreen();
  }

  function attachSwup(swup) {
    if (
      !swup
      || !swup.hooks
      || window.__HEXO_SLIDE_POST_SWUP__ === swup
    ) {
      return;
    }

    window.__HEXO_SLIDE_POST_SWUP__ = swup;
    swup.hooks.on('page:view', initializePage);
  }

  window.__decorateHexoSlidePosts__ = decorateSlidePosts;
  window.__initializeHexoRevealFullscreen__ = initializeRevealFullscreen;

  document.addEventListener('fullscreenchange', syncFullscreenButtons);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);
  window.addEventListener('redefine:swup:ready', (event) => {
    attachSwup(window.swup || event.detail?.swup);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializePage, {
      once: true,
    });
  } else {
    initializePage();
  }

  attachSwup(window.swup);
}());
