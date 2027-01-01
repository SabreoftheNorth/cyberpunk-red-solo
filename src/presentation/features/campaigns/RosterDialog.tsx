import { useEffect, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Dialog } from '@presentation/components/overlays/Dialog';
import { Button } from '@presentation/components/ui';

export function RosterDialog({
  title,
  busy,
  close,
  children,
}: {
  title: string;
  busy: boolean;
  close: () => void;
  children: (cancel: () => void) => ReactNode;
}) {
  useLayoutEffect(() => {
    const trigger = document.activeElement;
    return () => {
      if (trigger instanceof HTMLElement)
        queueMicrotask(() => {
          if (trigger.isConnected) trigger.focus({ preventScroll: true });
        });
    };
  }, []);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!dirty && !busy) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, busy]);
  function cancel() {
    if (!busy) {
      if (dirty) setConfirm(true);
      else close();
    }
  }
  return (
    <Dialog open title={title} onClose={cancel}>
      <div className="record-dialog" onChangeCapture={() => setDirty(true)}>
        {children(cancel)}
      </div>
      <Dialog
        open={confirm}
        title="Discard unsaved changes?"
        onClose={() => setConfirm(false)}
      >
        <p>Your edits have not been saved.</p>
        <div className="campaign-actions">
          <Button onClick={() => setConfirm(false)}>Keep editing</Button>
          <Button variant="danger" onClick={close}>
            Discard changes
          </Button>
        </div>
      </Dialog>
    </Dialog>
  );
}
