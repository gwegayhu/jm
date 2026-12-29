import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, X, ShieldCheck, LogOut } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';

interface ChangePasswordModalProps {
  open: boolean;
  forced?: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ open, forced = false, onClose }) => {
  const { currentUser, authFetch, establishSession, signOut, notify } = useMignote();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || !currentUser) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 10) {
      setError('New password must be at least 10 characters.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not update password.');
        return;
      }
      establishSession(data.token, data.user, data.permissions);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify('Your password has been updated. Prior device sessions were revoked.');
      onClose();
    } catch {
      setError('Network error while updating password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[3px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
    >
      <div className="w-full max-w-[430px] obsidian-glass rounded-[16px] overflow-hidden text-[#F1F5F9]">
        <div className="px-6 py-4 bg-[#131722]/70 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center border ${forced ? 'bg-[#F5C451]/15 border-[#F5C451]/30 text-[#F5C451]' : 'bg-[#A78BFA]/15 border-[#A78BFA]/30 text-[#A78BFA]'}`}>
              <KeyRound className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 id="change-pw-title" className="text-[16px] font-bold text-[#F8FAFC] leading-tight">
                {forced ? 'Set Your Personal Password' : 'Change Password'}
              </h2>
              <p className="text-[11.5px] text-[#7C8DA6]">
                @{currentUser.username} · {currentUser.full_name}
              </p>
            </div>
          </div>
          {!forced && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[#7C8DA6] hover:text-white hover:bg-white/10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {forced && (
            <div className="p-3 rounded-[9px] bg-[#F5C451]/12 border border-[#F5C451]/30 text-[12px] text-[#FDE68A] leading-snug flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#F5C451]" />
              <span>
                You signed in with an assigned temporary password. Please choose a private password (at least 10 characters) before continuing.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-[9px] bg-[#F87171]/12 border border-[#F87171]/35 text-[12px] text-[#FCA5A5] font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="cpw-current" className="block text-[12px] font-semibold text-[#CBD5E1] mb-1">
              Current Password
            </label>
            <div className="relative">
              <input
                id="cpw-current"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mignote-input w-full h-10 pl-3 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7C8DA6] hover:text-white p-1"
                aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cpw-new" className="block text-[12px] font-semibold text-[#CBD5E1] mb-1">
              New Password (minimum 10 characters)
            </label>
            <input
              id="cpw-new"
              type={showPw ? 'text' : 'password'}
              required
              minLength={10}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mignote-input w-full h-10 px-3"
            />
          </div>

          <div>
            <label htmlFor="cpw-confirm" className="block text-[12px] font-semibold text-[#CBD5E1] mb-1">
              Confirm New Password
            </label>
            <input
              id="cpw-confirm"
              type={showPw ? 'text' : 'password'}
              required
              minLength={10}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mignote-input w-full h-10 px-3"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {forced ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="h-9.5 px-3.5 rounded-[9px] border border-[#232B3B] bg-[#161B26] hover:bg-[#F87171]/15 text-[12.5px] font-semibold text-[#A5B4C9] hover:text-[#FCA5A5] inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9.5 px-3.5 rounded-[9px] border border-[#232B3B] bg-[#161B26] hover:bg-[#1E2534] text-[12.5px] font-semibold text-[#A5B4C9]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="h-9.5 px-4 rounded-[9px] bg-[#E4D7FF] hover:bg-white disabled:opacity-60 text-[#0B0E14] text-[13px] font-bold"
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
