import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertIcon, CloseIcon, VideoIcon } from '../components/Icons';
import {
  formatDateDDMMYYYY,
  STATUS_COLOUR_MAP,
} from '../utils/appointmentDisplay';

export default function AdminPatientsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Patient appointment history modal state
  const [historyPatient, setHistoryPatient] = useState(null);
  const [historyAppointments, setHistoryAppointments] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/admin/patients', { token });
      setPatients(data.patients || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to load registered patients.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  useEffect(() => {
    if (!historyPatient) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') setHistoryPatient(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [historyPatient]);

  async function handleOpenHistory(patient) {
    setHistoryPatient(patient);
    setHistoryAppointments([]);
    setHistoryError('');
    setHistoryLoading(true);

    try {
      const data = await apiRequest(`/admin/patients/${patient._id}/appointments`, {
        token,
      });
      setHistoryAppointments(data.appointments || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setHistoryError(err.message || 'Unable to load patient appointment history.');
    } finally {
      setHistoryLoading(false);
    }
  }

  const normalizedQuery = search.trim().toLowerCase();
  const filteredPatients = patients.filter(
    (p) =>
      !normalizedQuery ||
      (p.name && p.name.toLowerCase().includes(normalizedQuery)) ||
      (p.email && p.email.toLowerCase().includes(normalizedQuery))
  );

  return (
    <main className="container fade-in">
      <div className="page-header">
        <div>
          <h1>Registered Patients</h1>
          <p>
            Search patient accounts and inspect their clinic appointment history.
          </p>
        </div>
        {!loading && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchPatients}
          >
            Refresh list
          </button>
        )}
      </div>

      {!loading && !error && (
        <section className="card search-bar-card" aria-label="Search patients">
          <div className="field">
            <label htmlFor="patient-search">Search patients</label>
            <input
              id="patient-search"
              type="search"
              placeholder="Search by patient name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </section>
      )}

      {loading ? (
        <div className="skeleton-grid" aria-busy="true" aria-label="Loading patients">
          {[1, 2].map((idx) => (
            <div key={idx} className="skeleton-card">
              <div className="skeleton-line w-40" />
              <div className="skeleton-line w-65" />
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
            onClick={fetchPatients}
          >
            Retry
          </button>
        </section>
      ) : patients.length === 0 ? (
        <section className="empty-state">
          <h2>No registered patients</h2>
          <p>Registered patient accounts will appear here.</p>
        </section>
      ) : filteredPatients.length === 0 ? (
        <section className="empty-state">
          <h2>No matching patients</h2>
          <p>No patients matched &ldquo;{search}&rdquo;.</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSearch('')}
          >
            Clear search
          </button>
        </section>
      ) : (
        <section className="card doctor-table-card" aria-label="Patients list">
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredPatients.map((patient) => (
                <tr key={patient._id}>
                  <td data-label="Name" className="doctor-cell-strong">
                    {patient.name}
                  </td>
                  <td data-label="Email" className="wrap-anywhere">
                    {patient.email}
                  </td>
                  <td data-label="Action">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleOpenHistory(patient)}
                    >
                      View History
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {historyPatient &&
        createPortal(
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setHistoryPatient(null);
            }}
          >
            <div
              className="modal-card modal-card-wide"
              role="dialog"
              aria-modal="true"
              aria-labelledby="history-modal-title"
            >
              <div className="modal-header">
                <div>
                  <span className="appointment-no wrap-anywhere">
                    {historyPatient.email}
                  </span>
                  <h2 id="history-modal-title">
                    {historyPatient.name} — Appointment History
                  </h2>
                </div>
                <button
                  type="button"
                  className="toast-close"
                  aria-label="Close appointment history"
                  onClick={() => setHistoryPatient(null)}
                >
                  <CloseIcon size={18} />
                </button>
              </div>

              <div style={{ marginTop: '1rem' }}>
                {historyLoading ? (
                  <div className="loading-state">Loading appointment history...</div>
                ) : historyError ? (
                  <div className="alert alert-error" role="alert">
                    <AlertIcon size={18} />
                    <span>{historyError}</span>
                  </div>
                ) : historyAppointments.length === 0 ? (
                  <div className="empty-state">
                    <p style={{ marginBottom: 0 }}>
                      This patient has no appointments yet.
                    </p>
                  </div>
                ) : (
                  <div className="history-list">
                    {historyAppointments.map((appt) => {
                      const badgeStyle =
                        STATUS_COLOUR_MAP[appt.status] ||
                        STATUS_COLOUR_MAP.booked;
                      return (
                        <div key={appt._id} className="history-item">
                          <div className="history-item-top">
                            <div>
                              <span className="appointment-no">
                                {appt.appointmentNo}
                              </span>
                              <div className="doctor-cell-strong">
                                {appt.doctorName}
                              </div>
                            </div>
                            <div className="appointment-badges">
                              {appt.visitType === 'video' && (
                                <span className="video-tag">
                                  <VideoIcon size={12} />
                                  <span>VIDEO</span>
                                </span>
                              )}
                              <span className="status-pill" style={badgeStyle}>
                                {appt.status}
                              </span>
                            </div>
                          </div>
                          <div className="history-item-meta">
                            <span>{formatDateDDMMYYYY(appt.date)}</span>
                            <span>{appt.timeSlot}</span>
                            <span>{appt.visitType}</span>
                            <span>₹{appt.fee}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginTop: '1.25rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setHistoryPatient(null)}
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
