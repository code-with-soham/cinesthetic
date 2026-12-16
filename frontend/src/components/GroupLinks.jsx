import { useState, useEffect } from 'react';
import { ArrowRight, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useBooking } from '../context/BookingContext.jsx';
import { apiRequest } from '../services/apiClient.js';

const rooms = '/api/groups';
const post = async (path, body = {}) => (await apiRequest(path, { method: 'POST', body })).data;

export function StartGroup({ eventId }) {
  const { isAuthenticated, isAdmin, openAuthModal } = useAuth();
  const { setViewState } = useBooking();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (isAdmin) return null;
  async function create() {
    if (!isAuthenticated) return openAuthModal('user');
    setBusy(true);
    setError('');
    try {
      const { code } = await post(rooms, { eventId });
      setViewState({ type: 'group', code });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="party-box party-banner">
      <div className="party-line">
        <div>
          <span className="party-label">
            <Users size={16} /> Watch together
          </span>
          <h3>Going with friends?</h3>
          <p>Vote on a show, sit together and pay separately. 2–8 people.</p>
        </div>
        <button className="cine-btn cine-btn-secondary" disabled={busy} onClick={create}>
          {busy ? 'Creating…' : 'Start a group'} <ArrowRight size={16} />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function GroupList() {
  const { setViewState } = useBooking();
  const [list, setList] = useState([]);
  useEffect(() => {
    let live = true;
    apiRequest(rooms)
      .then((r) => {
        if (live) setList(r.data);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  if (!list.length) return null;
  return (
    <section className="party-box">
      <span className="party-label">
        <Users size={16} /> Recent groups
      </span>
      {list.map((g) => (
        <button
          key={g.code}
          className="party-line party-choice party-shortcut"
          onClick={() => setViewState({ type: 'group', code: g.code })}
        >
          <strong>{g.title}</strong>
          <span>
            {g.count} members · {g.stage} <ArrowRight size={14} />
          </span>
        </button>
      ))}
    </section>
  );
}
