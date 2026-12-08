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
    email: 'dr.ananya.mehta@gmail.com',
    password: process.env.SEED_DOC1_PASSWORD || 'Ananya@123',
    phone: '9876543210',
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'Dermatology',
    consultationFee: 650,
    isAvailable: true,
    email: 'dr.rohan.kulkarni@gmail.com',
    password: process.env.SEED_DOC2_PASSWORD || 'Rohan@123',
    phone: '9876543211',
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Pediatrics',
    consultationFee: 450,
    isAvailable: true,
    email: 'dr.priya.nair@gmail.com',
    password: process.env.SEED_DOC3_PASSWORD || 'Priya@123',
    phone: '9876543212',
  },
  {
    name: 'Dr. Vikram Joshi',
    specialization: 'Orthopedics',
    consultationFee: 800,
    isAvailable: false,
    email: 'dr.vikram.joshi@gmail.com',
    password: process.env.SEED_DOC4_PASSWORD || 'Vikram@123',
    phone: '9876543213',
  },
];

const SEED_OTHER_USERS = [
  {
    name: 'Aarav Patel',
    email: 'aarav.patel.patient@gmail.com',
    password: process.env.SEED_PATIENT_PASSWORD || 'Patient@123',
    phone: '9876543214',
    role: 'patient',
  },
  {
    name: 'Clinic Admin',
    email: 'medislot.admin@gmail.com',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123',
    phone: '9876543215',
    role: 'admin',
  },
];

async function upsertUser({ name, email, password, phone, role }) {
  const hashedPassword = await bcrypt.hash(password, 10);
  return User.findOneAndUpdate(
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

    await Promise.all([
      User.syncIndexes(),
      Doctor.syncIndexes(),
      Appointment.syncIndexes(),
    ]);

    // Clear existing data so only the fresh seed records remain
    await Appointment.deleteMany({});
    await User.deleteMany({});
    await Doctor.deleteMany({});

    // Seed 4 linked Doctor login accounts and bookable Doctor profiles
    for (const doc of SEED_DOCTORS) {
      const doctorUser = await upsertUser({
        name: doc.name,
        email: doc.email,
        password: doc.password,
        phone: doc.phone,
        role: 'doctor',
      });

      await Doctor.create({
        name: doc.name,
        specialization: doc.specialization,
        consultationFee: doc.consultationFee,
        isAvailable: doc.isAvailable,
        userId: doctorUser._id,
      });
    }

    // Seed 1 patient account and 1 admin account
    for (const account of SEED_OTHER_USERS) {
      await upsertUser(account);
    }

    console.log('Seeded 4 doctors, 4 doctor accounts, 1 patient account, and 1 admin account.');
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

runSeed();
