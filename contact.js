// routes/contact.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.post('/', (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }
  db.query('INSERT INTO contacts (name, email, message) VALUES (?,?,?)', [name, email, message], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Failed to submit.' });
    res.json({ success: true, message: 'Message submitted successfully!' });
  });
});

module.exports = router;
