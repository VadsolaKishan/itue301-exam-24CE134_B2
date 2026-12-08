const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const { ALLOWED_STATUSES } = require('../models/Appointment');

// Forward-only state machine for clinic visits
const NEXT_STATUS_MAP = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function generateAppointmentNo() {
  const timestampPart = Date.now().toString().slice(-7);
  const randomPart = Math.floor(100 + Math.random() * 900);
  return `MS${timestampPart}${randomPart}`;
}

/**
 * Resolves the Doctor profile linked to the authenticated JWT user ID.
 * Sends 404 if the doctor login account is not linked to any Doctor record.
 */
async function findLinkedDoctor(userId, res) {
  const doctor = await Doctor.findOne({ userId });
  if (!doctor) {
    res.status(404).json({
      success: false,
      message: 'No doctor profile is linked to this doctor account',
    });
    return null;
  }
  return doctor;
}

/**
 * Shapes an appointment document into safe fields for the Doctor Panel.
 */
function formatDoctorAppointment(appt) {
  return {
    _id: appt._id,
    appointmentNo: appt.appointmentNo,
    patientName:
      appt.patientId && appt.patientId.name ? appt.patientId.name : 'Patient',
    date: appt.date,
    timeSlot: appt.timeSlot,
    visitType: appt.visitType,
    status: appt.status,
  };
}

/**
 * POST /api/v1/appointments
 * Books an appointment for the authenticated patient.
 * Input validation runs beforehand in validateAppointment middleware.
 */
async function createAppointment(req, res, next) {
  try {
    const { doctorId, timeSlot } = req.body;
    const date = req.normalizedDate;
    const visitType = req.validatedVisitType;
    const patientId = req.user.id;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable',
      });
    }

    // Pre-write clash check (also guarded at write time by the partial unique index)
    const existing = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    // Server-side fee calculation (ignores any client-submitted fee)
    const fee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit background reminder event without blocking the 201 HTTP response
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/my
 * Lists appointments belonging to the logged-in patient, newest date first.
 */
async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Cancels an appointment owned by the authenticated user if still 'booked'.
 */
async function cancelAppointment(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format',
      });
    }

    const existing = await Appointment.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (existing.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments',
      });
    }

    if (existing.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${existing.status}'`,
      });
    }

    // Conditional write guarantees status is still 'booked' at update time
    const updated = await Appointment.findOneAndUpdate(
      { _id: id, patientId: req.user.id, status: 'booked' },
      { $set: { status: 'cancelled' } },
      { new: true }
    ).populate('doctorId', 'name specialization');

    if (!updated) {
      return res.status(400).json({
        success: false,
        message: 'Only booked appointments can be cancelled',
      });
    }

    return res.status(200).json({
      success: true,
      appointment: updated,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/doctor
 * Doctor-only endpoint returning appointments assigned to the linked Doctor profile.
 */
async function getDoctorAppointments(req, res, next) {
  try {
    const doctor = await findLinkedDoctor(req.user.id, res);
    if (!doctor) return;

    const appointments = await Appointment.find({ doctorId: doctor._id })
      .sort({ date: 1, timeSlot: 1, createdAt: -1 })
      .populate('patientId', 'name')
      .select('appointmentNo patientId date timeSlot visitType status')
      .lean();

    return res.status(200).json({
      success: true,
      doctorName: doctor.name,
      appointments: appointments.map(formatDoctorAppointment),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only endpoint advancing an assigned appointment strictly one step forward.
 */
async function updateAppointmentStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status: nextStatus } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format',
      });
    }

    if (!nextStatus || !ALLOWED_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `status must be one of: ${ALLOWED_STATUSES.join(', ')}`,
      });
    }

    const doctor = await findLinkedDoctor(req.user.id, res);
    if (!doctor) return;

    const existing = await Appointment.findById(id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (existing.doctorId.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only update appointments assigned to you',
      });
    }

    const expectedNext = NEXT_STATUS_MAP[existing.status];
    if (!expectedNext || expectedNext !== nextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${existing.status}' to '${nextStatus}'`,
      });
    }

    // Include doctorId and expected current status in the filter so simultaneous updates cannot overwrite each other
    const updated = await Appointment.findOneAndUpdate(
      { _id: id, doctorId: doctor._id, status: existing.status },
      { $set: { status: nextStatus } },
      { new: true, runValidators: true }
    )
      .populate('patientId', 'name')
      .select('appointmentNo patientId date timeSlot visitType status');

    if (!updated) {
      return res.status(409).json({
        success: false,
        message: 'Appointment status changed concurrently; please retry',
      });
    }

    return res.status(200).json({
      success: true,
      appointment: formatDoctorAppointment(updated),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
