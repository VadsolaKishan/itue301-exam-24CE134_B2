import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AlertIcon } from '../components/Icons';

export default function AdminDoctorsPage() {
  const { token, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState('');

  const fetchDoctors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/admin/doctors', { token });
      setDoctors(data.doctors || []);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to load doctors.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  async function handleToggleAvailability(doc) {
    setActionError('');
    setPendingId(doc._id);
    const nextAvailable = !doc.isAvailable;

    try {
      await apiRequest(`/admin/doctors/${doc._id}`, {
        method: 'PATCH',
        token,
        body: { isAvailable: nextAvailable },
      });

      // Refresh displayed availability from the backend after saving
      const refreshed = await apiRequest('/admin/doctors', { token });
      setDoctors(refreshed.doctors || []);

      showToast({
        title: 'Availability updated',
        message: `${doc.name} is now ${nextAvailable ? 'Available' : 'Unavailable'}.`,
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      const msg = err.message || 'Unable to update doctor availability.';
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
          <h1>Manage Doctors</h1>
          <p>
            Review clinic specialists and toggle booking availability across
            the portal.
          </p>
        </div>
        {!loading && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={fetchDoctors}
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
        <div className="skeleton-grid" aria-busy="true" aria-label="Loading doctors">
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
            onClick={fetchDoctors}
          >
            Retry
          </button>
        </section>
      ) : doctors.length === 0 ? (
        <section className="empty-state">
          <h2>No doctors found</h2>
          <p>No doctor profiles are currently stored in MongoDB.</p>
        </section>
      ) : (
        <section className="card doctor-table-card" aria-label="Doctors list">
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Doctor Name</th>
                <th>Specialization</th>
                <th>Consultation Fee</th>
                <th>Availability</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doc) => {
                const isBusy = pendingId === doc._id;
                return (
                  <tr key={doc._id}>
                    <td data-label="Doctor Name" className="doctor-cell-strong">
                      {doc.name}
                    </td>
                    <td data-label="Specialization">{doc.specialization}</td>
                    <td data-label="Consultation Fee">₹{doc.consultationFee}</td>
                    <td data-label="Availability">
                      <span
                        className={`avail-pill ${
                          doc.isAvailable ? 'open' : 'closed'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </td>
                    <td data-label="Action">
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          doc.isAvailable ? 'btn-outline' : 'btn-primary'
                        }`}
                        disabled={isBusy}
                        onClick={() => handleToggleAvailability(doc)}
                      >
                        {isBusy
                          ? 'Saving...'
                          : doc.isAvailable
                            ? 'Mark Unavailable'
                            : 'Mark Available'}
                      </button>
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
