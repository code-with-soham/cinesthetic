import { useState, useEffect, useRef } from 'react';
import { Activity, Play, ShieldCheck, Timer, Database, CircleAlert } from 'lucide-react';
import { apiRequest } from '../../services/apiClient.js';

const modes = [
  ['single', 'One seat', 'All requests compete for the same seat.'],
  ['overlap', 'Shared seat', 'Two pairs overlap by one seat. Only one pair can win.'],
  ['separate', 'Separate pairs', 'Two pairs request independent blocks. Both should succeed.'],
];
const path = '/api/admin/simulations';
export function Simulator() {
  const [mode, setMode] = useState('single');
  const [count, setCount] = useState(20);
  const [seat, setSeat] = useState('B7');
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const n = mode === 'single' ? count : 2;
  const run = async () => {
    setBusy(true);
    setError('');
    setJob(null);
    try {
      let { data } = await apiRequest(path, { method: 'POST', body: { mode, count: n, seat } });
      for (let i = 0; active.current && data.state === 'running'; i++) {
        if (i >= 120) throw new Error('Run timed out. Please retry.');
        setJob(data);
        await new Promise((r) => setTimeout(r, 450));
        if (!active.current) return;
        data = (await apiRequest(path + '/' + data.id)).data;
      }
      if (data.state !== 'complete') throw new Error('Run interrupted. No verification result available.');
      setJob(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const results = job?.results || Array(n).fill('waiting');
  const seats = Array.from(
    { length: mode === 'single' ? 1 : mode === 'overlap' ? 3 : 4 },
    (_, i) => seat[0] + (+seat[1] + i),
  );
  const held = results.filter((r) => r === 'held').length;
  const conflicts = results.filter((r) => r === 'conflict').length;
  const errors = results.filter((r) => r === 'error').length;
  const reset = (fn, value) => {
    fn(value);
    setJob(null);
    setError('');
  };
  return (
    <section className="party-box lab">
      <div className="party-line">
        <span className="party-label">
          <Activity size={16} /> Admin lab
        </span>
        <span className="party-pill">
          <Database size={14} /> Isolated inventory
        </span>
      </div>
      <h2>Live concurrency simulator</h2>
      <p>
        Race simultaneous requests through the seat-hold service. Test seats are removed after each run.
      </p>
      <div className="lab-grid">
        <div className="party-stack">
          {modes.map(([key, label, desc]) => (
            <button
              key={key}
              className="party-choice"
              disabled={busy}
              aria-pressed={mode === key}
              onClick={() => reset(setMode, key)}
            >
              <strong>{label}</strong>
              <span>{desc}</span>
            </button>
          ))}
          <div className="party-line">
            <label>
              First seat
              <select disabled={busy} value={seat} onChange={(e) => reset(setSeat, e.target.value)}>
                {Array.from('ABCDEFGHIJ').flatMap((r) =>
                  Array.from({ length: 9 }, (_, i) => <option key={r + i}>{r + (i + 1)}</option>),
                )}
              </select>
            </label>
            <label>
              Requests
              <select
                value={n}
                disabled={busy || mode !== 'single'}
                onChange={(e) => reset(setCount, Number(e.target.value))}
              >
                {[2, 5, 10, 20, 50, 100].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="cine-btn cine-btn-primary" disabled={busy} onClick={run}>
            <Play size={16} />
            {busy ? 'Running…' : 'Run simulation'}
          </button>
        </div>
        <div className="party-stack lab-board">
          <div className="party-line">
            <span className="party-label">Seat ownership</span>
            <span className="party-pill">
              <Timer size={14} />
              {job?.ms != null ? job.ms + ' ms' : 'Round time'}
            </span>
          </div>
          <div className="lab-seats">
            {seats.map((s, i) => {
              const owner = job?.owners?.[i];
              return (
                <div className={owner > 0 ? 'won' : ''} key={s}>
                  <strong>{s}</strong>
                  <small>
                    {owner == null ? 'Ready' : owner > 0 ? '#' + owner : owner === 0 ? 'Free' : 'Unknown'}
                  </small>
                </div>
              );
            })}
          </div>
          <div className="lab-metrics">
            {[
              ['Requests', n],
              ['Holds', held],
              ['Conflicts', conflicts],
            ].map(([title, value]) => (
              <div key={title}>
                <strong>{value}</strong>
                <small>{title}</small>
              </div>
            ))}
          </div>
          <div className="lab-dots">
            {results.map((r, i) => (
              <span key={i} className={r} title={'Request ' + (i + 1) + ' · ' + r}>
                {i + 1}
              </span>
            ))}
          </div>
          <p aria-live="polite">
            {job?.state === 'complete' ? (
              job.verified ? (
                <>
                  <ShieldCheck size={17} /> Verified against MongoDB · All owners match the successful
                  requests.
                </>
              ) : (
                <>
                  <CircleAlert size={17} /> Verification failed · {errors} unexpected errors.
                </>
              )
            ) : busy ? (
              'Checking holds and final seat owners…'
            ) : (
              'Each number represents one request. Winning requests appear in green.'
            )}
          </p>
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
    </section>
  );
}
