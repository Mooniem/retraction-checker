// popup.js v2.0

// ─── Tab switching ─────────────────────────────────────────────────────
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// ─── Paper tab ────────────────────────────────────────────────────────
function renderPaperTab(state) {
  const container = document.getElementById('paper-status');

  if (!state || state.status === 'unknown') {
    container.innerHTML = `
      <div class="status-card" style="margin:12px;">
        <div class="status-header">
          <div class="status-icon unknown">📄</div>
          <div>
            <div class="status-label unknown">No Paper Detected</div>
            <div class="status-sub">Navigate to a research article</div>
          </div>
        </div>
      </div>`;
    return;
  }

  if (state.status === 'checking') {
    container.innerHTML = `
      <div class="status-card scanning" style="margin:12px;">
        <div class="status-header">
          <div class="status-icon scanning"><div class="spinner"></div></div>
          <div>
            <div class="status-label scanning">Checking Paper…</div>
            <div class="status-sub">Querying CrossRef database</div>
          </div>
        </div>
      </div>`;
    return;
  }

  const result = state.result;
  if (!result) return;

  const isRetracted = result.retracted;
  const isScanning = state.status === 'scanning';
  const cardClass = isRetracted ? 'retracted' : isScanning ? 'scanning' : 'ok';
  const iconChar = isRetracted ? '⚠️' : isScanning ? '<div class="spinner"></div>' : '✅';
  const label = isRetracted ? 'Retracted' : isScanning ? 'Scanning Citations…' : 'Not Retracted';
  const sub = isRetracted
    ? (result.details?.reason || 'This paper has been retracted.')
    : isScanning
      ? `Checking ${state.citationTotal} cited papers for retractions…`
      : 'No retraction notice found in CrossRef database.';

  const info = result.details || result.paperInfo;
  let detailRows = `
    <div class="detail-row">
      <div class="detail-label">DOI</div>
      <div class="detail-value doi-value">${result.doi}</div>
    </div>`;

  if (info?.title) detailRows += `
    <div class="detail-row">
      <div class="detail-label">Title</div>
      <div class="detail-value">${info.title}</div>
    </div>`;

  if (info?.journal) detailRows += `
    <div class="detail-row">
      <div class="detail-label">Journal</div>
      <div class="detail-value">${info.journal}${info.year ? ' · ' + info.year : ''}</div>
    </div>`;

  if (info?.authors) detailRows += `
    <div class="detail-row">
      <div class="detail-label">Authors</div>
      <div class="detail-value">${info.authors}</div>
    </div>`;

  if (result.details?.notice_url) detailRows += `
    <div class="detail-row">
      <div class="detail-label">Retraction Notice</div>
      <a href="${result.details.notice_url}" target="_blank" class="notice-link">View official notice →</a>
    </div>`;

  container.innerHTML = `
    <div class="status-card ${cardClass}" style="margin:12px;">
      <div class="status-header">
        <div class="status-icon ${cardClass}">${iconChar}</div>
        <div>
          <div class="status-label ${cardClass}">${label}</div>
          <div class="status-sub">${sub}</div>
        </div>
      </div>
      <div class="detail-section">${detailRows}</div>
    </div>`;
}

