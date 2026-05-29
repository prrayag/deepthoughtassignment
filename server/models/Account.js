const mongoose = require('mongoose');

// Account schema — represents one company in the CRM
// Based on the MongoDB schema from context.md
const accountSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  businessDescription: {
    type: String,
    trim: true
  }
}, {
  timestamps: true // adds createdAt and updatedAt automatically
});

module.exports = mongoose.model('Account', accountSchema);
