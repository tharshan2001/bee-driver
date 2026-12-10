import React, { useRef } from 'react';
import ConfirmSheet from '../../shared/components/ConfirmSheet';
import { useAppPermissions, type Blocked } from './hooks/useAppPermissions';

/** Asks for what the app needs, and explains a refusal in the app's own sheet. */
export default function PermissionPrompts() {
  const { blocked, dismiss } = useAppPermissions();
  // Kept so the sheet has its words while it slides away.
  const last = useRef<Blocked>({ title: '', message: '', action: '', fix: () => {} });
  if (blocked) last.current = blocked;

  return (
    <ConfirmSheet visible={!!blocked} title={last.current.title} message={last.current.message}
      action={last.current.action} dismiss="Not now"
      onConfirm={() => { dismiss(); last.current.fix(); }} onClose={dismiss} />
  );
}
