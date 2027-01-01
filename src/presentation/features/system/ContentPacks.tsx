import { useState } from 'react';
import { Layers, Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApplication } from '@presentation/providers/use-application';
import { Panel, Button } from '@presentation/components/ui';
import { origin, packList, useCatalog } from '../gameplay/table-catalog';

export function ContentPacks() {
  const { contentPersistence } = useApplication();
  const navigate = useNavigate();
  const packs = packList(useCatalog());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  if (!contentPersistence)
    return <Panel heading="Content storage unavailable" />;
  async function install(file?: File) {
    if (!contentPersistence || busy || contentPersistence.degraded) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (file && file.size > 10000000) throw Error('Pack exceeds size limit.');
      const result = await (file
        ? contentPersistence.importJson(await file.text())
        : contentPersistence.installStarter());
      if (!result.ok) throw Error(result.error.message);
      setMessage('Imported ' + result.value + ' tables.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Panel heading="Installed packs" headingIcon={<Layers size={18} />}>
        <div className="workspace-stack">
          {packs.length === 0 && <p>No packs loaded.</p>}
          {packs.map(({ table: t, count }) => (
            <div className="pack-summary" key={t.packId}>
              <strong>{t.packTitle}</strong>
              <div>{origin(t)}</div>
              <small>
                {t.packId} · v{t.packVersion} · {count} tables
              </small>
            </div>
          ))}
          {!packs.some((p) => p.table.original) && (
            <Button
              disabled={busy || contentPersistence.degraded}
              onClick={() => void install()}
            >
              Add Street Signals · 6 original 1d6 tables
            </Button>
          )}
        </div>
      </Panel>
      <Panel
        heading="Import private content"
        headingIcon={<Upload size={18} />}
      >
        <div className="workspace-stack">
          <p>
            Choose a flat (v1) or linked (v2) JSON pack. Imports stay in this
            browser. Duplicate IDs are rejected. Source declarations are
            unverified.
          </p>
          {contentPersistence.degraded && (
            <p role="alert">
              Unavailable packs are preserved. Imports and presets are suspended
              until recovery.
            </p>
          )}
          <label>
            Import JSON content pack
            <input
              className="pack-file"
              type="file"
              accept=".json,application/json"
              disabled={busy || contentPersistence.degraded}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void install(file);
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div role="status">{busy ? 'Validating…' : message}</div>
          <Button onClick={() => navigate('/tables')}>Browse tables</Button>
        </div>
      </Panel>
    </>
  );
}
