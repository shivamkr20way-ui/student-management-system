import Student from "../models/Student.js";

const initialStudents = [
  {
    name: "Ava Patel",
    email: "ava.patel@example.com",
    age: 20,
    marks: 88,
    city: "London",
    department: "Computer Science",
  },
  {
    name: "Noah Williams",
    email: "noah.williams@example.com",
    age: 21,
    marks: 76,
    city: "Manchester",
    department: "Mathematics",
  },
  {
    name: "Mia Chen",
    email: "mia.chen@example.com",
    age: 19,
    marks: 93,
    city: "Birmingham",
    department: "Physics",
  },
  {
    name: "Ethan Brown",
    email: "ethan.brown@example.com",
    age: 22,
    marks: 69,
    city: "Leeds",
    department: "Biology",
  },
  {
    name: "Isla Ahmed",
    email: "isla.ahmed@example.com",
    age: 20,
    marks: 84,
    city: "Bristol",
    department: "Computer Science",
  },
  {
    name: "Leo Garcia",
    email: "leo.garcia@example.com",
    age: 21,
    marks: 79,
    city: "Liverpool",
    department: "Chemistry",
  },
];

export const seedStudents = async () => {
  const hasStudents = await Student.exists({});
  if (hasStudents) {
    return;
  }

  await Student.insertMany(initialStudents);
  console.log(`Seeded ${initialStudents.length} students`);
};

export { initialStudents };
