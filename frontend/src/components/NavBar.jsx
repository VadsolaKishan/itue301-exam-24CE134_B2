import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CloseIcon, MediSlotLogo, MenuIcon } from './Icons';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close mobile menu when route changes or Escape is pressed
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  function handleSignOut() {
    setMenuOpen(false);
    logout();
    navigate('/', { replace: true });
  }

  function renderNavLinks(isMobile = false) {
    const closeIfMobile = () => {
      if (isMobile) setMenuOpen(false);
    };

    if (!token) {
      return (
        <a
          href="#how-it-works"
          className="nav-link"
          onClick={closeIfMobile}
        >
          How it works
        </a>
      );
    }

    if (role === 'doctor') {
      return (
        <NavLink
          to="/doctor"
          className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          onClick={closeIfMobile}
        >
          Doctor Panel
        </NavLink>
      );
    }

    if (role === 'patient') {
      return (
        <>
          <NavLink
            to="/book"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            Book Appointment
          </NavLink>
          <NavLink
            to="/my-appointments"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            My Appointments
          </NavLink>
        </>
      );
    }

    if (role === 'admin') {
      return (
        <>
          <NavLink
            to="/admin"
            end
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/admin/doctors"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            Doctors
          </NavLink>
          <NavLink
            to="/admin/patients"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            Patients
          </NavLink>
          <NavLink
            to="/admin/appointments"
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            onClick={closeIfMobile}
          >
            All Appointments
          </NavLink>
        </>
      );
    }

    return null;
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" aria-label="MediSlot Home">
          <MediSlotLogo size={36} />
          <span className="brand-text">
            Medi<span className="brand-accent">Slot</span>
          </span>
        </Link>

        <div className="nav-desktop">
          <nav className="nav-links" aria-label="Primary Navigation">
            {renderNavLinks(false)}
          </nav>

          <div className="nav-actions">
            {!token ? (
              <a href="#sign-in" className="btn btn-primary btn-sm">
                Sign in
              </a>
            ) : (
              <>
                {user && (
                  <span className="user-pill">
                    <span>{user.name}</span>
                    <span className="role-tag">{role}</span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn btn-outline btn-sm"
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-menu"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
        </button>
      </div>

      <div
        id="mobile-nav-menu"
        className={`mobile-menu ${menuOpen ? 'open' : ''}`}
      >
        {renderNavLinks(true) && (
          <nav aria-label="Mobile Navigation">{renderNavLinks(true)}</nav>
        )}
        <div className="mobile-menu-footer">
          {!token ? (
            <a
              href="#sign-in"
              className="btn btn-primary btn-full"
              onClick={() => setMenuOpen(false)}
            >
              Sign in
            </a>
          ) : (
            <>
              {user && (
                <div className="user-pill">
                  <span>{user.name}</span>
                  <span className="role-tag">{role}</span>
                </div>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="btn btn-outline btn-full"
              >
                Sign out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
