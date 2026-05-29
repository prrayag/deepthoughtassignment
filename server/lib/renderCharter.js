const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

// Load render map and charter template at startup
const renderMap = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/render-map.json'), 'utf-8')
);
const charterTemplate = fs.readFileSync(
  path.join(__dirname, '../data/charter-template.md'), 'utf-8'
);

/**
 * Renders a Growth Charter from account and node data.
 *
 * Steps (from context.md):
 * 1. Build a node lookup by nodeId
 * 2. Build the verbatim table (dynamic — can't be a simple regex replacement)
 * 3. Build the placeholder map from account data, render map lookups, and companion fields
 * 4. Replace {{verbatimTable}} FIRST (before the main regex pass)
 * 5. Run the regex /\{\{(\w+)\}\}/g to replace all remaining placeholders
 * 6. Convert markdown to HTML
 *
 * @param {Object} account - The account document from MongoDB
 * @param {Array} nodes - Array of node documents for this account
 * @returns {string} Rendered HTML string
 */
function renderCharter(account, nodes) {
  // --- Step 1: Build node lookup ---
  // Create a map so we can easily access any node by its ID
  const nodeMap = {};
  for (const node of nodes) {
    nodeMap[node.nodeId] = node;
  }

  // --- GUARDRAIL: Verify all 10 required nodes are present ---
  const requiredNodes = ['K1', 'F2', 'C7', 'D1', 'D2', 'D3', 'D7', 'I3', 'I9', 'I12'];
  const missingNodes = requiredNodes.filter(id => !nodeMap[id]);
  if (missingNodes.length > 0) {
    console.warn(`WARNING: Missing nodes: ${missingNodes.join(', ')}. Charter may have unfilled placeholders.`);
  }

  // --- Helper: safe render map lookup ---
  // GUARDRAIL: render-map.json uses STRING keys ("1", "2") but seed-data stores value as NUMBER
  // We must convert to string before looking up, otherwise we get undefined
  function getRenderText(nodeId) {
    const node = nodeMap[nodeId];
    if (!node) return `[Missing node: ${nodeId}]`;

    const valueStr = String(node.value); // CRITICAL: convert number to string for lookup
    const text = renderMap[nodeId]?.[valueStr];

    if (!text) {
      console.warn(`WARNING: No render text for ${nodeId} value ${valueStr}`);
      return `[No render text for ${nodeId}]`;
    }
    return text;
  }

  // --- Helper: safe companion field access ---
  function getCompanion(nodeId, field) {
    const node = nodeMap[nodeId];
    if (!node || !node.companion) return `[Missing ${nodeId}.${field}]`;
    return node.companion[field] || `[Missing ${nodeId}.${field}]`;
  }

  // --- Step 2: Build the verbatim table ---
  // This is the dynamic "Founder's Voice" section
  // It iterates over all nodes with verbatim quotes and builds a markdown table
  const founderName = nodeMap['K1']?.companion?.name || 'the Founder';

  // Nodes that can have verbatim data: D1, D2, D3, D7, I3, I9, I12
  const verbatimNodes = ['D1', 'D2', 'D3', 'D7', 'I3', 'I9', 'I12'];
  const verbatimRows = [];

  for (const nodeId of verbatimNodes) {
    const node = nodeMap[nodeId];
    if (node && node.verbatim && node.verbatim.quote && node.verbatim.interpretation) {
      verbatimRows.push(
        `| "${node.verbatim.quote}" | ${node.verbatim.interpretation} |`
      );
    }
  }

  let verbatimTable = '';
  if (verbatimRows.length > 0) {
    verbatimTable = `| What ${founderName.split(' ')[0]} Said | What It Means |\n|---|---|\n${verbatimRows.join('\n')}`;
  } else {
    verbatimTable = '*No verbatim quotes recorded for this account.*';
  }

  // --- Step 3: Build the placeholder map ---
  // Each key here corresponds to a {{placeholder}} in the charter template
  // Values come from three sources: account record, render map, companion fields
  const placeholders = {
    // Account-level fields
    companyName: account.companyName,
    businessDescription: account.businessDescription,

    // K1 companion fields — founder identity
    founderName: getCompanion('K1', 'name'),
    founderTitle: getCompanion('K1', 'title'),
    founderBackground: getCompanion('K1', 'background'),

    // F2 — revenue (render text + companion data)
    revenueRender: getRenderText('F2'),
    revenueActual: getCompanion('F2', 'actualRevenue'),
    revenueSource: getCompanion('F2', 'revenueSource'),

    // C7 — systems maturity (render text + companion data)
    systemsRender: getRenderText('C7'),
    systemsDetail: getCompanion('C7', 'systemsInUse'),

    // D1 — KPI selection (render text only)
    kpiRender: getRenderText('D1'),

    // D2 — A-to-B clarity (render text + companion numbers)
    abClarityRender: getRenderText('D2'),
    currentValue: getCompanion('D2', 'currentValue'),
    targetValue: getCompanion('D2', 'targetValue'),

    // D3 — business unlock
    unlockRender: getRenderText('D3'),

    // D7 — founder outcome
    outcomeRender: getRenderText('D7'),

    // I3 — improvement ownership
    ownershipRender: getRenderText('I3'),

    // I9 — prior attempt learning
    priorAttemptRender: getRenderText('I9'),

    // I12 — intervention type
    interventionRender: getRenderText('I12'),

    // System-generated
    generatedDate: new Date().toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric'
    })
  };

  // --- GUARDRAIL: Check for any undefined values in placeholders ---
  for (const [key, val] of Object.entries(placeholders)) {
    if (val === undefined || val === null) {
      console.warn(`WARNING: Placeholder '${key}' resolved to ${val}. Setting to fallback.`);
      placeholders[key] = `[Missing: ${key}]`;
    }
  }

  // --- Step 4: Replace {{verbatimTable}} FIRST ---
  // IMPORTANT: context.md says to do this BEFORE the main regex pass
  // because the verbatim table content might contain {{ patterns
  let charter = charterTemplate.replace('{{verbatimTable}}', verbatimTable);

  // --- Step 5: Run the main regex replacement ---
  // The regex from context.md: /\{\{(\w+)\}\}/g
  charter = charter.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return placeholders[key] ?? match; // keep original if no match (shouldn't happen)
  });

  // --- Step 6: Convert markdown to HTML ---
  const html = marked(charter);

  return html;
}

module.exports = { renderCharter };
