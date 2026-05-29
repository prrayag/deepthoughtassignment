const express = require('express');
const router = express.Router();
const path = require('path');
const Account = require('../models/Account');
const Node = require('../models/Node');

// Load seed data from the assignment's JSON file
const seedData = require('../data/seed-data.json');

/**
 * POST /api/seed
 * Loads seed-data.json into MongoDB (one account + its 10 nodes).
 * Idempotent — if "Sureflow Formulations" already exists, skips.
 */
router.post('/', async (req, res) => {
  try {
    // Check if already seeded
    const existing = await Account.findOne({ companyName: seedData.account.companyName });
    if (existing) {
      return res.json({
        message: 'Database already seeded',
        accountId: existing._id,
        alreadyExists: true
      });
    }

    // Create the account
    const account = await Account.create({
      companyName: seedData.account.companyName,
      businessDescription: seedData.account.businessDescription
    });

    // Create all nodes, linking each to the account
    const nodePromises = seedData.nodes.map(nodeData => {
      return Node.create({
        accountId: account._id,
        nodeId: nodeData.nodeId,
        name: nodeData.name,
        value: nodeData.value,
        companion: nodeData.companion || {},
        verbatim: nodeData.verbatim || { quote: '', interpretation: '' },
        scoredBy: nodeData.scoredBy || ''
      });
    });

    await Promise.all(nodePromises);

    console.log(`Seeded account: ${account.companyName} with ${seedData.nodes.length} nodes`);

    res.json({
      message: `Seeded successfully: ${account.companyName}`,
      accountId: account._id,
      nodeCount: seedData.nodes.length
    });
  } catch (err) {
    console.error('Seed error:', err);
    res.status(500).json({ error: 'Failed to seed database', details: err.message });
  }
});

module.exports = router;
