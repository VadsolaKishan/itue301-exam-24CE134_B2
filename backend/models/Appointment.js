const mongoose = require('mongoose');

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const ALLOWED_VISIT_TYPES = ['in-person', 'video'];

const ALLOWED_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, 'Appointment number is required'],
      unique: true,
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Patient ID is required'],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: [true, 'Doctor ID is required'],
    },
    date: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: {
        values: ALLOWED_TIME_SLOTS,
        message: 'Time slot must be one of the permitted clinic slots',
      },
    },
    visitType: {
      type: String,
      enum: {
        values: ALLOWED_VISIT_TYPES,
        message: 'Visit type must be in-person or video',
      },
      default: 'in-person',
    },
    fee: {
      type: Number,
      min: [0, 'Fee cannot be negative'],
      required: [true, 'Fee is required'],
    },
    status: {
      type: String,
      enum: {
        values: ALLOWED_STATUSES,
        message: 'Invalid appointment status',
      },
      default: 'booked',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for doctor schedule queries
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  { name: 'idx_doctor_date_slot' }
);

// Compound index for patient's appointments sorted newest first
appointmentSchema.index(
  { patientId: 1, date: -1 },
  { name: 'idx_patient_date_desc' }
);

// Partial unique index preventing concurrent double-booking of active slots
// while still allowing a cancelled slot to be rebooked
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    name: 'uniq_active_doctor_date_slot',
    partialFilterExpression: {
      status: { $in: ['booked', 'checked-in', 'in-consultation', 'completed'] },
    },
  }
);

// Explicit collection name 'Appointment' as required by the specification
const Appointment = mongoose.model('Appointment', appointmentSchema, 'Appointment');

module.exports = Appointment;
module.exports.ALLOWED_TIME_SLOTS = ALLOWED_TIME_SLOTS;
module.exports.ALLOWED_VISIT_TYPES = ALLOWED_VISIT_TYPES;
module.exports.ALLOWED_STATUSES = ALLOWED_STATUSES;
