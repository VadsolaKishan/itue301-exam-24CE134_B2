const mongoose = require('mongoose');
const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

// 60-second TTL cache for the public doctor list
const doctorCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Returns all doctors with an X-Cache header indicating HIT or MISS.
 */
async function getDoctors(req, res, next) {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find(
      {},
      'name specialization consultationFee isAvailable'
    )
      .sort({ name: 1 })
      .lean();

    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/doctors/:id
 * Doctor-only endpoint to toggle isAvailable and invalidate the doctors cache.
 */
async function updateDoctorAvailability(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid doctor ID format',
      });
    }

    if (!req.body || typeof req.body.isAvailable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isAvailable must be provided as a boolean',
      });
    }

    const doctor = await Doctor.findByIdAndUpdate(
      id,
      { isAvailable: req.body.isAvailable },
      { new: true, runValidators: true }
    ).select('name specialization consultationFee isAvailable');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found',
      });
    }

    // Invalidate cached list so the next GET /doctors serves fresh data (MISS)
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDoctors,
  updateDoctorAvailability,
};
