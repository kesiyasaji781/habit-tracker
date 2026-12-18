import React, { useEffect, useRef, useState } from 'react';
import { LogOut, User, BarChart2 } from 'lucide-react';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import {
  clearCachedSession,
  getCachedUser,
  safeFetch,
  setCachedUser,
} from './utils/api';

export default function App() {
  const initialUser = getCachedUser();
  const [user, setUser] = useState(initialUser);
  const [page, setPage] = useState(initialUser ? 'dashboard' : 'login'); // dashboard, profile, login, register
  const [notification, setNotification] = useState(null);
  const [verifying, setVerifying] = useState(true);
  const [serverSlow, setServerSlow] = useState(false);
  const authEpochRef = useRef(0);
  const hadCachedUserRef = useRef(Boolean(initialUser));

  const showNotification = (message, isError = false) => {
    setNotification({ message, isError });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  useEffect(() => {
    const epoch = authEpochRef.current;
    const hadCachedUser = hadCachedUserRef.current;
    const slowTimer = setTimeout(() => {
      setServerSlow(true);
    }, 2500);

    const verifySession = async () => {
      try {
        const data = await safeFetch('/api/auth/status');
        if (authEpochRef.current !== epoch) return;

        if (data.authenticated) {
          setCachedUser(data.user);
          setUser(data.user);
          setPage((prev) => (prev === 'login' || prev === 'register' ? 'dashboard' : prev));
        } else if (hadCachedUser) {
          clearCachedSession();
          setUser(null);
          setPage('login');
          showNotification('Your session expired. Please log in again.');
        }
      } catch (err) {
        if (authEpochRef.current !== epoch) return;
        console.error('Auth verification failed', err);
        if (hadCachedUser) {
          showNotification('Could not reach server yet — showing cached view.', true);
        }
      } finally {
        clearTimeout(slowTimer);
        if (authEpochRef.current === epoch) {
          setVerifying(false);
          setServerSlow(false);
        }
      }
    };

    verifySession();
    return () => clearTimeout(slowTimer);
  }, []);

  const handleLoginSuccess = (userData) => {
    authEpochRef.current += 1;
    setVerifying(false);
    setServerSlow(false);
    setCachedUser(userData);
    setUser(userData);
    showNotification('Welcome back! You logged in successfully.');
    setPage('dashboard');
  };

  const handleRegisterSuccess = () => {
    showNotification('Registration successful! Please log in.');
    setPage('login');
  };

  const handleLogout = async () => {
    authEpochRef.current += 1;
    try {
      await safeFetch('/api/auth/logout', { method: 'POST' });
      clearCachedSession();
      setUser(null);
      showNotification('You logged out successfully.');
      setPage('login');
    } catch (err) {
      if (err.isUnauthorized) {
        clearCachedSession();
        setUser(null);
        setPage('login');
        return;
      }
      showNotification('Logout error: ' + err.message, true);
    }
  };

  const handleSessionExpired = () => {
    authEpochRef.current += 1;
    clearCachedSession();
    setUser(null);
    setPage('login');
    showNotification('Session expired. Please log in again.', true);
  };

  return (
    <div className="app-container">
      {/* Navbar (Only show when logged in) */}
      {user && (
        <nav className="navbar">
          <a
            href="#"
            className="brand-link"
            onClick={(e) => {
              e.preventDefault();
              setPage('dashboard');
            }}
          >
            <span className="brand-logo">🌱</span>
            <span>Smart Habit Tracker</span>
          </a>

          <div className="nav-links">
            {verifying && serverSlow && (
              <span className="sync-pill" title="Waking up backend server">
                Connecting...
              </span>
            )}

            <button
              className={`btn ${page === 'dashboard' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPage('dashboard')}
            >
              <BarChart2 size={16} />
              Dashboard
            </button>

            <button
              className={`btn ${page === 'profile' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPage('profile')}
            >
              <User size={16} />
              Profile
            </button>

            <button className="btn btn-danger" onClick={handleLogout}>
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </nav>
      )}

      {/* Global Notifications */}
      {notification && (
        <div className={`alert-banner ${notification.isError ? 'alert-banner-error' : ''}`}>
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="btn btn-secondary btn-icon"
            style={{ padding: '0.2rem', borderRadius: '50%' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Authentication and Content Views */}
      {!user ? (
        page === 'login' ? (
          <Login
            onLoginSuccess={handleLoginSuccess}
            onNavigate={setPage}
            serverWaking={verifying && serverSlow}
          />
        ) : (
          <Register
            onRegisterSuccess={handleRegisterSuccess}
            onNavigate={setPage}
            serverWaking={verifying && serverSlow}
          />
        )
      ) : page === 'dashboard' ? (
        <Dashboard userId={user.id} onUnauthorized={handleSessionExpired} />
      ) : (
        <Profile userId={user.id} onUnauthorized={handleSessionExpired} />
      )}
    </div>
  );
}
