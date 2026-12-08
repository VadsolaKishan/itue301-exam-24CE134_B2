import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={token ? (role === 'doctor' ? '/doctor' : '/book') : '/'} className="brand">
          <span className="brand-mark">+</span>
          <span>MediSlot</span>
        </Link>

        <nav className="nav-links" aria-label="Primary Navigation">
          {!token && (
            <Link to="/" className="nav-link">
              Sign In
            </Link>
          )}

          {token && role === 'patient' && (
            <>
              <Link to="/book" className="nav-link">
                Book Appointment
              </Link>
              <Link to="/my-appointments" className="nav-link">
                My Appointments
              </Link>
            </>
          )}

          {token && role === 'doctor' && (
            <Link to="/doctor" className="nav-link">
              Doctor Panel
            </Link>
          )}

          {token && role !== 'patient' && role !== 'doctor' && (
            <Link to="/my-appointments" className="nav-link">
              My Appointments
            </Link>
          )}
        </nav>

        {token && user && (
          <div className="nav-user">
            <span className="user-pill">
              {user.name} <span className="role-tag">{role}</span>
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="btn btn-outline btn-sm"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
