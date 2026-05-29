// charter.js — Fetches and displays the rendered Growth Charter

document.addEventListener('DOMContentLoaded', loadCharter);

/**
 * Reads the account ID from URL params, fetches the rendered charter,
 * and injects the HTML into the page.
 */
async function loadCharter() {
  const params = new URLSearchParams(window.location.search);
  const accountId = params.get('id');

  const loadingDiv = document.getElementById('charter-loading');
  const errorDiv = document.getElementById('charter-error');
  const contentDiv = document.getElementById('charter-content');

  if (!accountId) {
    loadingDiv.style.display = 'none';
    errorDiv.style.display = 'block';
    errorDiv.innerHTML = '<div class="status status-error">No account ID provided. Go back to <a href="/">Home</a> and select an account.</div>';
    return;
  }

  try {
    const res = await fetch(`/api/charter/${accountId}`);

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || 'Failed to load charter');
    }

    const data = await res.json();

    // Display the rendered charter
    loadingDiv.style.display = 'none';
    contentDiv.style.display = 'block';
    contentDiv.innerHTML = data.charterHtml;

  } catch (err) {
    loadingDiv.style.display = 'none';
    errorDiv.style.display = 'block';
    errorDiv.innerHTML = `<div class="status status-error">Error: ${err.message}. <a href="/">Go back</a></div>`;
  }
}
