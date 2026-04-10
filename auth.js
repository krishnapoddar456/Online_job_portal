// routes/auth.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ── POST /api/auth/register ──────────────────────────────
router.post('/register', (req, res) => {
  const { full_name, email, password, role, phone, state, city,
          profile_summary, company_name, company_website } = req.body;

  // Validation
  if (!full_name || !email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Full name, email, password and role are required.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid email format.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }
  if (role === 'employer' && !company_name) {
    return res.status(400).json({ success: false, message: 'Company name is required for employer.' });
  }
  if (!state || !city) {
    return res.status(400).json({ success: false, message: 'State and city are required.' });
  }

  // Check duplicate email
  db.query('SELECT id FROM users WHERE email = ?', [email], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    if (results.length > 0) {
      return res.status(409).json({ success: false, message: 'Email already registered.' });
    }

    // Store plain text password as required
    const sql = `INSERT INTO users (full_name, email, password, role, phone, state, city,
                  profile_summary, company_name, company_website)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const values = [full_name, email, password, role, phone || null, state, city,
                    profile_summary || null, company_name || null, company_website || null];

    db.query(sql, values, (err2, result) => {
      if (err2) return res.status(500).json({ success: false, message: 'Registration failed.' });
      res.status(201).json({ success: true, message: 'Registration successful!', userId: result.insertId });
    });
  });
});

// ── POST /api/auth/login ─────────────────────────────────
router.post('/login', (req, res) => {
  const { email, password, role } = req.body;

  // Validation
  if (!email || !password || !role) {
    return res.status(400).json({ success: false, message: 'Email, password and role are required.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ success: false, message: 'Invalid email format.' });
  }

  db.query('SELECT * FROM users WHERE email = ? AND role = ?', [email, role], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    if (results.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or role.' });
    }

    const user = results[0];

    // Plain text password comparison
    if (user.password !== password) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Contact admin.' });
    }

    // Remove password from response
    const { password: pwd, ...userInfo } = user;
    res.json({ success: true, message: 'Login successful!', user: userInfo });
  });
});

// ── GET /api/auth/profile/:id ────────────────────────────
router.get('/profile/:id', (req, res) => {
  db.query('SELECT id, full_name, email, role, phone, state, city, profile_summary, company_name, company_website, resume_url, created_at FROM users WHERE id = ?',
    [req.params.id], (err, results) => {
      if (err) return res.status(500).json({ success: false, message: 'DB Error' });
      if (results.length === 0) return res.status(404).json({ success: false, message: 'User not found.' });
      res.json({ success: true, user: results[0] });
    });
});

// ── PUT /api/auth/profile/:id ────────────────────────────
router.put('/profile/:id', (req, res) => {
  const { full_name, phone, state, city, profile_summary, company_name, company_website } = req.body;
  if (!state || !city) {
    return res.status(400).json({ success: false, message: 'State and city are required.' });
  }
  const sql = `UPDATE users SET full_name=?, phone=?, state=?, city=?, profile_summary=?, company_name=?, company_website=? WHERE id=?`;
  db.query(sql, [full_name, phone, state, city, profile_summary, company_name, company_website, req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Update failed.' });
    res.json({ success: true, message: 'Profile updated successfully.' });
  });
});

module.exports = router;
