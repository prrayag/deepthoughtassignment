const express = require('express');
const router = express.Router();
const Account = require('../models/Account');

/**
 * GET /api/accounts
 * Returns all accounts in the database (id + companyName).
 * Used to populate the account selector dropdown on the frontend.
 */
router.get('/', async (req, res) => {
  try {
    const accounts = await Account.find({}, 'companyName businessDescription createdAt')
      .sort({ createdAt: -1 });

    res.json(accounts);
  } catch (err) {
    console.error('Error fetching accounts:', err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

module.exports = router;
