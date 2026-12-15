(function () {
  'use strict';

  var SITE_VERSION = 'v0.9.1';
  var SITE_CHART_VERSION = '0.9.1';
  var SITE_RELEASES_URL =
    'https://github.com/maximilianoPizarro/openshift-integration-operator/releases/tag/' + SITE_VERSION;

  var SITE_LINKS = {
    operatorHub: 'https://operatorhub.io/operator/openshift-integration-operator',
    artifactHub: 'https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator',
    artifactHubSecurity: 'https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator?tab=security-report',
    securityDashboard: 'security.html',
    github: 'https://github.com/maximilianoPizarro/openshift-integration-operator'
  };

  var EXTERNAL = ' target="_blank" rel="noopener noreferrer"';

  function mastheadHtml() {
    return (
      '<a class="site-skip-link" href="#main">Skip to content</a>' +
      '<div class="site-utility" role="complementary" aria-label="Release and distribution links">' +
        '<div class="site-utility__inner">' +
          '<span class="site-utility__item site-utility__item--release">' +
            'Latest release <a href="' + SITE_RELEASES_URL + '"' + EXTERNAL + ' data-site-version-badge>' + SITE_VERSION + '</a>' +
          '</span>' +
          '<span class="site-utility__sep" aria-hidden="true"></span>' +
          '<span class="site-utility__item">Chart ' + SITE_CHART_VERSION + '</span>' +
          '<nav class="site-utility__links" aria-label="Distribution">' +
            '<a href="' + SITE_LINKS.operatorHub + '"' + EXTERNAL + '>OperatorHub</a>' +
            '<a href="' + SITE_LINKS.artifactHub + '"' + EXTERNAL + '>Artifact Hub</a>' +
            '<a href="security.html">Security</a>' +
            '<a href="' + SITE_LINKS.github + '"' + EXTERNAL + '>GitHub</a>' +
          '</nav>' +
        '</div>' +
      '</div>' +
      '<header class="site-masthead" role="banner">' +
        '<div class="site-masthead__brand">' +
          '<button type="button" class="site-masthead__toggle" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="site-nav">' +
            '<span class="site-masthead__toggle-icon" aria-hidden="true"></span>' +
          '</button>' +
          '<a class="site-masthead__logo" href="index.html">' +
            '<img src="assets/logo.png" alt="" width="28" height="28">' +
            '<span class="site-masthead__logo-text">' +
              '<span class="site-masthead__logo-name">OpenShift Integration Operator</span>' +
              '<span class="site-masthead__logo-tagline">Integration lifecycle platform</span>' +
            '</span>' +
          '</a>' +
        '</div>' +
        '<nav class="site-masthead__nav" id="site-nav" aria-label="Primary">' +
          '<ul class="site-masthead__nav-list">' +
            '<li><a class="site-masthead__nav-link" href="index.html">Overview</a></li>' +
            '<li><a class="site-masthead__nav-link" href="try-it-now.html">Try It Now</a></li>' +
            '<li><a class="site-masthead__nav-link" href="quickstart.html">Quick Start</a></li>' +
            '<li><a class="site-masthead__nav-link" href="architecture.html">Architecture</a></li>' +
            '<li><a class="site-masthead__nav-link" href="ready-flows.html">Ready Flows</a></li>' +
            '<li class="nav-dropdown">' +
              '<a class="site-masthead__nav-link" href="#" data-nav-dropdown aria-haspopup="true" aria-expanded="false">Platform</a>' +
              '<ul class="nav-dropdown-menu">' +
                '<li><a href="operations.html">Operations guide</a></li>' +
                '<li><a href="security.html">Security report</a></li>' +
                '<li><a href="ai-models-and-mcp.html">AI models &amp; MCP</a></li>' +
                '<li><a href="troubleshooting.html">Troubleshooting</a></li>' +
              '</ul>' +
            '</li>' +
            '<li class="nav-dropdown">' +
              '<a class="site-masthead__nav-link" href="#" data-nav-dropdown aria-haspopup="true" aria-expanded="false">Tools</a>' +
              '<ul class="nav-dropdown-menu">' +
                '<li><a href="worker-selector.html">Worker image selector</a></li>' +
                '<li><a href="yaml-generator.html">CR YAML generator</a></li>' +
                '<li><a href="examples-catalog.html">Examples catalog</a></li>' +
              '</ul>' +
            '</li>' +
            '<li class="nav-dropdown">' +
              '<a class="site-masthead__nav-link" href="#" data-nav-dropdown aria-haspopup="true" aria-expanded="false">Resources</a>' +
              '<ul class="nav-dropdown-menu">' +
                '<li><a href="comparison.html">Platform comparison</a></li>' +
                '<li><a href="migrating-from-camel-k.html">Migrate from Camel K</a></li>' +
                '<li><a href="evolution.html">Apache Camel evolution</a></li>' +
                '<li><a href="faq.html">FAQ</a></li>' +
                '<li><a href="changelog.html">Changelog</a></li>' +
                '<li><a href="contributing.html">Contribute</a></li>' +
              '</ul>' +
            '</li>' +
          '</ul>' +
        '</nav>' +
      '</header>'
    );
  }

  function footerColumn(title, links) {
    var items = links
      .map(function (l) {
        return '<li><a href="' + l[0] + '"' + (l[2] ? EXTERNAL : '') + '>' + l[1] + '</a></li>';
      })
      .join('');
    return (
      '<div class="site-footer__col">' +
        '<h2 class="site-footer__col-title">' + title + '</h2>' +
        '<ul>' + items + '</ul>' +
      '</div>'
    );
  }

  function footerHtml() {
    return (
      '<footer class="site-footer">' +
        '<div class="container">' +
          '<div class="site-footer__top">' +
            '<div class="site-footer__brand">' +
              '<a class="site-footer__logo" href="index.html">' +
                '<img src="assets/logo.png" alt="" width="32" height="32">' +
                '<span>OpenShift Integration Operator</span>' +
              '</a>' +
              '<p class="site-footer__blurb">' +
                'The lifecycle layer for Apache Camel and CNCF SonataFlow on OpenShift — ' +
                'visual design, GitOps delivery, and real-time observability from a single custom resource.' +
              '</p>' +
              '<p class="site-footer__release">' +
                'Current release <a href="' + SITE_RELEASES_URL + '"' + EXTERNAL + ' data-site-version-badge>' + SITE_VERSION + '</a>' +
                ' · Helm chart ' + SITE_CHART_VERSION +
              '</p>' +
            '</div>' +
            '<div class="site-footer__cols">' +
              footerColumn('Get started', [
                ['try-it-now.html', 'Try it now'],
                ['quickstart.html', 'Quick start'],
                ['ready-flows.html', 'Ready flows'],
                ['examples-catalog.html', 'Examples catalog'],
                ['yaml-generator.html', 'CR YAML generator']
              ]) +
              footerColumn('Documentation', [
                ['architecture.html', 'Architecture'],
                ['operations.html', 'Operations'],
                ['ai-models-and-mcp.html', 'AI models & MCP'],
                ['troubleshooting.html', 'Troubleshooting'],
                ['changelog.html', 'Changelog']
              ]) +
              footerColumn('Distribution', [
                [SITE_LINKS.operatorHub, 'OperatorHub', true],
                [SITE_LINKS.artifactHub, 'Artifact Hub', true],
                [SITE_LINKS.artifactHubSecurity, 'Artifact Hub security report', true],
                ['security.html', 'Vulnerability dashboard'],
                [SITE_RELEASES_URL, 'Release notes', true]
              ]) +
              footerColumn('Project', [
                [SITE_LINKS.github, 'Source code', true],
                [SITE_LINKS.github + '/issues', 'Issue tracker', true],
                ['contributing.html', 'Contribute a flow'],
                [SITE_LINKS.github + '/blob/main/SECURITY.md', 'Report a vulnerability', true],
                [SITE_LINKS.github + '/blob/main/CODE_OF_CONDUCT.md', 'Code of conduct', true]
              ]) +
            '</div>' +
          '</div>' +
          '<div class="site-footer__bottom">' +
            '<p class="site-footer__legal">' +
              'Licensed under the <a href="https://www.apache.org/licenses/LICENSE-2.0"' + EXTERNAL + '>Apache License 2.0</a>. ' +
              'Maintained by <a href="https://github.com/maximilianoPizarro"' + EXTERNAL + '>maximilianoPizarro</a>.' +
            '</p>' +
            '<p class="site-footer__disclaimer">' +
              'Red Hat, OpenShift, and PatternFly are trademarks of Red Hat, Inc. ' +
              'Apache, Apache Camel, and Apache Kafka are trademarks of the Apache Software Foundation. ' +
              'This is a community project and is not affiliated with or endorsed by Red Hat, Inc.' +
            '</p>' +
          '</div>' +
        '</div>' +
      '</footer>'
    );
  }

  function currentPage() {
    var path = window.location.pathname.split('/').pop() || 'index.html';
    if (path === '' || path === '/') return 'index';
    return path.replace('.html', '');
  }

  function injectSiteChrome() {
    var mastheadSlot = document.getElementById('site-masthead');
    if (mastheadSlot && !mastheadSlot.querySelector('.site-masthead')) {
      mastheadSlot.innerHTML = mastheadHtml();
    }
    var footerSlot = document.getElementById('site-footer');
    if (footerSlot && !footerSlot.querySelector('.site-footer')) {
      footerSlot.innerHTML = footerHtml();
    }
  }

  function initDropdowns(header) {
    var triggers = header.querySelectorAll('.nav-dropdown > .site-masthead__nav-link[href="#"]');

    function closeAll(except) {
      triggers.forEach(function (t) {
        if (t === except) return;
        t.parentElement.classList.remove('is-open');
        t.setAttribute('aria-expanded', 'false');
      });
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        var open = trigger.parentElement.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(open));
        if (open) closeAll(trigger);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll(null);
    });

    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) closeAll(null);
    });
  }

  function initMasthead() {
    injectSiteChrome();

    var nav = document.getElementById('site-nav');
    var toggle = document.querySelector('.site-masthead__toggle');
    var header = document.querySelector('.site-masthead');
    if (!nav || !toggle || !header) return;

    var activePage = currentPage();
    nav.querySelectorAll('a[href]').forEach(function (link) {
      var href = link.getAttribute('href');
      if (!href || href === '#') return;
      if (href !== activePage + '.html' && !(activePage === 'index' && href === 'index.html')) return;

      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');

      // Surface the active state on the parent dropdown trigger too.
      var group = link.closest('.nav-dropdown');
      if (group) {
        var trigger = group.querySelector('.site-masthead__nav-link');
        if (trigger) trigger.classList.add('is-active');
      }
    });

    initDropdowns(header);

    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('click', function (e) {
      if (!header.contains(e.target) && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1100 && nav.classList.contains('is-open')) {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function initToc() {
    var tocLinks = document.querySelectorAll('.home-toc a');
    if (tocLinks.length === 0) return;

    var sections = Array.from(tocLinks).map(function(link) {
      return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);

    function updateActiveToc() {
      var scrollPosition = window.scrollY + 100;

      var currentSection = null;
      sections.forEach(function(section) {
        if (section.offsetTop <= scrollPosition) {
          currentSection = section;
        }
      });

      if (currentSection) {
        tocLinks.forEach(function(link) {
          link.classList.remove('is-active');
          if (link.getAttribute('href') === '#' + currentSection.id) {
            link.classList.add('is-active');
          }
        });
      }
    }

    window.addEventListener('scroll', updateActiveToc, { passive: true });
    updateActiveToc();
  }

  function initLightbox() {
    var links = document.querySelectorAll('.lightbox-link');
    if (links.length === 0) return;

    var modal = document.createElement('div');
    modal.className = 'lightbox-modal';
    modal.innerHTML = '<button class="lightbox-close" aria-label="Close">&times;</button><img src="" alt="">';
    document.body.appendChild(modal);

    var img = modal.querySelector('img');
    var closeBtn = modal.querySelector('.lightbox-close');

    function closeModal() {
      modal.classList.remove('is-open');
      img.src = '';
    }

    links.forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        img.src = this.href;
        modal.classList.add('is-open');
      });
    });

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });
  }

  function initCopyButtons() {
    document.querySelectorAll('pre').forEach(function (pre) {
      if (!pre.textContent.trim() || pre.querySelector('.copy-btn')) return;

      var btn = document.createElement('button');
      btn.className = 'copy-btn';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code to clipboard');

      btn.addEventListener('click', function () {
        var code = pre.querySelector('code') ? pre.querySelector('code').innerText : pre.innerText;
        navigator.clipboard.writeText(code).then(function () {
          btn.textContent = 'Copied!';
          btn.classList.add('copied');
          setTimeout(function () {
            btn.textContent = 'Copy';
            btn.classList.remove('copied');
          }, 2000);
        });
      });

      pre.appendChild(btn);
    });
  }

  function injectVersionBadges() {
    document.querySelectorAll('.badge--version, [data-site-version-badge]').forEach(function (el) {
      el.textContent = SITE_VERSION;
      if (el.tagName === 'A') {
        el.setAttribute('href', SITE_RELEASES_URL);
      }
    });

    document.querySelectorAll('[data-version-inject]').forEach(function (el) {
      var template = el.getAttribute('data-version-inject') || el.textContent;
      el.textContent = template
        .replace(/\{\{SITE_VERSION\}\}/g, SITE_VERSION)
        .replace(/\{\{SITE_CHART_VERSION\}\}/g, SITE_CHART_VERSION);
    });

    document.querySelectorAll('pre code[data-version-inject]').forEach(function (el) {
      el.innerHTML = el.innerHTML
        .replace(/v0\.\d+\.\d+/g, SITE_VERSION)
        .replace(/openshift-integration-operator-\d+\.\d+\.\d+/g,
          'openshift-integration-operator-' + SITE_CHART_VERSION);
    });
  }

  function boot() {
    initMasthead();
    injectVersionBadges();
    initLightbox();
    initCopyButtons();
    initToc();
  }

  window.SITE_VERSION = SITE_VERSION;
  window.SITE_CHART_VERSION = SITE_CHART_VERSION;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
