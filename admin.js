// routes/admin.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ── GET /api/admin/dashboard ─────────────────────────────
router.get('/dashboard', (req, res) => {
  const queries = {
    totalUsers:        'SELECT COUNT(*) AS count FROM users WHERE role != "admin"',
    totalJobSeekers:   'SELECT COUNT(*) AS count FROM users WHERE role = "jobseeker"',
    totalEmployers:    'SELECT COUNT(*) AS count FROM users WHERE role = "employer"',
    totalJobs:         'SELECT COUNT(*) AS count FROM jobs',
    activeJobs:        'SELECT COUNT(*) AS count FROM jobs WHERE is_active = 1',
    totalApplications: 'SELECT COUNT(*) AS count FROM applications'
  };
  const stats = {};
  const keys = Object.keys(queries);
  let completed = 0;
  keys.forEach(key => {
    db.query(queries[key], (err, results) => {
      if (!err) stats[key] = results[0].count;
      completed++;
      if (completed === keys.length) {
        res.json({ success: true, stats });
      }
    });
  });
});

// ── GET /api/admin/users ─────────────────────────────────
router.get('/users', (req, res) => {
  db.query('SELECT id, full_name, email, role, phone, state, city, company_name, is_active, created_at FROM users ORDER BY created_at DESC',
    (err, results) => {
      if (err) return res.status(500).json({ success: false, message: 'DB Error' });
      res.json({ success: true, users: results });
    });
});

// ── PUT /api/admin/users/:id/toggle ──────────────────────
router.put('/users/:id/toggle', (req, res) => {
  db.query('UPDATE users SET is_active = !is_active WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Toggle failed.' });
    res.json({ success: true, message: 'User status updated.' });
  });
});

// ── DELETE /api/admin/users/:id ──────────────────────────
router.delete('/users/:id', (req, res) => {
  db.query('DELETE FROM users WHERE id = ? AND role != "admin"', [req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Delete failed.' });
    res.json({ success: true, message: 'User deleted.' });
  });
});

// ── GET /api/admin/jobs ───────────────────────────────────
router.get('/jobs', (req, res) => {
  const sql = `SELECT j.*, u.full_name as employer_name, u.company_name
               FROM jobs j JOIN users u ON j.employer_id = u.id
               ORDER BY j.created_at DESC`;
  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    res.json({ success: true, jobs: results });
  });
});

// ── PUT /api/admin/jobs/:id/toggle ────────────────────────
router.put('/jobs/:id/toggle', (req, res) => {
  db.query('UPDATE jobs SET is_active = !is_active WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Toggle failed.' });
    res.json({ success: true, message: 'Job status updated.' });
  });
});

// ── GET /api/admin/contacts ──────────────────────────────
router.get('/contacts', (req, res) => {
  db.query('SELECT * FROM contacts ORDER BY submitted_at DESC', (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    res.json({ success: true, contacts: results });
  });
});

module.exports = router;
