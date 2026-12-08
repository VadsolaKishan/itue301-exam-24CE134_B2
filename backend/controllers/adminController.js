const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const { ALLOWED_STATUSES } = require('../models/Appointment');
const { parseMidnightUTC } = require('../middleware/validateAppointment');

function formatAdminAppointment(appt) {
  return {
    _id: appt._id,
    appointmentNo: appt.appointmentNo,
    patientName:
      appt.patientId && appt.patientId.name ? appt.patientId.name : 'Patient',
    doctorId:
      appt.doctorId && appt.doctorId._id ? appt.doctorId._id : appt.doctorId,
    doctorName:
      appt.doctorId && appt.doctorId.name
        ? appt.doctorId.name
        : 'Assigned Doctor',
    doctorSpecialization:
      appt.doctorId && appt.doctorId.specialization
        ? appt.doctorId.specialization
        : '',
    date: appt.date,
    timeSlot: appt.timeSlot,
    visitType: appt.visitType,
    fee: appt.fee,
    status: appt.status,
  };
}

/**
 * GET /api/v1/admin/dashboard
 * Returns database-backed summary counts and recent appointments.
 */
async function getAdminDashboard(req, res, next) {
  try {
    const [
      totalDoctors,
      registeredPatients,
      bookedAppointments,
      cancelledAppointments,
      recentDocs,
    ] = await Promise.all([
      Doctor.countDocuments(),
      User.countDocuments({ role: 'patient' }),
      Appointment.countDocuments({ status: 'booked' }),
      Appointment.countDocuments({ status: 'cancelled' }),
      Appointment.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('patientId', 'name')
        .populate('doctorId', 'name specialization')
        .lean(),
    ]);

    return res.status(200).json({
      success: true,
      counts: {
        totalDoctors,
        registeredPatients,
        bookedAppointments,
        cancelledAppointments,
      },
      recentAppointments: recentDocs.map(formatAdminAppointment),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/doctors
 * Returns all doctor profiles for admin availability management.
 */
async function getAdminDoctors(req, res, next) {
  try {
    const doctors = await Doctor.find(
      {},
      'name specialization consultationFee isAvailable'
    )
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/patients
 * Returns registered patients (never exposing password hashes) with optional search.
 */
async function getAdminPatients(req, res, next) {
  try {
    const filter = { role: 'patient' };
    const rawSearch =
      typeof req.query.search === 'string' ? req.query.search.trim() : '';

    if (rawSearch) {
      const escaped = rawSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    const patients = await User.find(filter, 'name email phone createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      patients,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/patients/:id/appointments
 * Returns a specific patient's safe profile and appointment history.
 */
async function getPatientAppointmentHistory(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid patient ID format',
      });
    }

    const patient = await User.findOne(
      { _id: id, role: 'patient' },
      'name email phone'
    ).lean();

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found',
      });
    }

    const appointments = await Appointment.find({ patientId: id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization')
      .lean();

    return res.status(200).json({
      success: true,
      patient,
      appointments: appointments.map((appt) => ({
        _id: appt._id,
        appointmentNo: appt.appointmentNo,
        patientName: patient.name,
        doctorName:
          appt.doctorId && appt.doctorId.name
            ? appt.doctorId.name
            : 'Assigned Doctor',
        doctorSpecialization:
          appt.doctorId && appt.doctorId.specialization
            ? appt.doctorId.specialization
            : '',
        date: appt.date,
        timeSlot: appt.timeSlot,
        visitType: appt.visitType,
        fee: appt.fee,
        status: appt.status,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/admin/appointments
 * Read-only list of all clinic appointments with optional doctorId, date, and status filters.
 */
async function getAdminAppointments(req, res, next) {
  try {
    const filter = {};
    const { doctorId, date, status } = req.query;

    if (doctorId && doctorId !== 'All') {
      if (!mongoose.isValidObjectId(doctorId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid doctorId filter',
        });
      }
      filter.doctorId = doctorId;
    }

    if (date) {
      const normalizedDate = parseMidnightUTC(String(date));
      if (!normalizedDate) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date filter (expected YYYY-MM-DD)',
        });
      }
      filter.date = normalizedDate;
    }

    if (status && status !== 'All') {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `status filter must be one of: ${ALLOWED_STATUSES.join(', ')}`,
        });
      }
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .sort({ date: -1, timeSlot: 1, createdAt: -1 })
      .populate('patientId', 'name')
      .populate('doctorId', 'name specialization')
      .lean();

    return res.status(200).json({
      success: true,
      appointments: appointments.map(formatAdminAppointment),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminDashboard,
  getAdminDoctors,
  getAdminPatients,
  getPatientAppointmentHistory,
  getAdminAppointments,
};
