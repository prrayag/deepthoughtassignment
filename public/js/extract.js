// extract.js — Part B: Transcript node extraction via Gemini

let extractedAccountId = null; // Store the new account ID after extraction

/**
 * Sends the transcript to the backend, which calls Gemini to extract nodes.
 * Shows the extracted results for review.
 */
async function extractNodes() {
  const transcript = document.getElementById('transcript-input').value.trim();
  const btn = document.getElementById('extract-btn');
  const statusDiv = document.getElementById('extract-status');
  const resultsDiv = document.getElementById('extract-results');
  const previewDiv = document.getElementById('nodes-preview');

  if (!transcript || transcript.length < 50) {
    statusDiv.innerHTML = '<div class="status status-error">Please paste a transcript (at least 50 characters)</div>';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Extracting... (this may take 10-15 seconds)';
  statusDiv.innerHTML = '<div class="status status-info">Calling Gemini API to extract node values...</div>';
  resultsDiv.style.display = 'none';

  try {
    const res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error + (data.details ? ': ' + data.details : ''));
    }

    extractedAccountId = data.accountId;

    // Show success
    statusDiv.innerHTML = `<div class="status status-success">${data.message}</div>`;

    // Build the nodes preview
    const nodes = data.extractedData.nodes;
    let previewHtml = '';
    for (const [nodeId, nodeData] of Object.entries(nodes)) {
      previewHtml += `
        <div class="node-item">
          <strong>${nodeId}</strong>
          <span>Value: ${nodeData.value !== null ? nodeData.value : 'Not surfaced'}</span>
        </div>
      `;
      if (nodeData.evidence) {
        previewHtml += `<div style="font-size: 0.8rem; color: #666; padding: 2px 0 8px 0;">"${nodeData.evidence.substring(0, 100)}..."</div>`;
      }
    }

    previewDiv.innerHTML = `
      <h4>${data.extractedData.account.companyName}</h4>
      <p style="color: #666; font-size: 0.85rem;">${data.extractedData.account.businessDescription}</p>
      <hr style="margin: 10px 0;">
      ${previewHtml}
    `;
    resultsDiv.style.display = 'block';

  } catch (err) {
    statusDiv.innerHTML = `<div class="status status-error">Extraction failed: ${err.message}</div>`;
  }

  btn.disabled = false;
  btn.textContent = 'Extract Nodes';
}

/**
 * Navigates to the charter page for the newly extracted account.
 */
function viewExtractedCharter() {
  if (extractedAccountId) {
    window.location.href = `/charter.html?id=${extractedAccountId}`;
  }
}
