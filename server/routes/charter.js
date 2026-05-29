const express = require('express');
const router = express.Router();
const Account = require('../models/Account');
const Node = require('../models/Node');
const { renderCharter } = require('../lib/renderCharter');

/**
 * GET /api/charter/:id
 * Fetches an account and all its nodes from MongoDB,
 * then renders the Growth Charter as HTML.
 *
 * This is the core route — it produces the final document.
 */
router.get('/:id', async (req, res) => {
  try {
    const accountId = req.params.id;

    // Fetch the account
    const account = await Account.findById(accountId);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }

    // Fetch all nodes for this account
    const nodes = await Node.find({ accountId: account._id });

    if (nodes.length === 0) {
      return res.status(404).json({ error: 'No nodes found for this account' });
    }

    // Render the charter
    const charterHtml = renderCharter(account, nodes);

    res.json({
      accountId: account._id,
      companyName: account.companyName,
      charterHtml: charterHtml
    });
  } catch (err) {
    console.error('Charter rendering error:', err);
    res.status(500).json({ error: 'Failed to render charter', details: err.message });
  }
});

module.exports = router;
