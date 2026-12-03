const express = require('express');
const Student = require('../models/Student');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Every student route needs a logged-in user; writes also need the admin role.
router.use(requireAuth);

const EDITABLE_FIELDS = ['name', 'email', 'age', 'marks', 'city', 'department'];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function pickFields(body) {
  const data = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

function handleSaveError(err, res, next) {
  if (err && err.code === 11000) {
    return res.status(409).json({ error: 'A student with this email already exists.' });
  }
  if (err && err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(' ');
    return res.status(400).json({ error: message || 'The student data is invalid.' });
  }
  if (err && err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid id.' });
  }
  next(err);
}

// GET /api/students - list with search, filters, sorting and pagination
router.get('/', async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.city) filter.city = new RegExp(escapeRegex(req.query.city.trim()), 'i');
    if (req.query.department) filter.department = new RegExp(escapeRegex(req.query.department.trim()), 'i');

    if (req.query.marksGt !== undefined) {
      const marksGt = Number(req.query.marksGt);
      if (Number.isNaN(marksGt)) return res.status(400).json({ error: 'marksGt must be a number.' });
      filter.marks = { $gt: marksGt };
    }

    const minAge = req.query.minAge !== undefined ? Number(req.query.minAge) : undefined;
    const maxAge = req.query.maxAge !== undefined ? Number(req.query.maxAge) : undefined;
    if ((minAge !== undefined && Number.isNaN(minAge)) || (maxAge !== undefined && Number.isNaN(maxAge))) {
      return res.status(400).json({ error: 'Age bounds must be numbers.' });
    }
    if (minAge !== undefined || maxAge !== undefined) {
      filter.age = {};
      if (minAge !== undefined) filter.age.$gte = minAge;
      if (maxAge !== undefined) filter.age.$lte = maxAge;
    }

    let sort = { createdAt: -1 };
    if (req.query.sort === 'asc') sort = { marks: 1 };
    if (req.query.sort === 'desc') sort = { marks: -1 };

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

    const [students, total] = await Promise.all([
      Student.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Student.countDocuments(filter)
    ]);

    res.json({ students, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
});

// GET /api/students/:id - single record
router.get('/:id', async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found.' });
    res.json({ student });
  } catch (err) {
    handleSaveError(err, res, next);
  }
});

// POST /api/students - admin only
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const student = new Student(pickFields(req.body || {}));
    await student.save();
    res.status(201).json({ student });
  } catch (err) {
    handleSaveError(err, res, next);
  }
});

// PUT /api/students/:id - admin only, accepts any subset of fields
router.put('/:id', requireAdmin, async (req, res, next) => {
  try {
    const updates = pickFields(req.body || {});
    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Send at least one field to update.' });
    }
    const student = await Student.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });
    if (!student) return res.status(404).json({ error: 'Student not found.' });
    res.json({ student });
  } catch (err) {
    handleSaveError(err, res, next);
  }
});

// DELETE /api/students/:id - admin only
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ error: 'Student not found.' });
    res.json({ message: 'Student deleted.', id: student._id });
  } catch (err) {
    handleSaveError(err, res, next);
  }
});

module.exports = router;
