// pages/LoginPage.jsx
// The front door of the app: enter email and password to get in.

import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="brand brand-center">
          <span className="brand-logo">N</span>
          <div>
            <div className="brand-name">NOVYNTH</div>
            <div className="brand-sub">PEOPLE</div>
          </div>
        </div>
        <h2>Welcome back</h2>
        <p className="muted">Sign in to manage your team.</p>

        <form onSubmit={handleSubmit} className="form">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@novynth.labs"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              required
            />
          </label>

          {error && <div className="alert alert-error">{error}</div>}

          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="demo-box">
          <strong>Demo accounts</strong>
          <div>Admin: admin@novynth.labs / Admin@123456</div>
          <div>HR: hr@novynth.labs / Hr@123456</div>
          <div>Employee: diya.patel@novynth.labs / Emp@123456</div>
        </div>
      </div>
    </div>
  );
}
