const mongoose = require('mongoose');

// Node schema — one classification dimension per account
// Each node has exactly 8 possible values (1-8)
// Companion fields are node-specific free-text data
// Verbatim fields capture the founder's actual words
const nodeSchema = new mongoose.Schema({
  accountId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Account',
    required: true
  },
  nodeId: {
    type: String,
    required: true,
    trim: true
    // e.g., 'D1', 'K1', 'F2', 'I3' etc.
  },
  name: {
    type: String,
    required: true,
    trim: true
    // human-readable name like "KPI Selection"
  },
  value: {
    type: Number,
    required: true,
    min: 1,
    max: 8
  },
  companion: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
    // node-specific fields, e.g. K1 has name/title/background
    // F2 has actualRevenue/revenueSource
  },
  verbatim: {
    quote: { type: String, default: '' },
    interpretation: { type: String, default: '' }
  },
  scoredBy: {
    type: String,
    default: ''
  },
  scoredAt: {
    type: Date,
    default: Date.now
  }
});

// Compound unique index — one value per node per account
// This prevents duplicate node entries for the same account
nodeSchema.index({ accountId: 1, nodeId: 1 }, { unique: true });

module.exports = mongoose.model('Node', nodeSchema);
