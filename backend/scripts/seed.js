require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');

const SEED_DOCTORS = [
  {
    name: 'Dr. Ananya Mehta',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Dermatology',
    consultationFee: 650,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Joshi',
    specialization: 'Orthopedics',
    consultationFee: 800,
    isAvailable: false,
  },
];

async function upsertUser({ name, email, password, phone, role }) {
  const hashedPassword = await bcrypt.hash(password, 10);
  await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    {
      $set: {
        name,
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        phone,
        role,
      },
    },
    { upsert: true, new: true, runValidators: true }
  );
}

async function runSeed() {
  try {
    await connectDB();

    // Ensure schema indexes are synchronized cleanly
    await Promise.all([
      User.syncIndexes(),
      Doctor.syncIndexes(),
      Appointment.syncIndexes(),
    ]);

    // Remove all old appointments, all old users, and any extra doctors
    await Appointment.deleteMany({});
    await User.deleteMany({});
    await Doctor.deleteMany({
      name: { $nin: SEED_DOCTORS.map((d) => d.name) },
    });

    // Upsert the 4 clinic doctors so booking works with 1 unavailable doctor
    for (const doc of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Seeded ${SEED_DOCTORS.length} doctors (including 1 unavailable doctor).`);

    const doctorEmail = process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.local';
    const doctorPassword = process.env.SEED_DOCTOR_PASSWORD;
    const patientEmail = process.env.SEED_PATIENT_EMAIL || 'patient@medislot.local';
    const patientPassword = process.env.SEED_PATIENT_PASSWORD;
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@medislot.local';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;

    if (!doctorPassword || !patientPassword || !adminPassword) {
      throw new Error(
        'SEED_DOCTOR_PASSWORD, SEED_PATIENT_PASSWORD, and SEED_ADMIN_PASSWORD must be set in .env before running npm run seed.'
      );
    }

    await upsertUser({
      name: 'Dr. Ananya Mehta',
      email: doctorEmail,
      password: doctorPassword,
      phone: '9876543210',
      role: 'doctor',
    });

    await upsertUser({
      name: 'Aarav Patel',
      email: patientEmail,
      password: patientPassword,
      phone: '9876543211',
      role: 'patient',
    });

    await upsertUser({
      name: 'Clinic Admin',
      email: adminEmail,
      password: adminPassword,
      phone: '9876543212',
      role: 'admin',
    });

    console.log(
      `Seeded demo users for all roles: doctor (${doctorEmail}), patient (${patientEmail}), admin (${adminEmail}).`
    );
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

runSeed();
