import { useAuth } from '../context/AuthContext';

export default function DoctorPanel() {
  const { user } = useAuth();

  return (
    <main className="container">
      <div className="page-header">
        <h1>Doctor Consultation Panel</h1>
        <p>
          Welcome{user ? `, ${user.name}` : ''}. Manage clinic queue statuses and
          doctor availability.
        </p>
      </div>

      <section className="card">
        <h2>Patient Status Updates</h2>
        <p style={{ color: '#475569' }}>
          Placeholder for live appointment queue controls. Doctors advance visits
          strictly forward through the clinic workflow:
        </p>
        <div className="alert alert-info">
          <strong>Status Sequence:</strong> booked &rarr; checked-in &rarr;
          in-consultation &rarr; completed
        </div>
        <p style={{ color: '#475569', marginBottom: 0 }}>
          Backend endpoints ready: <code>PATCH /api/v1/appointments/:id/status</code>{' '}
          and <code>PATCH /api/v1/doctors/:id</code>.
        </p>
      </section>
    </main>
  );
}
