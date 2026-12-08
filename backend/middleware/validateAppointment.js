const mongoose = require('mongoose');
const {
  ALLOWED_TIME_SLOTS,
  ALLOWED_VISIT_TYPES,
} = require('../models/Appointment');

/**
 * Parses a date string into a midnight UTC Date object, strictly rejecting
 * non-existent calendar dates such as 2026-02-30.
 */
function parseMidnightUTC(rawDate) {
  if (!rawDate || typeof rawDate !== 'string') {
    return null;
  }

  const trimmed = rawDate.trim();
  const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(trimmed);

  if (ymdMatch) {
    const year = Number(ymdMatch[1]);
    const month = Number(ymdMatch[2]);
    const day = Number(ymdMatch[3]);
    const utcDate = new Date(Date.UTC(year, month - 1, day));

    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  );
}

/**
 * Validates POST /api/v1/appointments request body BEFORE any database call.
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot } = req.body || {};
  const visitType =
    req.body && req.body.visitType !== undefined
      ? req.body.visitType
      : 'in-person';

  if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({
      success: false,
      message: 'A valid doctorId is required',
    });
  }

  const normalizedDate = parseMidnightUTC(date);
  if (!normalizedDate) {
    return res.status(400).json({
      success: false,
      message: 'A valid calendar date (YYYY-MM-DD) is required',
    });
  }

  const now = new Date();
  const todayMidnightUTC = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );

  if (normalizedDate.getTime() < todayMidnightUTC) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  if (!ALLOWED_VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({
      success: false,
      message: `visitType must be one of: ${ALLOWED_VISIT_TYPES.join(', ')}`,
    });
  }

  req.normalizedDate = normalizedDate;
  req.validatedVisitType = visitType;
  return next();
}

module.exports = validateAppointment;
module.exports.parseMidnightUTC = parseMidnightUTC;
