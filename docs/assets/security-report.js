(function () {
  'use strict';

  var AH_PACKAGE_API =
    'https://artifacthub.io/api/v1/packages/helm/openshift-integration-operator/openshift-integration-operator';
  var AH_PACKAGE_WEB =
    'https://artifacthub.io/packages/helm/openshift-integration-operator/openshift-integration-operator';

  /** Expected images — must stay in sync with helm Chart.yaml artifacthub.io/images */
  var IMAGE_CATALOG = [
    {
      group: 'Platform',
      description: 'Operator control plane and OpenShift Console dynamic plugin',
      images: [
        { name: 'operator', repo: 'openshift-integration-operator', role: 'OLM / Helm operator' },
        { name: 'console-plugin', repo: 'integration-console-plugin', role: 'Console UI' },
      ],
    },
    {
      group: 'Ephemeral workers',
      description: 'Tiered Camel Quarkus workers selected by route components (Quick Try / ephemeral mode)',
      images: [
        { name: 'camel-worker-core', repo: 'camel-worker-core', role: 'Timer, log, direct, seda' },
        { name: 'camel-worker-messaging', repo: 'camel-worker-messaging', role: 'Kafka, JMS, AMQP' },
        { name: 'camel-worker-http', repo: 'camel-worker-http', role: 'HTTP, REST, JSON' },
        { name: 'camel-worker-data', repo: 'camel-worker-data', role: 'SQL, JDBC, MongoDB' },
        { name: 'camel-worker-cloud', repo: 'camel-worker-cloud', role: 'AWS, Azure, GCP' },
        { name: 'camel-worker-ai', repo: 'camel-worker-ai', role: 'MCP, LangChain4j, AI' },
        { name: 'camel-worker-full', repo: 'camel-worker-full', role: 'Full component set' },
        { name: 'camel-yaml-worker', repo: 'camel-yaml-worker', role: 'YAML-only routes (legacy)' },
      ],
    },
    {
      group: 'Testing',
      description: 'Camel test runner for IntegrationFlow test jobs',
      images: [
        { name: 'camel-test-runner', repo: 'camel-test-runner', role: 'CAMEL_TEST integration type' },
      ],
    },
  ];

  function quayImage(repo, tag) {
    return 'quay.io/maximilianopizarro/' + repo + ':' + tag;
  }

  function emptyCounts() {
    return { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0 };
  }

  function countSeverities(trivyReport) {
    var counts = emptyCounts();
    if (!trivyReport || !trivyReport.Results) return counts;
    trivyReport.Results.forEach(function (result) {
      (result.Vulnerabilities || []).forEach(function (v) {
        var s = String(v.Severity || 'UNKNOWN').toUpperCase();
        if (counts[s] !== undefined) counts[s]++;
        else counts.UNKNOWN++;
      });
    });
    return counts;
  }

  function sumCounts(rows) {
    var total = emptyCounts();
    rows.forEach(function (row) {
      Object.keys(total).forEach(function (k) {
        total[k] += row.counts[k] || 0;
      });
    });
    return total;
  }

  function severityCell(count, severity) {
    if (!count) return '<td class="sec-sev sec-sev--empty" data-severity="' + severity + '">—</td>';
    return '<td class="sec-sev sec-sev--' + severity.toLowerCase() + '" data-severity="' + severity + '">' + count + '</td>';
  }

  /**
   * Artifact Hub answers 200 with an empty body when a package has no security
   * report yet, and with a literal `null` when a scan ran and found nothing.
   * Response.json() throws on both, so parse from text and treat either as
   * "no data" rather than as a failure.
   */
  function fetchJson(url) {
    return fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      })
      .then(function (text) {
        var trimmed = (text || '').trim();
        if (!trimmed) return null;
        return JSON.parse(trimmed);
      });
  }

  /**
   * Called without a version, this endpoint returns the latest release along
   * with package_id and available_versions, so one request covers everything
   * the page needs.
   *
   * This used to read the chart version out of the sibling index.yaml via
   * fetchJson, but that file is YAML — parsing it as JSON failed on its first
   * token and took the whole page down with
   * "Unexpected token 'a', \"apiVersion\"... is not valid JSON".
   */
  function loadPackage(version) {
    return fetchJson(version ? AH_PACKAGE_API + '/' + version : AH_PACKAGE_API).then(function (pkg) {
      if (!pkg || !pkg.package_id || !pkg.version) {
        throw new Error('Package not found on Artifact Hub');
      }
      return pkg;
    });
  }

  function loadReport(pkg) {
    return fetchJson(
      'https://artifacthub.io/api/v1/packages/' + pkg.package_id + '/' + pkg.version + '/security-report'
    )
      // A missing report is a normal state, not a page failure: the table below
      // still renders every expected image as awaiting its scan.
      .catch(function () { return null; })
      .then(function (report) {
        return {
          version: pkg.version,
          packageId: pkg.package_id,
          summary: pkg.security_report_summary || null,
          scannedAt: pkg.security_report_created_at || null,
          report: report || {},
          listedImages: pkg.containers_images || [],
        };
      });
  }

  function findReportForImage(reportByImage, repo, tag) {
    var needle = '/' + repo + ':' + tag;
    var key = Object.keys(reportByImage).find(function (k) {
      return k.indexOf(needle) !== -1;
    });
    return key ? reportByImage[key] : null;
  }

  function formatScanTime(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts * 1000).toLocaleString();
    } catch (e) {
      return '—';
    }
  }

  function renderSummaryBar(label, counts) {
    var total = counts.CRITICAL + counts.HIGH + counts.MEDIUM + counts.LOW + counts.UNKNOWN;
    return (
      '<div class="sec-summary-card">' +
        '<div class="sec-summary-card__label">' + label + '</div>' +
        '<div class="sec-summary-card__total">' + total + ' <span>findings</span></div>' +
        '<div class="sec-summary-card__breakdown">' +
          '<span class="sec-pill sec-pill--critical">Critical ' + counts.CRITICAL + '</span>' +
          '<span class="sec-pill sec-pill--high">High ' + counts.HIGH + '</span>' +
          '<span class="sec-pill sec-pill--medium">Medium ' + counts.MEDIUM + '</span>' +
          '<span class="sec-pill sec-pill--low">Low ' + counts.LOW + '</span>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPage(data) {
    var tag = 'v' + data.version;
    var reportByImage = data.report || {};
    var rows = [];
    var listedNames = (data.listedImages || []).map(function (c) { return c.name; });

    IMAGE_CATALOG.forEach(function (section) {
      section.images.forEach(function (img) {
        var fullImage = quayImage(img.repo, tag);
        var trivy = findReportForImage(reportByImage, img.repo, tag);
        var counts = trivy ? countSeverities(trivy) : emptyCounts();
        var status = trivy ? 'scanned' : (listedNames.indexOf(img.name) >= 0 ? 'pending' : 'not-listed');
        rows.push({
          group: section.group,
          name: img.name,
          role: img.role,
          image: fullImage,
          counts: counts,
          status: status,
        });
      });
    });

    var totals = sumCounts(rows.filter(function (r) { return r.status === 'scanned'; }));
    var metaEl = document.getElementById('sec-meta');
    var summaryEl = document.getElementById('sec-summary');
    var tablesEl = document.getElementById('sec-tables');
    var statusEl = document.getElementById('sec-status');

    if (statusEl) statusEl.hidden = true;

    if (metaEl) {
      metaEl.innerHTML =
        '<p>Chart version <strong>' + data.version + '</strong> · Image tag <code>' + tag + '</code> · ' +
        'Scanned on Artifact Hub: <strong>' + formatScanTime(data.scannedAt) + '</strong> · ' +
        '<a href="' + AH_PACKAGE_WEB + '/' + data.version + '?tab=security-report" target="_blank" rel="noopener noreferrer">Open full report on Artifact Hub ↗</a></p>';
    }

    if (summaryEl) {
      summaryEl.innerHTML =
        renderSummaryBar('Combined (scanned images)', totals) +
        (data.summary
          ? renderSummaryBar('Artifact Hub package summary', {
              CRITICAL: data.summary.critical || 0,
              HIGH: data.summary.high || 0,
              MEDIUM: data.summary.medium || 0,
              LOW: data.summary.low || 0,
              UNKNOWN: data.summary.unknown || 0,
            })
          : '');
    }

    if (!tablesEl) return;

    var html = '';
    IMAGE_CATALOG.forEach(function (section) {
      var sectionRows = rows.filter(function (r) { return r.group === section.group; });
      html +=
        '<section class="doc-section">' +
          '<h2>' + section.group + '</h2>' +
          '<p class="section-lead">' + section.description + '</p>' +
          '<div class="table-scroll">' +
            '<table class="sec-table">' +
              '<thead><tr>' +
                '<th>Image</th><th>Role</th><th>Critical</th><th>High</th><th>Medium</th><th>Low</th><th>Status</th>' +
              '</tr></thead><tbody>';

      sectionRows.forEach(function (row) {
        var statusLabel =
          row.status === 'scanned' ? '<span class="sec-status sec-status--ok">Scanned</span>' :
          row.status === 'pending' ? '<span class="sec-status sec-status--pending">Awaiting Trivy scan</span>' :
          '<span class="sec-status sec-status--warn">Not in chart annotation</span>';

        html +=
          '<tr>' +
            '<td><code class="sec-image-ref">' + row.image + '</code></td>' +
            '<td>' + row.role + '</td>' +
            severityCell(row.counts.CRITICAL, 'CRITICAL') +
            severityCell(row.counts.HIGH, 'HIGH') +
            severityCell(row.counts.MEDIUM, 'MEDIUM') +
            severityCell(row.counts.LOW, 'LOW') +
            '<td>' + statusLabel + '</td>' +
          '</tr>';
      });

      html += '</tbody></table></div></section>';
    });

    tablesEl.innerHTML = html;
  }

  /* ------------------------------------------------------------------ *
   * Release-to-release comparison
   * ------------------------------------------------------------------ */

  /** Flatten a Trivy report into [{id, severity, pkg, installed, fixed}]. */
  function flattenTrivy(trivyReport) {
    var out = [];
    if (!trivyReport || !trivyReport.Results) return out;
    trivyReport.Results.forEach(function (result) {
      (result.Vulnerabilities || []).forEach(function (v) {
        if (!v.VulnerabilityID) return;
        out.push({
          id: v.VulnerabilityID,
          severity: String(v.Severity || 'UNKNOWN').toUpperCase(),
          pkg: v.PkgName || '',
          installed: v.InstalledVersion || '',
          fixed: v.FixedVersion || '',
        });
      });
    });
    return out;
  }

  /**
   * Normalise a version's scan into { imageName: [vuln, ...] }.
   *
   * Two sources, in order of preference:
   *  1. security-scans/<version>.json, produced by the security-scan workflow
   *     and committed under docs/. Artifact Hub only keeps a report for recent
   *     versions and does not currently publish one for this chart at all, so
   *     without our own scans there is nothing to compare.
   *  2. The Artifact Hub security report, keyed by full image reference.
   */
  function loadScan(version) {
    return fetchJson('security-scans/' + version + '.json')
      .then(function (local) {
        if (local && local.images) {
          return { version: version, source: 'repository scan', images: local.images, scannedAt: local.scannedAt || null };
        }
        throw new Error('no local scan');
      })
      .catch(function () {
        return loadPackage(version)
          .then(loadReport)
          .then(function (data) {
            var tag = 'v' + version;
            var images = {};
            IMAGE_CATALOG.forEach(function (section) {
              section.images.forEach(function (img) {
                var trivy = findReportForImage(data.report || {}, img.repo, tag);
                if (trivy) images[img.name] = flattenTrivy(trivy);
              });
            });
            return { version: version, source: 'Artifact Hub', images: images, scannedAt: data.scannedAt };
          });
      });
  }

  /**
   * Key on CVE *and* package, not the CVE alone: the same CVE can affect two
   * packages in one image, and fixing it in one of them does not resolve it.
   * Keying on the id alone would report it as fixed while it is still open.
   */
  function indexById(list) {
    var map = {};
    (list || []).forEach(function (v) { map[v.id + '|' + (v.pkg || '')] = v; });
    return map;
  }

  /** Collapse to one entry per CVE for display, keeping the worst severity. */
  function dedupeForDisplay(list) {
    var seen = {};
    list.forEach(function (v) {
      var prev = seen[v.id];
      if (!prev || SEVERITY_ORDER.indexOf(v.severity) < SEVERITY_ORDER.indexOf(prev.severity)) {
        seen[v.id] = v;
      }
    });
    return Object.keys(seen).map(function (k) { return seen[k]; });
  }

  var SEVERITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNKNOWN'];

  function diffScans(base, target) {
    var names = {};
    Object.keys(base.images || {}).forEach(function (n) { names[n] = true; });
    Object.keys(target.images || {}).forEach(function (n) { names[n] = true; });

    var perImage = [];
    var totals = { fixed: emptyCounts(), introduced: emptyCounts(), remaining: emptyCounts() };

    Object.keys(names).sort().forEach(function (name) {
      var b = indexById(base.images[name]);
      var t = indexById(target.images[name]);
      var fixed = [], introduced = [], remaining = [];

      Object.keys(b).forEach(function (id) {
        if (t[id]) remaining.push(b[id]);
        else fixed.push(b[id]);
      });
      Object.keys(t).forEach(function (id) {
        if (!b[id]) introduced.push(t[id]);
      });

      [['fixed', fixed], ['introduced', introduced], ['remaining', remaining]].forEach(function (pair) {
        pair[1].forEach(function (v) {
          var s = totals[pair[0]][v.severity] !== undefined ? v.severity : 'UNKNOWN';
          totals[pair[0]][s]++;
        });
      });

      // Only images that actually have something to report.
      if (fixed.length || introduced.length || remaining.length) {
        perImage.push({ name: name, fixed: fixed, introduced: introduced, remaining: remaining });
      }
    });

    return { perImage: perImage, totals: totals };
  }

  function sevRank(v) {
    var i = SEVERITY_ORDER.indexOf(v.severity);
    return i < 0 ? SEVERITY_ORDER.length : i;
  }

  function renderCveList(rawList, kind) {
    var list = dedupeForDisplay(rawList);
    if (!list.length) return '<td class="sec-sev sec-sev--empty">—</td>';
    var sorted = list.slice().sort(function (a, b) { return sevRank(a) - sevRank(b); });
    var shown = sorted.slice(0, 6).map(function (v) {
      return '<span class="sec-pill sec-pill--' + v.severity.toLowerCase() + '" title="' +
        v.pkg + ' ' + v.installed + (v.fixed ? ' → ' + v.fixed : '') + '">' + v.id + '</span>';
    }).join(' ');
    var more = sorted.length > 6 ? ' <span class="sec-more">+' + (sorted.length - 6) + ' more</span>' : '';
    return '<td class="sec-cve-cell sec-cve-cell--' + kind + '">' + shown + more + '</td>';
  }

  function renderDiff(base, target) {
    var summaryEl = document.getElementById('sec-diff-summary');
    var tablesEl = document.getElementById('sec-diff-tables');
    var statusEl = document.getElementById('sec-diff-status');

    var result = diffScans(base, target);

    if (!result.perImage.length) {
      if (summaryEl) summaryEl.innerHTML = '';
      if (tablesEl) tablesEl.innerHTML = '';
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'pf-v5-c-alert pf-m-info sec-alert';
        statusEl.innerHTML =
          '<div class="pf-v5-c-alert__title">No scan data to compare for ' + base.version +
          ' → ' + target.version + '. Neither version has a published vulnerability report yet, so there is ' +
          'nothing to diff. The <code>security-scan</code> workflow writes one per release under ' +
          '<code>docs/security-scans/</code>.</div>';
      }
      return;
    }

    if (statusEl) statusEl.hidden = true;

    if (summaryEl) {
      summaryEl.innerHTML =
        renderSummaryBar('Fixed in ' + target.version, result.totals.fixed) +
        renderSummaryBar('Introduced in ' + target.version, result.totals.introduced) +
        renderSummaryBar('Still open', result.totals.remaining);
    }

    if (!tablesEl) return;

    var html =
      '<p class="sec-diff-source">Base <strong>' + base.version + '</strong> (' + base.source + ') · ' +
      'Target <strong>' + target.version + '</strong> (' + target.source + ')</p>' +
      '<div class="table-scroll"><table class="sec-table"><thead><tr>' +
        '<th>Image</th><th>Fixed</th><th>Introduced</th><th>Still open</th>' +
      '</tr></thead><tbody>';

    result.perImage.forEach(function (row) {
      html +=
        '<tr>' +
          '<td><code class="sec-image-ref">' + row.name + '</code></td>' +
          renderCveList(row.fixed, 'fixed') +
          renderCveList(row.introduced, 'introduced') +
          renderCveList(row.remaining, 'remaining') +
        '</tr>';
    });

    tablesEl.innerHTML = html + '</tbody></table></div>';
  }

  function initDiff(versions, latest) {
    var baseSel = document.getElementById('sec-diff-base');
    var targetSel = document.getElementById('sec-diff-target');
    var runBtn = document.getElementById('sec-diff-run');
    var statusEl = document.getElementById('sec-diff-status');
    if (!baseSel || !targetSel || !runBtn) return;

    var opts = versions.map(function (v) {
      return '<option value="' + v + '">' + v + '</option>';
    }).join('');
    baseSel.innerHTML = opts;
    targetSel.innerHTML = opts;
    // Default to "previous release → latest", the comparison people want.
    targetSel.value = latest;
    baseSel.value = versions.length > 1 ? versions[versions.indexOf(latest) + 1] || versions[1] : latest;

    function run() {
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'sec-loading';
        statusEl.textContent = 'Comparing ' + baseSel.value + ' → ' + targetSel.value + '…';
      }
      document.getElementById('sec-diff-summary').innerHTML = '';
      document.getElementById('sec-diff-tables').innerHTML = '';

      Promise.all([loadScan(baseSel.value), loadScan(targetSel.value)])
        .then(function (pair) { renderDiff(pair[0], pair[1]); })
        .catch(function (err) {
          if (statusEl) {
            statusEl.hidden = false;
            statusEl.className = 'pf-v5-c-alert pf-m-warning sec-alert';
            statusEl.innerHTML = '<div class="pf-v5-c-alert__title">Could not compare versions (' +
              err.message + ').</div>';
          }
        });
    }

    runBtn.addEventListener('click', run);
    run();
  }

  function showError(message) {
    var statusEl = document.getElementById('sec-status');
    if (statusEl) {
      statusEl.hidden = false;
      statusEl.className = 'pf-v5-c-alert pf-m-warning sec-alert';
      statusEl.innerHTML =
        '<div class="pf-v5-c-alert__icon"><i class="pf-icon pf-icon-warning-triangle"></i></div>' +
        '<div class="pf-v5-c-alert__title">' + message + '</div>';
    }
  }

  function init() {
    var versionSelect = document.getElementById('sec-version');
    var refreshBtn = document.getElementById('sec-refresh');

    function refresh(selectedVersion) {
      var statusEl = document.getElementById('sec-status');
      if (statusEl) {
        statusEl.hidden = false;
        statusEl.className = 'sec-loading';
        statusEl.textContent = 'Loading vulnerability data from Artifact Hub…';
      }
      document.getElementById('sec-summary').innerHTML = '';
      document.getElementById('sec-tables').innerHTML = '';

      loadPackage(selectedVersion || null)
        .then(function (pkg) {
          if (versionSelect && !selectedVersion) versionSelect.value = pkg.version;
          return loadReport(pkg);
        })
        .then(renderPage)
        .catch(function (err) {
          showError(
            'Could not load the security report (' + err.message + '). ' +
            'New chart versions can take up to an hour to appear on Artifact Hub. ' +
            'View the <a href="' + AH_PACKAGE_WEB + '?tab=security-report">Artifact Hub security tab</a> directly.'
          );
        });
    }

    loadPackage(null)
      .then(function (pkg) {
        var versions = (pkg.available_versions || []).map(function (v) { return v.version; });
        if (versions.indexOf(pkg.version) < 0) versions.unshift(pkg.version);
        versions = versions.slice(0, 8);

        if (versionSelect) {
          versionSelect.innerHTML = versions.map(function (v) {
            return '<option value="' + v + '">' + v + '</option>';
          }).join('');
          versionSelect.value = pkg.version;
          versionSelect.addEventListener('change', function () {
            refresh(versionSelect.value);
          });
        }

        initDiff(versions, pkg.version);
        return loadReport(pkg).then(renderPage);
      })
      .catch(function (err) {
        showError(
          'Could not load the security report (' + err.message + '). ' +
          'New chart versions can take up to an hour to appear on Artifact Hub. ' +
          'View the <a href="' + AH_PACKAGE_WEB + '?tab=security-report">Artifact Hub security tab</a> directly.'
        );
      });

    if (refreshBtn) {
      refreshBtn.addEventListener('click', function () {
        refresh(versionSelect ? versionSelect.value : null);
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
