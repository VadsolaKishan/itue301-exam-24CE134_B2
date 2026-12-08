import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AppointmentCard from '../components/AppointmentCard';
import { AlertIcon, CloseIcon, VideoIcon } from '../components/Icons';
import { formatDateDDMMYYYY } from '../utils/appointmentDisplay';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_TYPE_OPTIONS = ['All', 'in-person', 'video'];

const VISIT_STAGES = ['booked', 'checked-in', 'in-consultation', 'completed'];

export default function MyAppointmentsPage() {
  const { token, role, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    if (!selectedAppt) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setSelectedAppt(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedAppt]);

  useEffect(() => {
    if (role !== 'patient') {
      setLoading(false);
      return undefined;
    }

    let active = true;

    async function fetchAppointments() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/appointments/my', { token });
        if (!active) return;
        setAppointments(data.appointments || []);
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your appointments. Please try again.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchAppointments();
    return () => {
      active = false;
    };
  }, [token, role, logout, navigate]);

  async function handleCancel(appointmentNo) {
    setCancelError('');
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const data = await apiRequest(`/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        token,
      });

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((item) =>
          item._id === updated._id
            ? {
                ...updated,
                doctorId: updated.doctorId || item.doctorId,
              }
            : item
        )
      );
      setSelectedAppt((prev) =>
        prev && prev._id === updated._id
          ? { ...updated, doctorId: updated.doctorId || prev.doctorId }
          : prev
      );
      showToast({
        title: 'Appointment cancelled',
        message: `${updated.appointmentNo} has been cancelled.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const msg = err.message || 'Failed to cancel appointment.';
      setCancelError(msg);
      showToast({ title: 'Cancellation failed', message: msg, type: 'error' });
    }
  }

  // Combine both client-side filters in memory without triggering a refetch
  const filteredAppointments = appointments.filter(
    (a) =>
      (statusFilter === 'All' || a.status === statusFilter) &&
      (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)
  );

  if (role !== 'patient') {
    return (
      <main className="container fade-in">
        <div className="page-header">
          <div>
            <h1>My Appointments</h1>
            <p>Patient access is required to view booked clinic visits.</p>
          </div>
        </div>
        <section className="card" role="status">
          <div className="alert alert-info" style={{ marginBottom: '1rem' }}>
            <AlertIcon size={18} />
            <span>
              Viewing appointments is a patient-only workflow. You are currently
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
          <h1>My Appointments</h1>
          <p>Review your scheduled visits, fees, and live status updates.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          Book Appointment
        </Link>
      </div>

      {!loading && !error && (
        <section className="filters-bar" aria-label="Filter appointments">
          <div className="field">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="visit-type-filter">Visit Type</label>
            <select
              id="visit-type-filter"
              value={visitTypeFilter}
              onChange={(e) => setVisitTypeFilter(e.target.value)}
            >
              {VISIT_TYPE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </section>
      )}

      {cancelError && (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{cancelError}</span>
        </div>
      )}

      {loading ? (
        <div
          className="skeleton-grid"
          aria-busy="true"
          aria-label="Loading appointments"
        >
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="skeleton-card">
              <div className="skeleton-line w-40" />
              <div className="skeleton-line w-65" />
              <div className="skeleton-line w-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{error}</span>
        </div>
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <h2>No appointments yet</h2>
          <p>
            Once you book a clinic visit, your appointment number and schedule
            will appear here.
          </p>
          <Link to="/book" className="btn btn-primary">
            Book your first appointment
          </Link>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <h2>No matching appointments</h2>
          <p>
            No appointments match status &ldquo;{statusFilter}&rdquo; and visit
            type &ldquo;{visitTypeFilter}&rdquo;.
          </p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setStatusFilter('All');
              setVisitTypeFilter('All');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <section className="appointments-grid" aria-label="Appointments list">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={
                appt.doctorId && appt.doctorId.name
                  ? appt.doctorId.name
                  : 'Assigned Doctor'
              }
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
              onViewDetails={(no) => {
                const found = appointments.find((a) => a.appointmentNo === no);
                if (found) setSelectedAppt(found);
              }}
            />
          ))}
        </section>
      )}

      {selectedAppt &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedAppt(null);
            }}
          >
            <div
              className="modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="visit-modal-title"
            >
              <div className="modal-header">
                <div>
                  <span className="appointment-no">{selectedAppt.appointmentNo}</span>
                  <h2 id="visit-modal-title">
                    {selectedAppt.doctorId && selectedAppt.doctorId.name
                      ? selectedAppt.doctorId.name
                      : 'Assigned Doctor'}
                  </h2>
                </div>
                <button
                  type="button"
                  className="toast-close"
                  aria-label="Close appointment details"
                  onClick={() => setSelectedAppt(null)}
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              {selectedAppt.status !== 'cancelled' && (
                <div className="modal-timeline" aria-label="Visit progress">
                  {VISIT_STAGES.map((stage, idx) => {
                    const currentIdx = VISIT_STAGES.indexOf(selectedAppt.status);
                    const reached = currentIdx >= idx;
                    return (
                      <div
                        key={stage}
                        className={`timeline-step ${reached ? 'reached' : ''}`}
                      >
                        {stage}
                      </div>
                    );
                  })}
                </div>
              )}

              <dl className="summary-list">
                <div className="summary-row">
                  <dt>Status</dt>
                  <dd style={{ textTransform: 'capitalize' }}>
                    {selectedAppt.status}
                  </dd>
                </div>
                <div className="summary-row">
                  <dt>Date</dt>
                  <dd>{formatDateDDMMYYYY(selectedAppt.date)}</dd>
                </div>
                <div className="summary-row">
                  <dt>Time Slot</dt>
                  <dd>{selectedAppt.timeSlot}</dd>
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
                    {selectedAppt.visitType === 'video' && <VideoIcon size={14} />}
                    <span>{selectedAppt.visitType}</span>
                  </dd>
                </div>
                <div className="summary-row">
                  <dt>Payable Fee</dt>
                  <dd>₹{selectedAppt.fee}</dd>
                </div>
              </dl>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.6rem',
                  marginTop: '1.25rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setSelectedAppt(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </main>
  );
}
