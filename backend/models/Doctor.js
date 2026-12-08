const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Doctor name is required'],
      trim: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    consultationFee: {
      type: Number,
      required: [true, 'Consultation fee is required'],
      min: [100, 'Consultation fee must be at least 100'],
      max: [5000, 'Consultation fee cannot exceed 5000'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Enforce 1-to-1 uniqueness when a Doctor profile is linked to a User login,
// while still allowing unlinked Doctor profiles without a userId.
doctorSchema.index(
  { userId: 1 },
  {
    unique: true,
    sparse: true,
    name: 'uniq_doctor_user_id',
  }
);

// Explicit collection name 'Doctor' as required by the specification
module.exports = mongoose.model('Doctor', doctorSchema, 'Doctor');
