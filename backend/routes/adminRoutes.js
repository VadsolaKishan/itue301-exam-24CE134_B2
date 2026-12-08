const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { updateDoctorAvailability } = require('../controllers/doctorController');
const {
  getAdminDashboard,
  getAdminDoctors,
  getAdminPatients,
  getPatientAppointmentHistory,
  getAdminAppointments,
} = require('../controllers/adminController');

const router = express.Router();

// Every admin API endpoint requires a valid JWT with role === 'admin'
router.use(authGuard, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/doctors', getAdminDoctors);
router.patch('/doctors/:id', updateDoctorAvailability);
router.get('/patients', getAdminPatients);
router.get('/patients/:id/appointments', getPatientAppointmentHistory);
router.get('/appointments', getAdminAppointments);

module.exports = router;