// ─── Citations tab ────────────────────────────────────────────────────
function renderCitationsTab(state) {
  const container = document.getElementById('citations-content');
  const badge = document.getElementById('cite-badge');

  if (!state?.result) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📚</div>
        <div class="empty-text">Open a research paper to scan<br>its cited references</div>
      </div>`;
    badge.style.display = 'none';
    return;
  }

  const cs = state.citationSummary;
  const isScanning = state.status === 'scanning' || state.status === 'checking';
  const total = state.citationTotal || 0;
  const checked = cs?.checked || 0;
  const retractedCount = cs?.retractedCount || 0;
  const pct = total > 0 ? Math.round((checked / total) * 100) : 0;

  // Update badge
  if (retractedCount > 0) {
    badge.textContent = retractedCount;
    badge.style.display = 'inline';
  } else {
    badge.style.display = 'none';
  }

  // No references found
  if (total === 0 && !isScanning) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <div class="empty-text">CrossRef did not return a reference<br>list for this paper.<br><br>
          <span style="font-size:10px;opacity:0.6;">Many publishers don't deposit references.<br>Try journals like PLOS, eLife, or Springer.</span>
        </div>
      </div>`;
    return;
  }

  // Summary block
  const summaryStatusColor = retractedCount > 0 ? '#f87171' : isScanning ? '#60a5fa' : '#4ade80';
  const summaryStatus = retractedCount > 0
    ? `⚠️ ${retractedCount} retracted citation${retractedCount > 1 ? 's' : ''} found`
    : isScanning ? 'Scanning in progress…' : '✅ All checked citations are clean';

  container.innerHTML = `
    <div class="cite-summary">
      <div class="cite-stats">
        <div class="cite-stat">
          <div class="cite-stat-num ${retractedCount > 0 ? 'red' : 'muted'}">${retractedCount}</div>
          <div class="cite-stat-label">Retracted</div>
        </div>
        <div class="cite-divider"></div>
        <div class="cite-stat">
          <div class="cite-stat-num muted">${checked}</div>
          <div class="cite-stat-label">Checked</div>
        </div>
        <div class="cite-divider"></div>
        <div class="cite-stat">
          <div class="cite-stat-num muted">${total}</div>
          <div class="cite-stat-label">Total Refs</div>
        </div>
      </div>
      ${isScanning ? `
        <div class="progress-wrap">
          <div class="progress-bar"><div class="progress-fill" id="popup-progress" style="width:${pct}%"></div></div>
          <div class="progress-label" id="popup-progress-label">Scanning… ${checked} / ${total}</div>
        </div>` : ''}
      <div style="font-size:11px;color:${summaryStatusColor};margin-top:${isScanning ? '8px' : '0'};">${summaryStatus}</div>
    </div>
    <div class="cite-list" id="retracted-cite-list"></div>`;

  // Retracted citations list
  const listContainer = document.getElementById('retracted-cite-list');
  if (cs?.retractedItems?.length > 0) {
    listContainer.innerHTML = cs.retractedItems.map(r => `
      <div class="cite-item">
        <div class="cite-item-title">${r.paperInfo?.title || 'Unknown title'}</div>
        <div class="cite-item-meta">
          ${r.paperInfo?.journal ? `📰 ${r.paperInfo.journal}` : ''}
          ${r.paperInfo?.year ? ` · ${r.paperInfo.year}` : ''}
          ${r.details?.notice_url
            ? ` · <a href="${r.details.notice_url}" target="_blank" class="notice-link">View notice →</a>`
            : ` · <a href="https://doi.org/${r.doi}" target="_blank" class="notice-link">doi.org →</a>`}
        </div>
        <div class="cite-item-reason">⚠ ${r.details?.reason || 'Retracted'}</div>
        <div class="cite-item-doi">${r.doi}</div>
      </div>`).join('');
  }
}

// ─── Render both tabs ─────────────────────────────────────────────────
function render(state) {
  renderPaperTab(state);
  renderCitationsTab(state);
}

// ─── Init ─────────────────────────────────────────────────────────────
async function init() {
  const { alwaysShow } = await chrome.storage.local.get('alwaysShow');
  document.getElementById('alwaysShow').checked = !!alwaysShow;

  chrome.runtime.sendMessage({ type: 'GET_TAB_STATE' }, state => {
    render(state || { status: 'unknown' });
  });
}

// Listen for live updates from content script (via background)
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'CITATION_PROGRESS' || msg.type === 'CITATION_RESULT') {
    render({
      status: msg.type === 'CITATION_RESULT' ? (msg.result.retracted ? 'retracted' : 'ok') : 'scanning',
      result: msg.result,
      citationTotal: msg.citationSummary.total,
      citationSummary: msg.citationSummary,
    });
  }
});

// Settings toggle
document.getElementById('alwaysShow').addEventListener('change', e => {
  chrome.storage.local.set({ alwaysShow: e.target.checked });
});

// Clear cache
document.getElementById('clearCache').addEventListener('click', async () => {
  const all = await chrome.storage.local.get(null);
  const keys = Object.keys(all).filter(k => k.startsWith('rc2_'));
  await chrome.storage.local.remove(keys);
  const btn = document.getElementById('clearCache');
  btn.textContent = `Cleared ${keys.length}!`;
  setTimeout(() => btn.textContent = 'Clear cache', 2000);
});

init();
