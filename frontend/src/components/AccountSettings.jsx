import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';

export function AccountSettings() {
  const { currentUser, setCurrentUser, logout, openAuthModal } = useAuth();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setMessage('');
    try {
      if (values.currentPassword) {
        await authService.changePassword(values);
        await logout();
        openAuthModal(currentUser.role);
      } else {
        setCurrentUser(await authService.updateProfile(values));
        setMessage('Profile saved.');
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  const layout = { display: 'grid', gap: '0.75rem' };
  return (
    <>
      <p>{currentUser.email} · {currentUser.role}</p>
      <form onSubmit={submit} style={layout}>
        <label>Full name<input className="cine-input" name="fullName" defaultValue={currentUser.fullName} minLength={2} maxLength={100} required /></label>
        <label>Phone<input className="cine-input" name="phone" type="tel" placeholder="7557804027" defaultValue={currentUser.phone} /></label>
        <button className="cine-btn cine-btn-primary" disabled={busy}>Save profile</button>
      </form>
      {message && <p role="status">{message}</p>}
      {currentUser.googleOnly ? <p>Use your Google account to manage your password.</p> : <form onSubmit={submit} style={layout}>
        <label>Current password<input className="cine-input" name="currentPassword" type="password" autoComplete="current-password" required /></label>
        <label>New password<input className="cine-input" name="newPassword" type="password" minLength={8} autoComplete="new-password" required /></label>
        <label>Confirm password<input className="cine-input" name="confirmPassword" type="password" minLength={8} autoComplete="new-password" required /></label>
        <button className="cine-btn cine-btn-secondary" disabled={busy}>Change password and sign out</button>
      </form>}
    </>
  );
}
