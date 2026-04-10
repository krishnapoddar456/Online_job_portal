// routes/applications.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ── POST /api/applications  (apply for job) ──────────────
router.post('/', (req, res) => {
  const { job_id, jobseeker_id, cover_letter } = req.body;
  if (!job_id || !jobseeker_id) {
    return res.status(400).json({ success: false, message: 'Job ID and Jobseeker ID are required.' });
  }
  // Check duplicate
  db.query('SELECT id FROM applications WHERE job_id=? AND jobseeker_id=?', [job_id, jobseeker_id], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    if (results.length > 0) return res.status(409).json({ success: false, message: 'You have already applied for this job.' });

    db.query('INSERT INTO applications (job_id, jobseeker_id, cover_letter) VALUES (?,?,?)',
      [job_id, jobseeker_id, cover_letter || null], (err2, result) => {
        if (err2) return res.status(500).json({ success: false, message: 'Application failed.' });
        res.status(201).json({ success: true, message: 'Application submitted successfully!' });
      });
  });
});

// ── GET /api/applications/jobseeker/:id ──────────────────
router.get('/jobseeker/:id', (req, res) => {
  const sql = `SELECT a.*, j.title, j.city, j.state, j.ctc, j.job_type,
               u.company_name, u.full_name as employer_name
               FROM applications a
               JOIN jobs j ON a.job_id = j.id
               JOIN users u ON j.employer_id = u.id
               WHERE a.jobseeker_id = ?
               ORDER BY a.applied_at DESC`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    res.json({ success: true, applications: results });
  });
});

// ── GET /api/applications/job/:jobId  (employer view) ────
router.get('/job/:jobId', (req, res) => {
  const sql = `SELECT a.*, u.full_name, u.email, u.phone, u.state, u.city, u.profile_summary, u.resume_url
               FROM applications a
               JOIN users u ON a.jobseeker_id = u.id
               WHERE a.job_id = ?
               ORDER BY a.applied_at DESC`;
  db.query(sql, [req.params.jobId], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    res.json({ success: true, applications: results });
  });
});

// ── PUT /api/applications/:id/status  (update status) ────
router.put('/:id/status', (req, res) => {
  const { status } = req.body;
  const validStatuses = ['Pending','Reviewed','Shortlisted','Rejected','Selected'];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value.' });
  }
  db.query('UPDATE applications SET status=? WHERE id=?', [status, req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Status update failed.' });
    res.json({ success: true, message: 'Application status updated.' });
  });
});

module.exports = router;
