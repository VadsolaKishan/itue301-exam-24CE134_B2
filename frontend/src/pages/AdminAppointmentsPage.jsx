import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { AlertIcon, VideoIcon } from '../components/Icons';
import {
  formatDateDDMMYYYY,
  STATUS_COLOUR_MAP,
} from '../utils/appointmentDisplay';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

export default function AdminAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [doctorFilter, setDoctorFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [apptRes, docRes] = await Promise.all([
        apiRequest('/admin/appointments', { token }),
        apiRequest('/admin/doctors', { token }),
      ]);
      setAppointments(apptRes.appointments || []);
      setDoctors(docRes.doctors || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredAppointments = appointments.filter((appt) => {
    const matchesDoctor =
      doctorFilter === 'All' || String(appt.doctorId) === doctorFilter;
    const apptDateYMD = appt.date ? new Date(appt.date).toISOString().slice(0, 10) : '';
    const matchesDate = !dateFilter || apptDateYMD === dateFilter;
    const matchesStatus =
      statusFilter === 'All' || appt.status === statusFilter;

    return matchesDoctor && matchesDate && matchesStatus;
  });

  return (
    <main className="container fade-in">
      <div className="page-header">
        <div>
          <h1>All Appointments</h1>
          <p>
            Read-only overview of all clinic bookings across doctors and
            patients.
          </p>
        </div>
        {!loading && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchData}
          >
            Refresh list
          </button>
        )}
      </div>

      {!loading && !error && (
        <section
          className="admin-filters-bar"
          aria-label="Filter all appointments"
        >
          <div className="field">
            <label htmlFor="admin-doctor-filter">Doctor</label>
            <select
              id="admin-doctor-filter"
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
            >
              <option value="All">All</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id}>
                  {doc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="admin-date-filter">Date</label>
            <input
              id="admin-date-filter"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="admin-status-filter">Status</label>
            <select
              id="admin-status-filter"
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

          <div className="filter-reset-wrap">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setDoctorFilter('All');
                setDateFilter('');
                setStatusFilter('All');
              }}
            >
              Reset
            </button>
          </div>
        </section>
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
        <section className="card" role="alert">
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            <AlertIcon size={18} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={fetchData}
          >
            Retry
          </button>
        </section>
      ) : appointments.length === 0 ? (
        <section className="empty-state">
          <h2>No appointments found</h2>
          <p>No appointments have been booked in the clinic yet.</p>
        </section>
      ) : filteredAppointments.length === 0 ? (
        <section className="empty-state">
          <h2>No matching appointments</h2>
          <p>No appointments matched the selected doctor, date, and status.</p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setDoctorFilter('All');
              setDateFilter('');
              setStatusFilter('All');
            }}
          >
            Reset filters
          </button>
        </section>
      ) : (
        <section
          className="card doctor-table-card"
          aria-label="All clinic appointments"
        >
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Appointment No.</th>
                <th>Patient</th>
                <th>Doctor</th>
                <th>Date</th>
                <th>Time Slot</th>
                <th>Visit Type</th>
                <th>Fee</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.map((appt) => {
                const badgeStyle =
                  STATUS_COLOUR_MAP[appt.status] || STATUS_COLOUR_MAP.booked;
                return (
                  <tr key={appt._id}>
                    <td
                      data-label="Appointment No."
                      className="appointment-no-cell"
                    >
                      {appt.appointmentNo}
                    </td>
                    <td data-label="Patient" className="doctor-cell-strong">
                      {appt.patientName}
                    </td>
                    <td data-label="Doctor">{appt.doctorName}</td>
                    <td data-label="Date">{formatDateDDMMYYYY(appt.date)}</td>
                    <td data-label="Time Slot">{appt.timeSlot}</td>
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
                    <td data-label="Fee">₹{appt.fee}</td>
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
        </section>
      )}
    </main>
  );
}
