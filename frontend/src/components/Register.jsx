import React, { useEffect, useState } from 'react';
import { safeFetch } from '../utils/api';

export default function Register({ onRegisterSuccess, onNavigate, serverWaking = false }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [takingLong, setTakingLong] = useState(false);

  useEffect(() => {
    if (!loading) {
      setTakingLong(false);
      return;
    }
    const timer = setTimeout(() => setTakingLong(true), 3000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await safeFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });

      onRegisterSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-card">
        <div className="auth-header">
          <span className="brand-logo">🌱</span>
          <h2 className="auth-title">Create Account</h2>
          <p className="auth-subtitle">Join us and start building positive habits</p>
        </div>

        {error && (
          <div className="alert-banner alert-banner-error" style={{ margin: '0 0 1.5rem 0', width: '100%' }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <input
              type="text"
              className="form-control"
              placeholder="choose a username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem', padding: '0.75rem' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>

          {(takingLong || (serverWaking && !error)) && (
            <p className="auth-hint">
              Waking up the backend server — first connection after inactivity can take ~30–50s.
            </p>
          )}
        </form>

        <div className="auth-footer">
          Already have an account?
          <a
            href="#"
            className="auth-link"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('login');
            }}
          >
            Sign in
          </a>
        </div>
      </div>
    </div>
  );
}
