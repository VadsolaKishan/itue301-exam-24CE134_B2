import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AlertIcon, CheckCircleIcon, VideoIcon } from '../components/Icons';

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
  {
    value: 'in-person',
    label: 'In-Person Visit',
    description: 'Standard clinic consultation (100% fee)',
  },
  {
    value: 'video',
    label: 'Video Consultation',
    description: 'Online visit (80% fee, rounded)',
  },
];

function getTodayUTCDateString() {
  return new Date().toISOString().slice(0, 10);
}

function formatYMDtoDDMMYYYY(ymd) {
  if (!ymd || !ymd.includes('-')) return '—';
  const [y, m, d] = ymd.split('-');
  return `${d}/${m}/${y}`;
}

export default function BookAppointmentPage() {
  const { token, role, logout } = useAuth();
  const { showToast } = useToast();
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
    if (role !== 'patient') {
      setDoctorsLoading(false);
      return undefined;
    }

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
  }, [role]);

  // Derive payable fee during render from selected doctor and visit type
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

    if (!doctorId || !date || !timeSlot) {
      setSubmitError('Please select a doctor, date, and time slot.');
      return;
    }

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
      showToast({
        title: 'Appointment confirmed',
        message: `Booking ${data.appointment.appointmentNo} is scheduled for ${timeSlot}.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const msg = err.message || 'Unable to book appointment.';
      setSubmitError(msg);
      showToast({ title: 'Booking unavailable', message: msg, type: 'error' });
    } finally {
      setSubmitting(false);
    }
  }

  if (role !== 'patient') {
    return (
      <main className="container fade-in">
        <div className="page-header">
          <div>
            <h1>Book an Appointment</h1>
            <p>Patient access is required to schedule clinic visits.</p>
          </div>
        </div>
        <section className="card" role="status">
          <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
            <AlertIcon size={18} />
            <span>
              Booking appointments is a patient-only workflow. You are currently
              signed in with role <strong>{role}</strong>.
            </span>
          </div>
          {role === 'doctor' ? (
            <Link to="/doctor" className="btn btn-primary">
              Go to Doctor Panel
            </Link>
          ) : (
            <Link to="/" className="btn btn-primary">
              Return to Home
            </Link>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="container fade-in">
      <div className="page-header">
        <div>
          <h1>Book an Appointment</h1>
          <p>
            Choose a specialist, select a morning slot, and review your visit
            summary before confirming.
          </p>
        </div>
        <Link to="/my-appointments" className="btn btn-outline btn-sm">
          My Appointments
        </Link>
      </div>

      {doctorsLoading ? (
        <div className="skeleton-grid" aria-busy="true" aria-label="Loading doctors">
          <div className="skeleton-card">
            <div className="skeleton-line w-40" />
            <div className="skeleton-line w-65" />
            <div className="skeleton-line w-100" />
          </div>
          <div className="skeleton-card">
            <div className="skeleton-line w-40" />
            <div className="skeleton-line w-65" />
            <div className="skeleton-line w-100" />
          </div>
        </div>
      ) : doctorsError ? (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{doctorsError}</span>
        </div>
      ) : doctors.length === 0 ? (
        <div className="empty-state">
          <h2>No doctors available</h2>
          <p>No doctors are currently listed in the clinic directory.</p>
        </div>
      ) : (
        <div className="booking-layout">
          <form className="card form-grid" onSubmit={handleSubmit}>
            {submitError && (
              <div className="alert alert-error" role="alert">
                <AlertIcon size={18} />
                <span>{submitError}</span>
              </div>
            )}

            {bookedAppointmentNo && (
              <div className="alert alert-success" role="status">
                <CheckCircleIcon size={18} />
                <span>
                  Appointment confirmed! Number:{' '}
                  <strong>{bookedAppointmentNo}</strong>.{' '}
                  <Link to="/my-appointments">View My Appointments</Link>
                </span>
              </div>
            )}

            <div className="field">
              <p className="field-legend" id="doctor-group-label">
                1. Choose Doctor
              </p>
              <div
                className="doctor-grid"
                role="radiogroup"
                aria-labelledby="doctor-group-label"
              >
                {doctors.map((doc) => {
                  const isSelected = doc._id === doctorId;
                  return (
                    <label
                      key={doc._id}
                      className={`doctor-option ${
                        isSelected ? 'selected' : ''
                      } ${!doc.isAvailable ? 'unavailable' : ''}`}
                    >
                      <input
                        type="radio"
                        name="doctorId"
                        value={doc._id}
                        checked={isSelected}
                        onChange={(e) => setDoctorId(e.target.value)}
                      />
                      <div className="doctor-option-top">
                        <div>
                          <div className="doctor-name">{doc.name}</div>
                          <div className="doctor-spec">{doc.specialization}</div>
                        </div>
                        {isSelected && (
                          <span className="selected-badge">Selected</span>
                        )}
                      </div>
                      <div className="doctor-meta-row">
                        <span className="doctor-fee">
                          ₹{doc.consultationFee}
                        </span>
                        <span
                          className={`avail-pill ${
                            doc.isAvailable ? 'open' : 'closed'
                          }`}
                        >
                          {doc.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              {selectedDoctor && (
                <div className="selection-status">
                  Selected doctor: <strong>{selectedDoctor.name}</strong> (
                  {selectedDoctor.isAvailable ? 'Available' : 'Unavailable'})
                </div>
              )}

              {selectedDoctor && !selectedDoctor.isAvailable && (
                <div className="alert alert-error" role="status" style={{ marginTop: '0.5rem', marginBottom: 0 }}>
                  <AlertIcon size={18} />
                  <span>
                    {selectedDoctor.name} is currently unavailable for new
                    bookings. Please pick an available doctor.
                  </span>
                </div>
              )}
            </div>

            <div className="field">
              <label htmlFor="appointment-date">2. Select Date</label>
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
              <p className="field-legend" id="slot-group-label">
                3. Select Time Slot
              </p>
              <div
                className="slot-grid"
                role="radiogroup"
                aria-labelledby="slot-group-label"
              >
                {TIME_SLOTS.map((slot) => {
                  const isSelected = timeSlot === slot;
                  return (
                    <label
                      key={slot}
                      className={`slot-option ${isSelected ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="timeSlot"
                        value={slot}
                        checked={isSelected}
                        onChange={(e) => setTimeSlot(e.target.value)}
                      />
                      <span>{slot}</span>
                    </label>
                  );
                })}
              </div>
              <div className="selection-status">
                Selected time slot: <strong>{timeSlot}</strong>
              </div>
            </div>

            <div className="field">
              <p className="field-legend" id="visit-type-label">
                4. Select Visit Type
              </p>
              <div
                className="visit-type-grid"
                role="radiogroup"
                aria-labelledby="visit-type-label"
              >
                {VISIT_TYPES.map((vt) => {
                  const isSelected = visitType === vt.value;
                  return (
                    <label
                      key={vt.value}
                      className={`visit-option ${isSelected ? 'selected' : ''}`}
                    >
                      <input
                        type="radio"
                        name="visitType"
                        value={vt.value}
                        checked={isSelected}
                        onChange={(e) => setVisitType(e.target.value)}
                      />
                      <div className="visit-option-title">
                        <span>{vt.label}</span>
                        {isSelected && (
                          <span className="selected-badge">Selected</span>
                        )}
                      </div>
                      <span className="visit-option-sub">{vt.description}</span>
                    </label>
                  );
                })}
              </div>
              <div className="selection-status">
                Selected visit type:{' '}
                <strong>
                  {visitType === 'video' ? 'video' : 'in-person'}
                </strong>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-full"
              disabled={submitting || !doctorId}
            >
              {submitting ? 'Confirming booking...' : 'Confirm Booking'}
            </button>
          </form>

          <aside className="card summary-card" aria-label="Visit Summary">
            <h2>Visit Summary</h2>
            <p className="summary-subtitle">
              Live fee and schedule preview before confirmation.
            </p>

            <dl className="summary-list">
              <div className="summary-row">
                <dt>Doctor</dt>
                <dd>
                  {selectedDoctor
                    ? `${selectedDoctor.name} (${selectedDoctor.specialization})`
                    : 'Not selected'}
                </dd>
              </div>
              <div className="summary-row">
                <dt>Availability</dt>
                <dd>
                  {selectedDoctor
                    ? selectedDoctor.isAvailable
                      ? 'Available'
                      : 'Unavailable'
                    : '—'}
                </dd>
              </div>
              <div className="summary-row">
                <dt>Date</dt>
                <dd>{formatYMDtoDDMMYYYY(date)}</dd>
              </div>
              <div className="summary-row">
                <dt>Time Slot</dt>
                <dd>{timeSlot}</dd>
              </div>
              <div className="summary-row">
                <dt>Visit Type</dt>
                <dd
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  {visitType === 'video' && <VideoIcon size={14} />}
                  <span>{visitType}</span>
                </dd>
              </div>
            </dl>

            <div className="fee-banner" aria-live="polite">
              <div>
                <div className="fee-amount">
                  Payable fee: ₹{payableFee !== null ? payableFee : '___'}
                </div>
                <div className="fee-note">
                  {visitType === 'video'
                    ? '20% video consultation discount applied'
                    : 'Full clinic consultation fee'}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
