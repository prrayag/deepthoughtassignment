// main.js — Homepage logic (seed database + account selection)

// Load accounts on page load
document.addEventListener('DOMContentLoaded', loadAccounts);

/**
 * Seeds the database with sample data (Sureflow Formulations).
 * Calls POST /api/seed and shows the result.
 */
async function seedDatabase() {
  const btn = document.getElementById('seed-btn');
  const statusDiv = document.getElementById('seed-status');

  btn.disabled = true;
  btn.textContent = 'Seeding...';
  statusDiv.innerHTML = '';

  try {
    const res = await fetch('/api/seed', { method: 'POST' });
    const data = await res.json();

    if (res.ok) {
      const cssClass = data.alreadyExists ? 'status-info' : 'status-success';
      statusDiv.innerHTML = `<div class="status ${cssClass}">${data.message}</div>`;
      // Refresh the accounts list
      loadAccounts();
    } else {
      statusDiv.innerHTML = `<div class="status status-error">Error: ${data.error}</div>`;
    }
  } catch (err) {
    statusDiv.innerHTML = `<div class="status status-error">Network error: ${err.message}</div>`;
  }

  btn.disabled = false;
  btn.textContent = 'Seed Database';
}

/**
 * Fetches all accounts and populates the dropdown.
 */
async function loadAccounts() {
  const select = document.getElementById('account-select');
  const viewBtn = document.getElementById('view-btn');

  try {
    const res = await fetch('/api/accounts');
    const accounts = await res.json();

    // Clear existing options (keep the default one)
    select.innerHTML = '<option value="">-- Select an account --</option>';

    for (const acc of accounts) {
      const option = document.createElement('option');
      option.value = acc._id;
      option.textContent = acc.companyName;
      select.appendChild(option);
    }

    // Enable the view button when an account is selected
    select.addEventListener('change', () => {
      viewBtn.disabled = !select.value;
    });
  } catch (err) {
    console.error('Failed to load accounts:', err);
  }
}

/**
 * Navigates to the charter page for the selected account.
 */
function viewCharter() {
  const select = document.getElementById('account-select');
  const accountId = select.value;
  if (accountId) {
    window.location.href = `/charter.html?id=${accountId}`;
  }
}
