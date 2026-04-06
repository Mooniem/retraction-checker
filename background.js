// background.js v2.0

const tabState = {};

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const tabId = sender.tab?.id;

  if (msg.type === 'GET_TAB_STATE') {
    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
      sendResponse(tabState[tabs[0]?.id] || { status: 'unknown' });
    });
    return true;
  }

  if (!tabId) return;

  if (msg.type === 'DOI_FOUND') {
    tabState[tabId] = { status: 'checking', doi: msg.doi };
    chrome.action.setBadgeText({ text: '…', tabId });
    chrome.action.setBadgeBackgroundColor({ color: '#1e3a5f', tabId });
  }

  if (msg.type === 'CHECK_RESULT') {
    const r = msg.result;
    tabState[tabId] = {
      status: r.retracted ? 'retracted' : (msg.citationTotal > 0 ? 'scanning' : 'ok'),
      result: r,
      citationTotal: msg.citationTotal || 0,
      citationSummary: null,
    };
    if (r.retracted) {
      chrome.action.setBadgeText({ text: '✕', tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#991b1b', tabId });
    } else {
      chrome.action.setBadgeText({ text: '…', tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#92400e', tabId });
    }
  }

  if (msg.type === 'CITATION_PROGRESS') {
    if (tabState[tabId]) {
      tabState[tabId].citationSummary = msg.citationSummary;
      tabState[tabId].status = 'scanning';
    }
  }

  if (msg.type === 'CITATION_RESULT') {
    const cs = msg.citationSummary;
    const r = msg.result;
    tabState[tabId] = {
      status: r.retracted ? 'retracted' : 'ok',
      result: r,
      citationTotal: cs.total,
      citationSummary: cs,
    };
    if (r.retracted) {
      chrome.action.setBadgeText({ text: '✕', tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#991b1b', tabId });
    } else if (cs.retractedCount > 0) {
      chrome.action.setBadgeText({ text: `${cs.retractedCount}`, tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#b45309', tabId });
    } else {
      chrome.action.setBadgeText({ text: '✓', tabId });
      chrome.action.setBadgeBackgroundColor({ color: '#166534', tabId });
    }
  }
});

chrome.tabs.onRemoved.addListener(tabId => { delete tabState[tabId]; });
