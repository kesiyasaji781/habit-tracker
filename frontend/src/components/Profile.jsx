import React, { useEffect, useRef, useState } from 'react';
import {
  getCachedData,
  getProfileCacheKey,
  safeFetch,
  setCachedData,
} from '../utils/api';

export default function Profile({ userId, onUnauthorized }) {
  const cacheKey = userId ? getProfileCacheKey(userId) : null;
  const cached = cacheKey ? getCachedData(cacheKey) : null;

  const [profile, setProfile] = useState(cached);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState('');
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await safeFetch('/api/profile');
        setProfile(data);
        setError('');
        if (cacheKey) {
          setCachedData(cacheKey, data);
        }
      } catch (err) {
        if (err.isUnauthorized && onUnauthorizedRef.current) {
          onUnauthorizedRef.current();
          return;
        }
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [cacheKey]);

  if (loading) {
    return (
      <div className="dashboard-main" style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
        <h3>Loading profile...</h3>
      </div>
    );
  }

  if (!profile && error) {
    return (
      <div className="dashboard-main">
        <div className="alert-banner alert-banner-error">
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-main">
      {error && (
        <div className="alert-banner alert-banner-error" style={{ marginBottom: '1.5rem' }}>
          <span>{error}</span>
        </div>
      )}
      <div className="glass-card profile-card">
        <div className="profile-avatar">
          {profile.username ? profile.username.substring(0, 2).toUpperCase() : 'U'}
        </div>
        <h2 className="profile-name">{profile.username}</h2>
        <p style={{ color: 'var(--text-muted)' }}>Habit Tracker Member</p>

        <div className="profile-streak-box">
          <div className="streak-metric">
            <div className="streak-metric-title">Total Active Habits</div>
            <div className="streak-metric-val">{profile.total_habits}</div>
          </div>

          <div className="streak-metric streak-metric-warning">
            <div className="streak-metric-title">Total Combined Streak</div>
            <div className="streak-metric-val">🔥 {profile.total_streak}</div>
          </div>
        </div>

        <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
          Keep up the great work! Every day you check off your habits contributes to building long-term positive routines.
        </p>
      </div>
    </div>
  );
}
