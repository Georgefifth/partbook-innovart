import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Edit3,
  Pin,
  Printer,
  RefreshCw,
  Drama,
  CircleCheck,
  TriangleAlert,
} from 'lucide-react';
import './App.css';
import { parseScript } from './script.js';
import { findBestAssignment, getConflicts, scoreAssignment } from './cast.js';

const DEFAULT_SCRIPT = `MIRA: The last train is leaving.
[The station clock strikes twelve.]
JUDE: Without a driver?
CASEY: I thought you had the keys.
DANA: Look under the seat.
EVE: There's a cat down here.
FINN: Ask if he drives.
MIRA: He's already wearing the hat.`;

const SWATCH_CLASS = [
  'swatch-0',
  'swatch-1',
  'swatch-2',
  'swatch-3',
  'swatch-4',
  'swatch-5',
];
const READER_CLASS = [
  'reader-0',
  'reader-1',
  'reader-2',
  'reader-3',
  'reader-4',
  'reader-5',
];

function readerName(index) {
  return `Reader ${index + 1}`;
}

export default function App() {
  const [scriptText, setScriptText] = useState(DEFAULT_SCRIPT);
  const parsed = useMemo(() => parseScript(scriptText), [scriptText]);
  const { lines, roles, wordCounts } = parsed;

  const [readerCount, setReaderCount] = useState(3);
  const [assignment, setAssignment] = useState({});
  const [pins, setPins] = useState(new Set());
  const [selectedReader, setSelectedReader] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogText, setDialogText] = useState(DEFAULT_SCRIPT);
  const [error, setError] = useState('');
  const dialogRef = useRef(null);

  const castNow = (nextText, nextCount, nextPins, nextAssignment) => {
    const p = parseScript(nextText || scriptText);
    if (p.roles.length === 0) return;
    const count = Math.max(
      2,
      Math.min(6, nextCount ?? readerCount, p.roles.length),
    );
    const base = {};
    for (const r of p.roles) {
      base[r] = nextAssignment && r in nextAssignment ? nextAssignment[r] : 0;
    }

    const safePins = new Set();
    for (const r of p.roles) {
      const isPinned = (nextPins || pins).has(r);
      if (isPinned && base[r] < count) {
        safePins.add(r);
      }
    }

    const result = findBestAssignment(
      p.roles,
      count,
      p.wordCounts,
      safePins,
      base,
      p.lines,
    );
    setAssignment(result);
    return result;
  };

  useEffect(() => {
    castNow(scriptText, 3, new Set(), {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialogOpen) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
    } else {
      if (typeof dialog.close === 'function') dialog.close();
    }
  }, [dialogOpen]);

  const conflicts = useMemo(
    () => getConflicts(lines, assignment),
    [lines, assignment],
  );
  const score = useMemo(
    () => scoreAssignment(roles, readerCount, wordCounts, assignment, lines),
    [roles, readerCount, wordCounts, assignment, lines],
  );

  const handleReaderCountChange = (e) => {
    const count = Number(e.target.value);
    if ([...pins].some((r) => assignment[r] >= count)) {
      window.alert('Unpin roles assigned to departing readers first.');
      return;
    }
    setReaderCount(count);
    if (selectedReader >= count) setSelectedReader(0);
    castNow(scriptText, count, pins, assignment);
  };

  const handleOwnerChange = (role, value) => {
    const readerIndex = Number(value);
    setAssignment((prev) => ({ ...prev, [role]: readerIndex }));
    if (pins.has(role)) {
      setPins((prev) => {
        const next = new Set(prev);
        next.delete(role);
        return next;
      });
    }
  };

  const togglePin = (role) => {
    setPins((prev) => {
      const next = new Set(prev);
      if (next.has(role)) next.delete(role);
      else next.add(role);
      return next;
    });
  };

  const handleEditOpen = () => {
    setDialogText(scriptText);
    setError('');
    setDialogOpen(true);
  };

  const handleApply = () => {
    if (dialogText.length > 20000 || dialogText.split('\n').length > 150) {
      setError('Use up to 150 lines and 20,000 characters.');
      return;
    }
    const trimmed = dialogText;
    if (!trimmed.trim()) {
      setError('Please paste a scene with at least one line.');
      return;
    }
    const p = parseScript(trimmed);
    if (p.errors.length > 0 || p.lines.length === 0) {
      setError(p.lines.find((l) => l.error)?.error || 'Add dialogue.');
      return;
    }
    if (p.roles.length < 2 || p.roles.length > 12 || p.lines.length > 150) {
      setError(
        'Use 2–12 roles and up to 150 lines. Use the format NAME: dialogue.',
      );
      return;
    }
    const count = Math.min(readerCount, Math.max(2, p.roles.length));
    setScriptText(trimmed);
    setReaderCount(count);
    setDialogOpen(false);
    setError('');
    const result = castNow(trimmed, count, new Set(), {});
    setPins(new Set());
    // ensure selected reader valid
    if (selectedReader >= count) setSelectedReader(0);
    return result;
  };

  const [notice, setNotice] = useState('');
  const handleRecast = () => {
    setNotice(pins.size ? 'Cast updated. Pinned parts stayed in place.' : 'Cast updated.');
    setTimeout(() => setNotice(''), 2200);
    castNow(scriptText, readerCount, pins, assignment);
  };

  const handlePrint = () => {
    window.print();
  };

  const readerTotals = score.readerTotals;

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <Drama size={30} aria-hidden="true" />
          <h1>Partbook</h1>
          <span className="tagline">
            Divide the roles. Print a script for each reader.
          </span>
        </div>
        <div className="actions">
          <button
            className="btn"
            type="button"
            onClick={handleEditOpen}
            data-testid="edit"
          >
            <Edit3 size={18} aria-hidden="true" />
            Paste scene
          </button>
        </div>
      </header>

      <div role="status" className="notice">
        {notice}
      </div>
      <main className="workspace">
        <aside id="setup" className="rail">
          <section className="panel-section">
            <h2 className="section-title">Cast a scene</h2>
            <div className="field">
              <label htmlFor="reader-count">Group size</label>
              <select
                id="reader-count"
                className="count-select"
                data-testid="count"
                value={readerCount}
                onChange={handleReaderCountChange}
              >
                {Array.from(
                  { length: Math.min(6, Math.max(2, roles.length)) - 1 },
                  (_, i) => i + 2,
                ).map((n) => (
                  <option key={n} value={n}>
                    {n} readers
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn btn-primary"
              type="button"
              onClick={handleRecast}
              data-testid="cast"
            >
              <RefreshCw size={18} aria-hidden="true" />
              Recast parts
            </button>
          </section>

          <section className="panel-section">
            <div
              className={`conflicts ${conflicts.length === 0 ? 'conflicts-zero' : 'conflicts-alert'}`}
              aria-live="polite"
              data-testid="conflicts"
            >
              {conflicts.length ? (
                <TriangleAlert size={18} aria-hidden="true" />
              ) : (
                <CircleCheck size={18} aria-hidden="true" />
              )}
              {conflicts.length === 0
                ? `No conflicts (${score.conflicts})`
                : `${conflicts.length} conflict${conflicts.length === 1 ? '' : 's'} to review`}
            </div>
            {conflicts.length > 0 && (
              <ul
                aria-label="Conflicts"
                style={{
                  margin: 0,
                  paddingLeft: '1.25rem',
                  fontSize: '14px',
                  color: 'var(--text-muted)',
                }}
              >
                {conflicts.map((c, idx) => (
                  <li key={idx}>
                    <a href={'#turn-' + c.right.index}>
                      Lines {c.left.index + 1} & {c.right.index + 1}
                    </a>{' '}
                    · {readerName(assignment[c.left.role])} reads both{' '}
                    {c.left.role} and {c.right.role}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel-section">
            <div className="field">
              <label htmlFor="reader-select">Highlight lines for</label>
              <select
                id="reader-select"
                data-testid="reader-1"
                value={selectedReader}
                onChange={(e) => setSelectedReader(Number(e.target.value))}
              >
                {Array.from({ length: readerCount }, (_, i) => i).map((i) => (
                  <option key={i} value={i}>
                    {readerName(i)}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="btn"
              type="button"
              onClick={handlePrint}
              data-testid="print"
              disabled={!roles.some((r) => assignment[r] === selectedReader)}
            >
              <Printer size={18} aria-hidden="true" />
              Print script
            </button>
            {readerTotals.length > 0 && (
              <div style={{ fontSize: '14px', color: 'var(--text-muted)' }}>
                {readerTotals.map((t, i) => (
                  <span className="totals" key={i}>
                    <i className={'reader-swatch ' + SWATCH_CLASS[i]} />
                    {readerName(i)} · {t} words
                  </span>
                ))}
              </div>
            )}
          </section>
          <section className="panel-section">
            <h3
              id="roles"
              className="section-title"
              style={{ fontSize: '18px' }}
            >
              Roles
            </h3>
            <a href="#script-page" className="jump">
              Back to script
            </a>
            <p className="help">
              Pin a part to keep its reader when you recast.
            </p>
            <div className="roles-list">
              {roles.map((role) => (
                <div key={role} className="role-row">
                  <span className="role-name">
                    <span
                      className={
                        'reader-swatch ' + SWATCH_CLASS[assignment[role]]
                      }
                    />
                    {role}
                  </span>
                  <select
                    className="owner-select"
                    disabled={pins.has(role)}
                    data-testid={`owner-${role}`}
                    value={assignment[role] ?? 0}
                    onChange={(e) => handleOwnerChange(role, e.target.value)}
                    aria-label={`Owner for ${role}`}
                  >
                    {Array.from({ length: readerCount }, (_, i) => i).map(
                      (i) => (
                        <option key={i} value={i}>
                          {readerName(i)}
                        </option>
                      ),
                    )}
                  </select>
                  <button
                    type="button"
                    className="btn btn-pin"
                    data-testid={`pin-${role}`}
                    aria-pressed={pins.has(role)}
                    onClick={() => togglePin(role)}
                    aria-label={
                      pins.has(role) ? `Unpin ${role}` : `Pin ${role}`
                    }
                    title={pins.has(role) ? 'Unpin role' : 'Pin role'}
                  >
                    <Pin size={18} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </aside>

        <section id="script-page" className="document">
          <div className="title-block">
            <h2>
              {scriptText === DEFAULT_SCRIPT
                ? 'The Midnight Local'
                : 'Rehearsal Script'}
            </h2>
            <p>
              {scriptText === DEFAULT_SCRIPT ? 'Example · ' : ''}
              {roles.length} role{roles.length === 1 ? '' : 's'} •{' '}
              {lines.filter((l) => l.type === 'line').length} lines
            </p>
          </div>

          <a href="#roles" className="jump">
            Edit parts
          </a>
          <p className="key">
            {readerName(selectedReader)} ·{' '}
            {roles
              .filter((r) => assignment[r] === selectedReader)
              .join(' + ') || 'No parts'}
          </p>
          <div className="lines" role="group" aria-label="Script lines">
            {lines.map((line) => {
              if (line.type === 'direction') {
                return (
                  <div
                    key={line.index}
                    id={'turn-' + line.index}
                    className="line-direction"
                    data-testid={`line-${line.index}`}
                  >
                    {line.text}
                  </div>
                );
              }

              const reader = assignment[line.role] ?? 0;
              const isSelected = reader === selectedReader;
              const isConflict = conflicts.some(
                (c) => c.left.index === line.index,
              );

              return (
                <div
                  key={line.index}
                  id={'turn-' + line.index}
                  className={`line ${isSelected ? READER_CLASS[reader % READER_CLASS.length] : ''}`}
                  data-testid={`line-${line.index}`}
                >
                  <div className="line-speaker">
                    <span
                      className={`reader-swatch ${SWATCH_CLASS[reader % SWATCH_CLASS.length]}`}
                      aria-hidden="true"
                    />
                    {line.role}{' '}
                    <small>
                      {isSelected ? 'Your line' : readerName(reader)}
                    </small>
                  </div>
                  <div className="line-text">
                    {line.text}
                    {isConflict && (
                      <div className="conflict-marker">
                        <Pin size={14} aria-hidden="true" />
                        Same reader on next turn
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <dialog
        ref={dialogRef}
        onCancel={() => setDialogOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setDialogOpen(false);
          }
        }}
      >
        <form method="dialog" onSubmit={(e) => e.preventDefault()}>
          <header>
            <h2 id="dialog-title">Paste your scene</h2>
            <button
              type="button"
              className="btn"
              onClick={() => setDialogOpen(false)}
              aria-label="Close"
            >
              Close
            </button>
          </header>
          <div className="body">
            <p
              style={{
                margin: 0,
                fontSize: '14px',
                color: 'var(--text-muted)',
              }}
            >
              Use the format <strong>NAME: dialogue</strong> for each line. Put
              [stage directions] on separate lines. Use 2–12 roles. Applying a
              scene replaces the cast and clears pins.
            </p>
            <textarea
              aria-label="Scene text"
              data-testid="script"
              value={dialogText}
              onChange={(e) => setDialogText(e.target.value)}
              aria-describedby={error ? 'dialog-error' : undefined}
              placeholder="ALEX: Open the door."
            />
            {error && (
              <div
                className="error"
                data-testid="error"
                id="dialog-error"
                role="alert"
              >
                {error}
              </div>
            )}
          </div>
          <div className="footer">
            <button
              type="button"
              className="btn"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="apply"
              onClick={handleApply}
            >
              Apply
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
