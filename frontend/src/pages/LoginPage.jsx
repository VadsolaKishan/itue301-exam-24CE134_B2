import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../api/client';
import {
  AlertIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  EyeIcon,
  StethoscopeIcon,
} from '../components/Icons';

export default function LoginPage() {
  const { user, token, role, login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login'); // 'login' | 'register'

  // Sign-in state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setPending(true);

    try {
      const loggedInUser = await login(email.trim(), password);
      showToast({
        title: `Welcome, ${loggedInUser.name}`,
        message: `Signed in as ${loggedInUser.role}`,
      });
      if (loggedInUser.role === 'doctor') {
        navigate('/doctor', { replace: true });
      } else if (loggedInUser.role === 'admin') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/book', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setPending(false);
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setPending(true);

    try {
      await apiRequest('/auth/register', {
        method: 'POST',
        body: {
          name: regName.trim(),
          email: regEmail.trim(),
          phone: regPhone.trim(),
          password: regPassword,
        },
      });

      setSuccessMsg('Patient account created. Sign in below to continue.');
      showToast({
        title: 'Account created',
        message: 'Sign in with your new patient credentials.',
      });
      setEmail(regEmail.trim());
      setPassword('');
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegPassword('');
      setShowRegPassword(false);
      setMode('login');
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your inputs.');
    } finally {
      setPending(false);
    }
  }

  const primaryCta = !token ? (
    <a href="#sign-in" className="btn btn-primary">
      Sign in to book
    </a>
  ) : role === 'doctor' ? (
    <Link to="/doctor" className="btn btn-primary">
      Open Doctor Panel
    </Link>
  ) : role === 'admin' ? (
    <Link to="/admin" className="btn btn-primary">
      Open Admin Dashboard
    </Link>
  ) : (
    <Link to="/book" className="btn btn-primary">
      Book Appointment
    </Link>
  );

  return (
    <main>
      <section className="hero-section fade-in">
        <div className="hero-grid">
          <div>
            <span className="hero-eyebrow">MediSlot Clinic Portal</span>
            <h1 className="hero-title">Book your clinic visit in minutes</h1>
            <p className="hero-subtitle">
              Choose an available specialist, compare in-person and video
              consultation fees upfront, and track every visit from one calm
              portal.
            </p>

            <div className="hero-actions">
              {primaryCta}
              <a href="#how-it-works" className="btn btn-outline">
                How it works
              </a>
            </div>

            <ul className="hero-highlights">
              <li>
                <CheckCircleIcon size={16} />
                <span>8 morning clinic slots (09:00–12:30)</span>
              </li>
              <li>
                <CheckCircleIcon size={16} />
                <span>20% off video consultations</span>
              </li>
              <li>
                <CheckCircleIcon size={16} />
                <span>Instant booking confirmation</span>
              </li>
            </ul>
          </div>

          <section id="sign-in" className="auth-card" aria-labelledby="auth-heading">
            {token && user ? (
              <div>
                <div className="auth-card-header">
                  <h2 id="auth-heading">Signed in as {user.name}</h2>
                  <p>
                    Active role: <strong>{role}</strong> ({user.email})
                  </p>
                </div>

                <div className="form-grid">
                  {role === 'doctor' ? (
                    <Link to="/doctor" className="btn btn-primary btn-full">
                      Go to Doctor Panel
                    </Link>
                  ) : role === 'admin' ? (
                    <Link to="/admin" className="btn btn-primary btn-full">
                      Go to Admin Dashboard
                    </Link>
                  ) : (
                    <>
                      <Link to="/book" className="btn btn-primary btn-full">
                        Book an Appointment
                      </Link>
                      <Link
                        to="/my-appointments"
                        className="btn btn-outline btn-full"
                      >
                        View My Appointments
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline btn-full"
                    onClick={logout}
                  >
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="auth-card-header">
                  <h2 id="auth-heading">
                    {mode === 'login' ? 'Sign in to MediSlot' : 'Create a patient account'}
                  </h2>
                  <p>
                    {mode === 'login'
                      ? 'Access appointment booking, visit tracking, or doctor tools.'
                      : 'Register once to book in-person or video clinic visits.'}
                  </p>
                </div>

                <div className="tabs" role="tablist" aria-label="Account actions">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
                    onClick={() => {
                      setMode('register');
                      setError('');
                      setSuccessMsg('');
                    }}
                  >
                    Register Patient
                  </button>
                </div>

                {error && (
                  <div className="alert alert-error" role="alert">
                    <AlertIcon size={18} />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="alert alert-success" role="status">
                    <CheckCircleIcon size={18} />
                    <span>{successMsg}</span>
                  </div>
                )}

                {mode === 'login' ? (
                  <form className="form-grid" onSubmit={handleLoginSubmit}>
                    <div className="field">
                      <label htmlFor="login-email">Email address</label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="you@gmail.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="login-password">Password</label>
                      <div className="password-wrap">
                        <input
                          id="login-password"
                          type={showLoginPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          placeholder="Enter your password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          aria-label={
                            showLoginPassword ? 'Hide password' : 'Show password'
                          }
                          aria-pressed={showLoginPassword}
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                        >
                          <EyeIcon open={showLoginPassword} size={15} />
                          <span>{showLoginPassword ? 'Hide' : 'Show'}</span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary btn-full"
                      disabled={pending}
                    >
                      {pending ? 'Signing in...' : 'Sign In'}
                    </button>
                  </form>
                ) : (
                  <form className="form-grid" onSubmit={handleRegisterSubmit}>
                    <div className="field">
                      <label htmlFor="reg-name">Full name</label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="Aarav Patel"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="reg-email">Email address</label>
                      <input
                        id="reg-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="aarav@gmail.com"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="reg-phone">Phone number (10 digits)</label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        pattern="\d{10}"
                        title="Enter a 10-digit phone number"
                        placeholder="9876543210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="reg-password">
                        Password (at least 6 characters)
                      </label>
                      <div className="password-wrap">
                        <input
                          id="reg-password"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          minLength={6}
                          placeholder="Create a password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                        />
                        <button
                          type="button"
                          className="password-toggle"
                          aria-label={
                            showRegPassword ? 'Hide password' : 'Show password'
                          }
                          aria-pressed={showRegPassword}
                          onClick={() => setShowRegPassword((prev) => !prev)}
                        >
                          <EyeIcon open={showRegPassword} size={15} />
                          <span>{showRegPassword ? 'Hide' : 'Show'}</span>
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary btn-full"
                      disabled={pending}
                    >
                      {pending ? 'Creating account...' : 'Create Patient Account'}
                    </button>
                  </form>
                )}
              </>
            )}
          </section>
        </div>
      </section>

      <section id="how-it-works" className="how-section">
        <div className="section-heading">
          <h2>How it works</h2>
          <p>
            Three straightforward steps from choosing your doctor to tracking
            your consultation.
          </p>
        </div>

        <div className="steps-grid">
          <article className="step-card">
            <div className="step-icon">
              <StethoscopeIcon size={20} />
            </div>
            <div className="step-number">Step 1</div>
            <h3>Choose a doctor</h3>
            <p>
              View clinic specialists with live availability status and
              consultation fees before picking your visit.
            </p>
          </article>

          <article className="step-card">
            <div className="step-icon">
              <CalendarIcon size={20} />
            </div>
            <div className="step-number">Step 2</div>
            <h3>Select a slot &amp; visit type</h3>
            <p>
              Pick any open 30-minute morning slot between 09:00 and 12:30 for an
              in-person visit or an 80%-fee video consultation.
            </p>
          </article>

          <article className="step-card">
            <div className="step-icon">
              <ClockIcon size={20} />
            </div>
            <div className="step-number">Step 3</div>
            <h3>Track your visit</h3>
            <p>
              Receive a unique appointment number right away, filter appointments
              by status or visit type, and cancel booked slots if plans change.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}
