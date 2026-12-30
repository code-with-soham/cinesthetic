import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, ScanEye } from 'lucide-react';
import { centreAisle, findSeats } from '../../utils/seatFinder.js';
import './seatLens.css';

const label = ({ block }) => block.length === 1 ? block[0].id : `${block[0].id}–${block.at(-1).id}`;
const pickId = pick => pick.block.map(s => s._id).join(',');
const money = paise => '₹' + (paise / 100).toLocaleString('en-IN');

function Sightline({ pick }) {
  const { offset, depth } = pick;
  const side = Math.abs(offset) < 0.1 ? 'Centre' : offset < 0 ? 'Left' : 'Right';
  const zone = depth < 0.33 ? 'Front' : depth > 0.67 ? 'Back' : 'Middle';
  return (
    <div className="lens-view">
      <div className="lens-screen" style={{
        width: (80 - depth * 39) + '%',
        left: (50 - offset * 18) + '%',
        transform: `translate(-50%, -50%) perspective(420px) rotateY(${offset * 38}deg)`,
      }} />
      <div aria-hidden="true" className="lens-rows">
        {Array.from({ length: Math.round(depth * 4) }, (_, i) => (
          <div key={i} style={{ transform: `translateX(${-offset * (4 - i) * 3}%)` }}>
            {Array.from({ length: 18 }, (_, j) => <i key={j} />)}
          </div>
        ))}
      </div>
      <span>{label(pick)} · {zone} · {side}</span>
      <small>Illustrative view</small>
    </div>
  );
}

export function SeatLens({ rows, selected, disabled, onSelect }) {
  const max = Math.max(...rows.map(({ seats }) => seats.length - Math.max(0, centreAisle(seats))));
  const [requested, setCount] = useState(2);
  const count = Math.min(requested, max);
  const [mode, setMode] = useState('Balanced');
  const [cap, setCap] = useState('');
  const [preview, setPreview] = useState(null);
  const budget = cap === '' ? Infinity : Math.round(Number(cap) * 100);
  const picks = useMemo(() => findSeats(rows, count, mode, budget), [rows, count, mode, budget]);
  const current = picks.find(p => pickId(p) === preview) || picks[0];
  const applied = current && pickId(current) === selected.map(s => s._id).join(',');

  return (
    <details className="seat-lens">
      <summary>
        <ScanEye size={21} />
        <strong>Seat Lens</strong>
        <span>Find seats together & compare views</span>
        <ChevronDown size={18} />
      </summary>
      <div className="lens-body">
        <div className="lens-controls" onChange={() => setPreview(null)}>
          <div className="lens-fields">
            <label>Seats together
              <select value={count} onChange={e => setCount(Number(e.target.value))}>
                {Array.from({ length: max }, (_, i) => <option key={i}>{i + 1}</option>)}
              </select>
            </label>
            <label>Seat budget (₹ total)
              <input type="number" min="0" step="0.01" inputMode="decimal" placeholder="No limit"
                value={cap} onChange={e => setCap(e.target.value)} />
            </label>
          </div>
          <div className="lens-modes" role="group" aria-label="Seat preference">
            {['Balanced', 'Front', 'Back', 'Aisle'].map(m => (
              <button key={m} type="button" aria-pressed={mode === m}
                onClick={() => { setMode(m); setPreview(null); }}>{m}</button>
            ))}
          </div>
          <div aria-live="polite">
            {current ? (
              <div className="lens-picks">
                {picks.map(p => (
                  <button key={pickId(p)} type="button" aria-pressed={p === current}
                    onClick={() => setPreview(pickId(p))}>
                    <strong>{label(p)}</strong>
                    <span>{new Set(p.block.map(s => s.tier)).size === 1 ? p.block[0].tier : 'Mixed tiers'}</span>
                    <b>{money(p.total)}</b>
                  </button>
                ))}
              </div>
            ) : <p>No matching seats. Try fewer seats, a higher budget or another preference.</p>}
          </div>
        </div>
        {current && <div className="lens-result">
          <Sightline pick={current} />
          <button type="button" className="cine-btn cine-btn-primary" disabled={disabled || applied}
            onClick={() => onSelect(current.block)}>
            {applied ? 'Selected' : selected.length ? 'Replace selection with' : 'Select'} {label(current)}
            {!applied && <ArrowRight size={16} />}
          </button>
          <p>Seats are held when you continue to checkout.</p>
        </div>}
      </div>
    </details>
  );
}
