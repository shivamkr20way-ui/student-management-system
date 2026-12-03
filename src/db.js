const mongoose = require('mongoose');

function resolveMongoUri() {
  if (process.env.MONGO_URI) return process.env.MONGO_URI;
  const { MONGO_USER, MONGO_PASSWORD, MONGO_HOST, MONGO_DB } = process.env;
  if (MONGO_USER && MONGO_PASSWORD && MONGO_HOST) {
    const db = MONGO_DB || 'student_records';
    return `mongodb+srv://${encodeURIComponent(MONGO_USER)}:${encodeURIComponent(MONGO_PASSWORD)}@${MONGO_HOST}/${db}?retryWrites=true&w=majority`;
  }
  return 'mongodb://127.0.0.1:27017/student_records';
}

async function connectDatabase(uri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri || resolveMongoUri());
  console.log('Connected to MongoDB');
}

module.exports = connectDatabase;
