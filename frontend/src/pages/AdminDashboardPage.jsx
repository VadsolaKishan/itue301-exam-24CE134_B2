import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertIcon, VideoIcon } from '../components/Icons';
import {
  formatDateDDMMYYYY,
  STATUS_COLOUR_MAP,
} from '../utils/appointmentDisplay';

export default function AdminDashboardPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [counts, setCounts] = useState({
    totalDoctors: 0,
    registeredPatients: 0,
    bookedAppointments: 0,
    cancelledAppointments: 0,
  });
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/admin/dashboard', { token });
      setCounts(
        data.counts || {
          totalDoctors: 0,
          registeredPatients: 0,
          bookedAppointments: 0,
          cancelledAppointments: 0,
        }
      );
      setRecentAppointments(data.recentAppointments || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return (
    <main className="container fade-in">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p>Overview of clinic doctors, registered patients, and appointments.</p>
        </div>
        <Link to="/admin/appointments" className="btn btn-primary btn-sm">
          View All Appointments
        </Link>
      </div>

      {loading ? (
        <div className="skeleton-grid" aria-busy="true" aria-label="Loading dashboard">
          {[1, 2, 3, 4].map((idx) => (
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
            onClick={fetchDashboard}
          >
            Retry
          </button>
        </section>
      ) : (
        <>
          <section className="stats-grid" aria-label="Clinic summary counts">
            <article className="card stat-card">
              <span className="stat-label">Total Doctors</span>
              <strong className="stat-value">{counts.totalDoctors}</strong>
            </article>
            <article className="card stat-card">
              <span className="stat-label">Registered Patients</span>
              <strong className="stat-value">{counts.registeredPatients}</strong>
            </article>
            <article className="card stat-card">
              <span className="stat-label">Booked Appointments</span>
              <strong className="stat-value">{counts.bookedAppointments}</strong>
            </article>
            <article className="card stat-card">
              <span className="stat-label">Cancelled Appointments</span>
              <strong className="stat-value">
                {counts.cancelledAppointments}
              </strong>
            </article>
          </section>

          <section className="section-block" aria-labelledby="recent-heading">
            <div className="section-bar">
              <h2 id="recent-heading">Recent Appointments</h2>
            </div>

            {recentAppointments.length === 0 ? (
              <div className="empty-state">
                <h3>No appointments yet</h3>
                <p>Booked clinic visits will appear here once patients schedule.</p>
              </div>
            ) : (
              <div className="card doctor-table-card">
                <table className="doctor-table">
                  <thead>
                    <tr>
                      <th>Appointment No.</th>
                      <th>Patient</th>
                      <th>Doctor</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Visit Type</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppointments.map((appt) => {
                      const badgeStyle =
                        STATUS_COLOUR_MAP[appt.status] ||
                        STATUS_COLOUR_MAP.booked;
                      return (
                        <tr key={appt._id}>
                          <td
                            data-label="Appointment No."
                            className="appointment-no-cell"
                          >
                            {appt.appointmentNo}
                          </td>
                          <td
                            data-label="Patient"
                            className="doctor-cell-strong"
                          >
                            {appt.patientName}
                          </td>
                          <td data-label="Doctor">{appt.doctorName}</td>
                          <td data-label="Date">
                            {formatDateDDMMYYYY(appt.date)}
                          </td>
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
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
