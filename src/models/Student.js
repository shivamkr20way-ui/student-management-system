const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    age: { type: Number, required: true, min: 1, max: 120 },
    marks: { type: Number, required: true, min: 0, max: 100 },
    city: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Student', studentSchema);
