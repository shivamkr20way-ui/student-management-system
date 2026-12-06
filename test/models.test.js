import assert from "node:assert/strict";
import test from "node:test";
import Student from "../server/models/Student.js";
import User from "../server/models/User.js";
import { initialStudents } from "../server/db/seed.js";

test("seed students satisfy the student schema", async () => {
  for (const details of initialStudents) {
    await assert.doesNotReject(new Student(details).validate());
  }
});

test("student records accept valid details", async () => {
  const student = new Student({
    name: "Sam Student",
    email: "sam@example.com",
    age: 20,
    marks: 85,
    city: "London",
    department: "Science",
  });

  await assert.doesNotReject(student.validate());
});

test("student records reject marks outside 0 to 100", async () => {
  const student = new Student({
    name: "Sam Student",
    email: "sam@example.com",
    age: 20,
    marks: 101,
    city: "London",
    department: "Science",
  });

  await assert.rejects(student.validate(), { name: "ValidationError" });
});

test("users only accept admin and student roles", async () => {
  const user = new User({
    name: "Sam Student",
    email: "sam@example.com",
    password: "hashed-password",
    role: "owner",
  });

  await assert.rejects(user.validate(), { name: "ValidationError" });
});
