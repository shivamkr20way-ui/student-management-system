import mongoose from "mongoose";
import Student from "../models/Student.js";

const studentFields = ["name", "email", "age", "marks", "city", "department"];

const getStudentFields = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }

  const keys = Object.keys(body);
  if (keys.length === 0 || keys.some((key) => !studentFields.includes(key))) {
    return null;
  }

  return body;
};

const parsePositiveInteger = (value, fallback) => {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const parseQueryNumber = (value) => {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createStudent = async (req, res) => {
  const fields = getStudentFields(req.body);
  if (!fields) {
    return res.status(400).json({ message: "Provide student fields only, with at least one field" });
  }

  const student = await Student.create(fields);
  return res.status(201).json(student);
};

export const getStudents = async (req, res) => {
  const page = parsePositiveInteger(req.query.page, 1);
  const limit = parsePositiveInteger(req.query.limit, 10);
  if (!page || !limit || limit > 100) {
    return res.status(400).json({ message: "Page must be positive and limit must be between 1 and 100" });
  }

  const filter = {};
  if (req.query.search !== undefined) {
    if (typeof req.query.search !== "string") {
      return res.status(400).json({ message: "search must be a string" });
    }

    const search = req.query.search.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), "i");
      filter.$or = ["name", "email", "city", "department"].map((field) => ({
        [field]: expression,
      }));
    }
  }

  for (const field of ["city", "department"]) {
    if (req.query[field] !== undefined) {
      if (typeof req.query[field] !== "string" || !req.query[field].trim()) {
        return res.status(400).json({ message: `${field} must be a non-empty string` });
      }
      filter[field] = new RegExp(`^${escapeRegex(req.query[field].trim())}$`, "i");
    }
  }

  if (req.query.marksGreaterThan !== undefined) {
    const marks = parseQueryNumber(req.query.marksGreaterThan);
    if (marks === null) {
      return res.status(400).json({ message: "marksGreaterThan must be a number" });
    }
    filter.marks = { $gt: marks };
  }

  const ageFrom = req.query.ageFrom === undefined ? undefined : parseQueryNumber(req.query.ageFrom);
  const ageTo = req.query.ageTo === undefined ? undefined : parseQueryNumber(req.query.ageTo);
  if (
    (ageFrom !== undefined && (!Number.isInteger(ageFrom) || ageFrom < 1 || ageFrom > 120)) ||
    (ageTo !== undefined && (!Number.isInteger(ageTo) || ageTo < 1 || ageTo > 120)) ||
    (ageFrom !== undefined && ageTo !== undefined && ageFrom > ageTo)
  ) {
    return res.status(400).json({ message: "Provide a valid age range using ageFrom and ageTo" });
  }
  if (ageFrom !== undefined || ageTo !== undefined) {
    filter.age = {};
    if (ageFrom !== undefined) filter.age.$gte = ageFrom;
    if (ageTo !== undefined) filter.age.$lte = ageTo;
  }

  let sort = { createdAt: -1 };
  if (req.query.sort !== undefined) {
    if (req.query.sort !== "marks") {
      return res.status(400).json({ message: "sort must be marks" });
    }
    if (req.query.order !== undefined && !["asc", "desc"].includes(req.query.order)) {
      return res.status(400).json({ message: "order must be asc or desc" });
    }
    sort = { marks: req.query.order === "desc" ? -1 : 1 };
  } else if (req.query.order !== undefined) {
    return res.status(400).json({ message: "order can only be used with sort=marks" });
  }

  const [students, total] = await Promise.all([
    Student.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Student.countDocuments(filter),
  ]);

  return res.json({
    data: students,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
};

export const getStudent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  return res.json(student);
};

export const updateStudent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  const fields = getStudentFields(req.body);
  if (!fields) {
    return res.status(400).json({ message: "Provide student fields only, with at least one field" });
  }

  const student = await Student.findById(req.params.id);
  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  Object.assign(student, fields);
  await student.save();
  return res.json(student);
};

export const deleteStudent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid student ID" });
  }

  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) {
    return res.status(404).json({ message: "Student not found" });
  }

  return res.json({ message: "Student deleted successfully" });
};
