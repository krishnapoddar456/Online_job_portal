// routes/jobs.js
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Indian States list (server-side validation)
const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh',
  'Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka',
  'Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram',
  'Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana',
  'Tripura','Uttar Pradesh','Uttarakhand','West Bengal',
  'Andaman and Nicobar Islands','Chandigarh','Dadra and Nagar Haveli',
  'Daman and Diu','Delhi','Jammu and Kashmir','Ladakh','Lakshadweep','Puducherry'
];

// ── GET /api/jobs  (with filters) ───────────────────────
router.get('/', (req, res) => {
  const { state, city, job_type, keyword } = req.query;
  let sql = `SELECT j.*, u.full_name as employer_name, u.company_name
             FROM jobs j JOIN users u ON j.employer_id = u.id
             WHERE j.is_active = 1`;
  const params = [];
  if (state)    { sql += ' AND j.state = ?';           params.push(state); }
  if (city)     { sql += ' AND j.city LIKE ?';         params.push(`%${city}%`); }
  if (job_type) { sql += ' AND j.job_type = ?';        params.push(job_type); }
  if (keyword)  { sql += ' AND (j.title LIKE ? OR j.skills_required LIKE ?)';
                  params.push(`%${keyword}%`, `%${keyword}%`); }
  sql += ' ORDER BY j.created_at DESC';
  db.query(sql, params, (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    res.json({ success: true, jobs: results });
  });
});

// ── GET /api/jobs/:id ────────────────────────────────────
router.get('/:id', (req, res) => {
  const sql = `SELECT j.*, u.full_name as employer_name, u.company_name, u.company_website
               FROM jobs j JOIN users u ON j.employer_id = u.id WHERE j.id = ?`;
  db.query(sql, [req.params.id], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'DB Error' });
    if (results.length === 0) return res.status(404).json({ success: false, message: 'Job not found.' });
    res.json({ success: true, job: results[0] });
  });
});

// ── GET /api/jobs/employer/:employerId ───────────────────
router.get('/employer/:employerId', (req, res) => {
  db.query('SELECT * FROM jobs WHERE employer_id = ? ORDER BY created_at DESC',
    [req.params.employerId], (err, results) => {
      if (err) return res.status(500).json({ success: false, message: 'DB Error' });
      res.json({ success: true, jobs: results });
    });
});

// ── POST /api/jobs  (employer posts job) ────────────────
router.post('/', (req, res) => {
  const { employer_id, title, description, requirements, job_type,
          experience_required, salary_min, salary_max, ctc,
          state, city, skills_required, vacancies, deadline } = req.body;

  // Validation
  if (!employer_id || !title || !description || !state || !city) {
    return res.status(400).json({ success: false, message: 'Employer ID, title, description, state and city are required.' });
  }
  if (!INDIAN_STATES.includes(state)) {
    return res.status(400).json({ success: false, message: 'Please select a valid Indian state.' });
  }
  if (!city || city.trim().length < 2) {
    return res.status(400).json({ success: false, message: 'City name must be at least 2 characters.' });
  }
  if (salary_min && salary_max && Number(salary_min) > Number(salary_max)) {
    return res.status(400).json({ success: false, message: 'Minimum salary cannot exceed maximum salary.' });
  }

  const sql = `INSERT INTO jobs (employer_id, title, description, requirements, job_type,
               experience_required, salary_min, salary_max, ctc, state, city,
               skills_required, vacancies, deadline)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  const values = [employer_id, title, description, requirements, job_type,
                  experience_required, salary_min, salary_max, ctc,
                  state, city, skills_required, vacancies || 1, deadline || null];

  db.query(sql, values, (err, result) => {
    if (err) return res.status(500).json({ success: false, message: 'Failed to post job.' });
    res.status(201).json({ success: true, message: 'Job posted successfully!', jobId: result.insertId });
  });
});

// ── PUT /api/jobs/:id ────────────────────────────────────
router.put('/:id', (req, res) => {
  const { title, description, requirements, job_type, experience_required,
          salary_min, salary_max, ctc, state, city, skills_required, vacancies, deadline, is_active } = req.body;

  if (state && !INDIAN_STATES.includes(state)) {
    return res.status(400).json({ success: false, message: 'Please select a valid Indian state.' });
  }

  const sql = `UPDATE jobs SET title=?, description=?, requirements=?, job_type=?,
               experience_required=?, salary_min=?, salary_max=?, ctc=?, state=?, city=?,
               skills_required=?, vacancies=?, deadline=?, is_active=? WHERE id=?`;
  const values = [title, description, requirements, job_type, experience_required,
                  salary_min, salary_max, ctc, state, city, skills_required,
                  vacancies, deadline, is_active ?? 1, req.params.id];

  db.query(sql, values, (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Update failed.' });
    res.json({ success: true, message: 'Job updated successfully.' });
  });
});

// ── DELETE /api/jobs/:id ─────────────────────────────────
router.delete('/:id', (req, res) => {
  db.query('DELETE FROM jobs WHERE id = ?', [req.params.id], (err) => {
    if (err) return res.status(500).json({ success: false, message: 'Delete failed.' });
    res.json({ success: true, message: 'Job deleted successfully.' });
  });
});

module.exports = router;
