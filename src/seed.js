require('dotenv').config();
const connectDatabase = require('./db');
const mongoose = require('mongoose');
const User = require('./models/User');
const Student = require('./models/Student');

const DEMO_STUDENTS = [
  { name: 'Aarav Mehta', email: 'aarav.mehta@example.com', age: 20, marks: 84, city: 'Patna', department: 'Computer Science' },
  { name: 'Diya Sharma', email: 'diya.sharma@example.com', age: 21, marks: 91, city: 'Delhi', department: 'Electronics' },
  { name: 'Rohan Verma', email: 'rohan.verma@example.com', age: 19, marks: 67, city: 'Patna', department: 'Mechanical' },
  { name: 'Sneha Iyer', email: 'sneha.iyer@example.com', age: 22, marks: 78, city: 'Chennai', department: 'Computer Science' },
  { name: 'Kunal Singh', email: 'kunal.singh@example.com', age: 20, marks: 55, city: 'Lucknow', department: 'Civil' },
  { name: 'Priya Nair', email: 'priya.nair@example.com', age: 23, marks: 88, city: 'Kochi', department: 'Electronics' },
  { name: 'Aditya Rao', email: 'aditya.rao@example.com', age: 21, marks: 73, city: 'Delhi', department: 'Computer Science' },
  { name: 'Meera Joshi', email: 'meera.joshi@example.com', age: 19, marks: 95, city: 'Pune', department: 'Mechanical' }
];

async function run() {
  await connectDatabase();

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = new User({
      name: process.env.ADMIN_NAME || 'Class Admin',
      email: adminEmail,
      role: 'admin'
    });
    await admin.setPassword(process.env.ADMIN_PASSWORD || 'ChangeMe123');
    await admin.save();
    console.log(`Admin account created: ${adminEmail}`);
  } else {
    console.log(`Admin account already exists: ${adminEmail}`);
  }

  const studentEmail = (process.env.STUDENT_EMAIL || 'student@example.com').toLowerCase();
  let studentUser = await User.findOne({ email: studentEmail });
  if (!studentUser) {
    studentUser = new User({
      name: process.env.STUDENT_NAME || 'Demo Student',
      email: studentEmail,
      role: 'student'
    });
    await studentUser.setPassword(process.env.STUDENT_PASSWORD || 'StudentPass123');
    await studentUser.save();
    console.log(`Student account created: ${studentEmail}`);
  } else {
    console.log(`Student account already exists: ${studentEmail}`);
  }

  const count = await Student.countDocuments();
  if (count === 0) {
    await Student.insertMany(DEMO_STUDENTS);
    console.log(`Inserted ${DEMO_STUDENTS.length} demo students.`);
  } else {
    console.log(`Students collection already has ${count} records, leaving it as is.`);
  }

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
