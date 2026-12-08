import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AlertIcon, StethoscopeIcon, VideoIcon } from '../components/Icons';
import {
  formatDateDDMMYYYY,
  STATUS_COLOUR_MAP,
} from '../utils/appointmentDisplay';

const NEXT_ACTION_MAP = {
  booked: { label: 'Check in', nextStatus: 'checked-in' },
  'checked-in': { label: 'Start consultation', nextStatus: 'in-consultation' },
  'in-consultation': { label: 'Complete visit', nextStatus: 'completed' },
};

export default function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState('');

  const fetchDoctorAppointments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/appointments/doctor', { token });
      setAppointments(data.appointments || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(
        err.message || 'Unable to load assigned appointments. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchDoctorAppointments();
  }, [fetchDoctorAppointments]);

  async function handleAdvanceStatus(appt) {
    const action = NEXT_ACTION_MAP[appt.status];
    if (!action) return;

    setActionError('');
    setPendingId(appt._id);

    try {
      const data = await apiRequest(`/appointments/${appt._id}/status`, {
        method: 'PATCH',
        token,
        body: { status: action.nextStatus },
      });

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      showToast({
        title: `Status: ${updated.status}`,
        message: `${updated.appointmentNo} (${updated.patientName}) updated.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const msg = err.message || 'Unable to update appointment status.';
      setActionError(msg);
      showToast({ title: 'Update failed', message: msg, type: 'error' });
    } finally {
      setPendingId('');
    }
  }

  return (
    <main className="container fade-in">
      <div className="page-header">
        <div>
          <h1>Doctor Panel</h1>
          <p>
            Manage assigned appointments{user ? ` for ${user.name}` : ''}.
          </p>
        </div>
        {!loading && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchDoctorAppointments}
          >
            Refresh list
          </button>
        )}
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          <AlertIcon size={18} />
          <span>{actionError}</span>
        </div>
      )}

      {loading ? (
        <div
          className="skeleton-grid"
          aria-busy="true"
          aria-label="Loading assigned appointments"
        >
          {[1, 2].map((idx) => (
            <div key={idx} className="skeleton-card">
              <div className="skeleton-line w-40" />
              <div className="skeleton-line w-65" />
              <div className="skeleton-line w-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <section className="card" role="alert">
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            <AlertIcon size={18} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={fetchDoctorAppointments}
          >
            Retry
          </button>
        </section>
      ) : appointments.length === 0 ? (
        <section className="empty-state">
          <div style={{ marginBottom: '0.5rem', color: 'var(--teal)' }}>
            <StethoscopeIcon size={24} />
          </div>
          <h2>No appointments scheduled</h2>
          <p>
            New patient bookings assigned to your profile will appear here for
            check-in and consultation tracking.
          </p>
        </section>
      ) : (
        <section className="card doctor-table-card" aria-label="Doctor appointments">
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Appointment No.</th>
                <th>Date</th>
                <th>Time</th>
                <th>Visit Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const badgeStyle =
                  STATUS_COLOUR_MAP[appt.status] || STATUS_COLOUR_MAP.booked;
                const action = NEXT_ACTION_MAP[appt.status];
                const isBusy = pendingId === appt._id;

                return (
                  <tr key={appt._id}>
                    <td data-label="Patient" className="doctor-cell-strong">
                      {appt.patientName}
                    </td>
                    <td data-label="Appointment No." className="appointment-no-cell">
                      {appt.appointmentNo}
                    </td>
                    <td data-label="Date">{formatDateDDMMYYYY(appt.date)}</td>
                    <td data-label="Time">{appt.timeSlot}</td>
                    <td data-label="Visit Type">
                      {appt.visitType === 'video' ? (
                        <span className="video-tag">
                          <VideoIcon size={12} />
                          <span>VIDEO</span>
                        </span>
                      ) : (
                        <span>in-person</span>
                      )}
                    </td>
                    <td data-label="Status">
                      <span className="status-pill" style={badgeStyle}>
                        {appt.status}
                      </span>
                    </td>
                    <td data-label="Action" className="doctor-action-cell">
                      {action ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleAdvanceStatus(appt)}
                        >
                          {isBusy ? 'Updating...' : action.label}
                        </button>
                      ) : (
                        <span className="no-action-label">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
