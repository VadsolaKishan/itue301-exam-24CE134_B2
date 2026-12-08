import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const VISIT_TYPES = [
  { value: 'in-person', label: 'In-Person (100%)' },
  { value: 'video', label: 'Video Consultation (20% off)' },
];

function getTodayUTCDateString() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  // Controlled form inputs
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayUTCDateString);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDoctors() {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const data = await apiRequest('/doctors');
        if (!active) return;

        const list = data.doctors || [];
        setDoctors(list);

        const firstAvailable = list.find((d) => d.isAvailable) || list[0];
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!active) return;
        setDoctorsError(err.message || 'Unable to load doctors.');
      } finally {
        if (active) {
          setDoctorsLoading(false);
        }
      }
    }

    loadDoctors();
    return () => {
      active = false;
    };
  }, []);

  // Derive payable fee during render instead of storing in separate state
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const data = await apiRequest('/appointments', {
        method: 'POST',
        token,
        body: {
          doctorId,
          date,
          timeSlot,
          visitType,
        },
      });

      setBookedAppointmentNo(data.appointment.appointmentNo);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(err.message || 'Unable to book appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <h1>Book an Appointment</h1>
        <p>Select a specialist, date, time slot, and consultation mode.</p>
      </div>

      {doctorsLoading ? (
        <div className="loading-state">Loading available doctors...</div>
      ) : doctorsError ? (
        <div className="alert alert-error" role="alert">
          {doctorsError}
        </div>
      ) : doctors.length === 0 ? (
        <div className="empty-state">No doctors found in the clinic directory.</div>
      ) : (
        <div className="card">
          {submitError && (
            <div className="alert alert-error" role="alert">
              {submitError}
            </div>
          )}

          {bookedAppointmentNo && (
            <div className="alert alert-success" role="status">
              Appointment confirmed! Your appointment number is{' '}
              <strong>{bookedAppointmentNo}</strong>.{' '}
              <Link to="/my-appointments">View My Appointments</Link>
            </div>
          )}

          <form className="form-grid" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="doctor-select">Doctor</label>
              <select
                id="doctor-select"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
                required
              >
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {!doc.isAvailable ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
              {selectedDoctor && !selectedDoctor.isAvailable && (
                <small style={{ color: '#b91c1c', fontWeight: 600 }}>
                  This doctor is currently marked unavailable for new bookings.
                </small>
              )}
            </div>

            <div className="field">
              <label htmlFor="appointment-date">Appointment Date</label>
              <input
                id="appointment-date"
                type="date"
                min={getTodayUTCDateString()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="time-slot">Time Slot</label>
              <select
                id="time-slot"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Visit Type</label>
              <div className="radio-group">
                {VISIT_TYPES.map((vt) => (
                  <label key={vt.value} className="radio-option">
                    <input
                      type="radio"
                      name="visitType"
                      value={vt.value}
                      checked={visitType === vt.value}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span>{vt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="fee-banner" aria-live="polite">
              <span>Payable fee: ₹{payableFee !== null ? payableFee : '___'}</span>
              {selectedDoctor && (
                <small style={{ fontWeight: 500 }}>
                  {visitType === 'video' ? 'Video discount applied' : 'Standard clinic fee'}
                </small>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
