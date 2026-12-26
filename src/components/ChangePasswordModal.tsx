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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07152B]/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-pw-title"
    >
      <div className="w-full max-w-[430px] bg-white rounded-[16px] shadow-2xl border border-[#D4DFEC] overflow-hidden">
        <div className="px-6 py-4 bg-[#F5F9FE] border-b border-[#E1E9F2] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-[10px] flex items-center justify-center ${forced ? 'bg-[#FFF4E3] text-[#D97706]' : 'bg-[#EEF4FA] text-[#0057B8]'}`}>
              <KeyRound className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 id="change-pw-title" className="text-[16px] font-bold text-[#0D2240] leading-tight">
                {forced ? 'Set Your Personal Password' : 'Change Password'}
              </h2>
              <p className="text-[11.5px] text-[#5B6E87]">
                @{currentUser.username} · {currentUser.full_name}
              </p>
            </div>
          </div>
          {!forced && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[#5B6E87] hover:text-[#0D2240] hover:bg-[#E8F0F8]"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {forced && (
            <div className="p-3 rounded-[9px] bg-[#FFF4E3] border border-[#F7D49B] text-[12px] text-[#8A4608] leading-snug flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
              <span>
                You signed in with an assigned temporary password. Please choose a private password (at least 10 characters) before continuing.
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-[9px] bg-[#FEECEC] border border-[#F8C4C4] text-[12px] text-[#991B1B] font-medium">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="cpw-current" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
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
                className="w-full h-10 pl-3 pr-10 rounded-[9px] border border-[#D4DFEC] text-[13px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B6E87] hover:text-[#0D2240] p-1"
                aria-label={showPw ? 'Hide passwords' : 'Show passwords'}
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="cpw-new" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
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
              className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
            />
          </div>

          <div>
            <label htmlFor="cpw-confirm" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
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
              className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {forced ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="h-9.5 px-3.5 rounded-[9px] border border-[#D4DFEC] bg-white hover:bg-[#FEECEC] text-[12.5px] font-semibold text-[#4A5F79] hover:text-[#991B1B] inline-flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="h-9.5 px-3.5 rounded-[9px] border border-[#D4DFEC] bg-white hover:bg-[#F5F9FE] text-[12.5px] font-semibold text-[#4A5F79]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="h-9.5 px-4 rounded-[9px] bg-[#0057B8] hover:bg-[#004494] disabled:opacity-60 text-white text-[13px] font-bold"
            >
              {submitting ? 'Updating…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
