const express = require('express');
const router = express.Router();
const Account = require('../models/Account');
const Node = require('../models/Node');
const { extractNodesFromTranscript } = require('../lib/gemini');

// Node name lookup — maps nodeId to human-readable name
const NODE_NAMES = {
  D1: 'KPI Selection',
  D2: 'A-to-B Clarity',
  D3: 'Business Unlock',
  D7: 'Founder Outcome',
  I3: 'Improvement Ownership',
  I9: 'Prior Attempt Learning',
  I12: 'Intervention Type',
  K1: 'Decision-Maker Identification',
  F2: 'Revenue Scale',
  C7: 'Systems Maturity'
};

/**
 * POST /api/extract
 * Receives a transcript, calls Gemini to extract nodes,
 * saves the new account + nodes to MongoDB, returns the result.
 *
 * Request body: { transcript: "..." }
 * Response: { accountId, extractedData, message }
 */
router.post('/', async (req, res) => {
  try {
    const { transcript } = req.body;

    if (!transcript || transcript.trim().length < 50) {
      return res.status(400).json({
        error: 'Transcript is required and must be at least 50 characters'
      });
    }

    // Call Gemini API to extract nodes
    const extracted = await extractNodesFromTranscript(transcript);

    // Save the account
    const account = await Account.create({
      companyName: extracted.account.companyName || 'Unknown Company',
      businessDescription: extracted.account.businessDescription || ''
    });

    // Save each extracted node
    const nodeIds = Object.keys(extracted.nodes);
    for (const nodeId of nodeIds) {
      const nodeData = extracted.nodes[nodeId];

      // Skip if the LLM couldn't determine this node
      if (nodeData.value === null || nodeData.value === undefined) {
        console.log(`Skipping node ${nodeId} — not surfaced in transcript`);
        continue;
      }

      await Node.create({
        accountId: account._id,
        nodeId: nodeId,
        name: NODE_NAMES[nodeId] || nodeId,
        value: nodeData.value,
        companion: nodeData.companion || {},
        verbatim: {
          quote: nodeData.evidence || '',
          interpretation: nodeData.evidence ? `Extracted from transcript by AI` : ''
        },
        scoredBy: 'gemini-extraction'
      });
    }

    res.json({
      message: `Extracted and saved: ${account.companyName}`,
      accountId: account._id,
      extractedData: extracted
    });
  } catch (err) {
    console.error('Extraction error:', err);
    res.status(500).json({
      error: 'Failed to extract nodes from transcript',
      details: err.message
    });
  }
});

module.exports = router;
