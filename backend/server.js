require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const adminRoutes = require('./routes/adminRoutes');

// Register EventEmitter listeners once at startup
require('./listeners/reminderListener');

const app = express();

// Configure local CORS for Vite dev (5173) and preview (4173) origins
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
];
if (process.env.CLIENT_ORIGIN) {
  allowedOrigins.push(process.env.CLIENT_ORIGIN);
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    exposedHeaders: ['X-Cache'],
  })
);

app.use(express.json());
app.use(requestLogger);

// REST API v1 routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1/admin', adminRoutes);

// 404 and global error handlers must be registered last
app.use(notFound);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not defined');
  }

  await connectDB();

  // Guarantee all schema indexes (including the partial unique slot index)
  // are ready in MongoDB before the API starts accepting requests.
  await Promise.all([
    User.syncIndexes(),
    Doctor.syncIndexes(),
    Appointment.syncIndexes(),
  ]);
  console.log('MongoDB indexes verified and ready.');

  app.listen(PORT, () => {
    console.log(`MediSlot backend listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediSlot server:', err.message);
  process.exit(1);
});
