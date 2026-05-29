require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // large limit for transcript text
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api/seed', require('./routes/seed'));
app.use('/api/accounts', require('./routes/accounts'));
app.use('/api/charter', require('./routes/charter'));
app.use('/api/extract', require('./routes/extract'));

// Connect to MongoDB and start server
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/growth-charter';

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`  - Seed data:  POST http://localhost:${PORT}/api/seed`);
      console.log(`  - Accounts:   GET  http://localhost:${PORT}/api/accounts`);
      console.log(`  - Charter:    GET  http://localhost:${PORT}/api/charter/:id`);
      console.log(`  - Extract:    POST http://localhost:${PORT}/api/extract`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    console.error('Make sure MongoDB is running locally or update MONGODB_URI in .env');
    process.exit(1);
  });
