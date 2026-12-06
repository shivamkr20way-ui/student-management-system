import assert from "node:assert/strict";
import test from "node:test";
import jwt from "jsonwebtoken";
import app from "../server/app.js";
import Student from "../server/models/Student.js";

const sampleStudent = {
  name: "Sam Student",
  email: "sam@example.com",
  age: 20,
  marks: 85,
  city: "London",
  department: "Science",
};

test("authenticated student accounts can perform student CRUD operations", async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalMethods = {
    countDocuments: Student.countDocuments,
    create: Student.create,
    find: Student.find,
    findById: Student.findById,
    findByIdAndDelete: Student.findByIdAndDelete,
  };
  process.env.JWT_SECRET = "test-secret";

  const query = {
    sort() { return this; },
    skip() { return this; },
    limit() { return Promise.resolve([]); },
  };
  Student.countDocuments = async () => 0;
  Student.find = () => query;
  Student.create = async (details) => ({ ...details, _id: "student-id" });
  Student.findById = async () => {
    const student = new Student(sampleStudent);
    student.save = async () => student;
    return student;
  };
  Student.findByIdAndDelete = async () => new Student(sampleStudent);

  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const token = jwt.sign({ id: "student-user", role: "student" }, process.env.JWT_SECRET);
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  try {
    const listResponse = await fetch(`${baseUrl}/api/students`, { headers });
    assert.equal(listResponse.status, 200);

    const detailResponse = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`, { headers });
    assert.equal(detailResponse.status, 200);

    const createResponse = await fetch(`${baseUrl}/api/students`, {
      method: "POST",
      headers,
      body: JSON.stringify(sampleStudent),
    });
    assert.equal(createResponse.status, 201);

    const updateResponse = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ marks: 90 }),
    });
    assert.equal(updateResponse.status, 200);

    const deleteResponse = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`, {
      method: "DELETE",
      headers,
    });
    assert.equal(deleteResponse.status, 200);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    Student.countDocuments = originalMethods.countDocuments;
    Student.create = originalMethods.create;
    Student.find = originalMethods.find;
    Student.findById = originalMethods.findById;
    Student.findByIdAndDelete = originalMethods.findByIdAndDelete;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
