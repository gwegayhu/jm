import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, AlertTriangle, ArrowRight, Eye, EyeOff, KeyRound, UserPlus } from 'lucide-react';
import { useMignote } from '../context/MignoteContext';

interface AuthStatusResponse {
  admin_claimed: boolean;
  ai_configured: boolean;
  vault_key_ephemeral: boolean;
  data_residency_warning: string;
}

const JeCCDOCrest: React.FC = () => (
  <svg viewBox="0 0 80 86" className="w-14 h-15 shrink-0" aria-label="JeCCDO emblem">
    <text
      x="40"
      y="12"
      textAnchor="middle"
      fill="#DCE7F5"
      fontSize="10"
      fontWeight="600"
      fontFamily="Noto Sans Ethiopic, sans-serif"
    >
      ጃኮዶ
    </text>
    <ellipse cx="40" cy="44" rx="22" ry="27" fill="#0D2F6E" stroke="#F8FAFC" strokeWidth="2.4" />
    <path
      d="M40 22 C45 27 45 36 45 48 C45 57 38 61 32 58"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="5.4"
      strokeLinecap="round"
    />
    <circle cx="40" cy="23" r="4" fill="#F58220" />
    <text x="40" y="83" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700" letterSpacing="1">
      JeCCDO
    </text>
  </svg>
);

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, establishSession } = useMignote();
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [mode, setMode] = useState<'loading' | 'bootstrap' | 'login'>('loading');

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) return;
    let active = true;
    setLoadingStatus(true);
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data: AuthStatusResponse) => {
        if (!active) return;
        setStatus(data);
        setMode(data.admin_claimed ? 'login' : 'bootstrap');
      })
      .catch(() => {
        if (!active) return;
        setError('Unable to reach authentication server. Please verify the server is running.');
        setMode('login');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [currentUser]);

  if (currentUser) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'bootstrap') {
      if (fullName.trim().length < 2) {
        setError('Enter the initial System Administrator full name.');
        return;
      }
      if (password.length < 10) {
        setError('Administrator password must be at least 10 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = mode === 'bootstrap' ? '/api/auth/bootstrap' : '/api/auth/login';
      const body =
        mode === 'bootstrap'
          ? {
              full_name: fullName.trim(),
              email: email.trim(),
              username: username.trim() || undefined,
              phone: phone.trim() || undefined,
              password,
            }
          : { identifier: email.trim(), password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Authentication failed.');
        if (res.status === 409 && mode === 'bootstrap') {
          setMode('login');
        }
        return;
      }
      setPassword('');
      setConfirmPassword('');
      establishSession(data.token, data.user, data.permissions);
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col lg:flex-row"
      style={{ background: 'linear-gradient(135deg, #EEF4FA 0%, #E5EFF8 50%, #F5F8FC 100%)' }}
    >
      {/* Left Institutional Panel */}
      <div
        className="lg:w-[44%] xl:w-[42%] text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden"
        style={{ background: 'linear-gradient(165deg, #102B52 0%, #0A1E3A 68%, #07152B 100%)' }}
      >
        <div className="relative z-10">
          <div className="flex items-center gap-4">
            <JeCCDOCrest />
            <div>
              <div className="text-[26px] font-extrabold tracking-[-0.02em] leading-none">Mignote AI</div>
              <div className="text-[12.5px] text-[#B8CBE4] mt-1.5 font-medium">
                Multi-Agent Humanitarian MEAL, Livelihoods, Finance &amp; Safeguarding
              </div>
            </div>
          </div>

          <div className="mt-10 space-y-4">
            <h1 className="text-[28px] lg:text-[32px] font-extrabold tracking-[-0.02em] leading-tight">
              Traceable Evidence.
              <br />
              <span className="text-[#F58220]">Protected Rightsholders.</span>
            </h1>
            <p className="text-[14px] text-[#C8D8EC] leading-relaxed max-w-md">
              Phase 2 Upgrade (2026–2029 · €2.9M) supporting EOTC-DICAC (Addis Ababa) and JeCCDO (Debre Birhan)
              for the Embassy of the Kingdom of the Netherlands.
            </p>
          </div>

          <div className="mt-8 space-y-3 max-w-md">
            <div className="flex items-start gap-3 p-3.5 rounded-[12px] bg-white/[0.06] border border-white/10">
              <ShieldCheck className="w-5 h-5 text-[#2FB86E] shrink-0 mt-0.5" />
              <div className="text-[12.5px] text-[#D8E5F5] leading-snug">
                <strong className="text-white block mb-0.5">Verified Server Access Control</strong>
                All 10 staff roles, organisation scopes, and Protection Vault boundaries are verified on the server for every request.
              </div>
            </div>
            <div className="flex items-start gap-3 p-3.5 rounded-[12px] bg-white/[0.06] border border-white/10">
              <Lock className="w-5 h-5 text-[#F58220] shrink-0 mt-0.5" />
              <div className="text-[12.5px] text-[#D8E5F5] leading-snug">
                <strong className="text-white block mb-0.5">Segregated Encrypted Protection Vault</strong>
                Safeguarding records never enter browser storage and remain accessible exclusively to authorized Protection Officers.
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-5 border-t border-white/12 text-[11.5px] text-[#9BB4D4]">
          Release 1 Foundation · Session tokens are held strictly in memory and cleared when you close or reload this tab.
        </div>

        {/* Decorative bottom ribbon */}
        <svg
          viewBox="0 0 600 100"
          className="absolute bottom-0 left-0 right-0 w-full h-24 opacity-25 pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,70 C180,20 380,10 600,0 L600,28 C380,40 180,55 0,95 Z" fill="#F58220" />
          <path d="M0,85 C200,40 420,24 600,14 L600,38 C420,52 200,72 0,100 Z" fill="#0057B8" />
        </svg>
      </div>

      {/* Right Sign-In / First-Run Claim Panel */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Proclamation No. 1321/2024 Notice */}
          <div className="p-3.5 rounded-[12px] bg-[#FFF4E3] border border-[#F7D49B] flex items-start gap-2.5 text-[12px] text-[#8A4608] leading-snug">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
            <div>
              <strong className="font-bold">Synthetic / Demo Environment:</strong>{' '}
              {status?.data_residency_warning ||
                'Do not enter real personal data until hosting and legal approval under Ethiopia Proclamation No. 1321/2024 are finalized.'}
            </div>
          </div>

          <div className="mignote-card p-7 lg:p-8 bg-white">
            {loadingStatus ? (
              <div className="py-10 text-center text-[13.5px] text-[#5B6E87]">
                Checking authentication status…
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-5">
                  <div
                    className={`w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 ${
                      mode === 'bootstrap' ? 'bg-[#FFF4E3] text-[#D97706]' : 'bg-[#EEF4FA] text-[#0057B8]'
                    }`}
                  >
                    {mode === 'bootstrap' ? <UserPlus className="w-5 h-5" /> : <KeyRound className="w-5 h-5" />}
                  </div>
                  <div>
                    <h2 className="text-[19px] font-extrabold text-[#0D2240] leading-tight">
                      {mode === 'bootstrap' ? 'First-Run Admin Setup' : 'Staff Sign In'}
                    </h2>
                    <p className="text-[12.5px] text-[#5B6E87] mt-0.5">
                      {mode === 'bootstrap'
                        ? 'Create the initial System Administrator account (one-time setup).'
                        : 'Sign in with your assigned Mignote AI account.'}
                    </p>
                  </div>
                </div>

                {mode === 'bootstrap' && (
                  <div className="mb-4 p-3 rounded-[9px] bg-[#EEF4FA] border border-[#D4DFEC] text-[12px] text-[#284060] leading-snug">
                    This setup locks permanently after the first System Administrator is created. From Admin Settings, you can then provision staff accounts for all 10 roles.
                  </div>
                )}

                {error && (
                  <div className="mb-4 p-3 rounded-[9px] bg-[#FEECEC] border border-[#F8C4C4] text-[12.5px] text-[#991B1B] font-medium">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'bootstrap' && (
                    <>
                      <div>
                        <label htmlFor="admin-name" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                          Administrator Full Name
                        </label>
                        <input
                          id="admin-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Getenet Wegayhu"
                          className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="admin-username" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                            Username (optional)
                          </label>
                          <input
                            id="admin-username"
                            type="text"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="getenet.admin"
                            className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                          />
                        </div>
                        <div>
                          <label htmlFor="admin-phone" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                            Phone Number
                          </label>
                          <input
                            id="admin-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+2519..."
                            className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                      {mode === 'bootstrap' ? 'Work Email' : 'Username or Email'}
                    </label>
                    <input
                      id="auth-email"
                      type={mode === 'bootstrap' ? 'email' : 'text'}
                      required
                      autoComplete={mode === 'bootstrap' ? 'email' : 'username'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={mode === 'bootstrap' ? 'name@organisation.org' : 'username or name@organisation.org'}
                      className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-password" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                      Password {mode === 'bootstrap' ? '(minimum 10 characters)' : ''}
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={mode === 'bootstrap' ? 10 : 1}
                        autoComplete={mode === 'bootstrap' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••"
                        className="w-full h-10 pl-3 pr-10 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5B6E87] hover:text-[#0D2240] p-1"
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {mode === 'bootstrap' && (
                    <div>
                      <label htmlFor="auth-confirm" className="block text-[12px] font-semibold text-[#0D2240] mb-1">
                        Confirm Password
                      </label>
                      <input
                        id="auth-confirm"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={10}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full h-10 px-3 rounded-[9px] border border-[#D4DFEC] text-[13.5px] text-[#0D2240] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/25 focus:border-[#0057B8]"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full h-10.5 rounded-[10px] bg-[#0057B8] hover:bg-[#004494] disabled:opacity-60 text-white font-bold text-[13.5px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {submitting
                        ? 'Authenticating…'
                        : mode === 'bootstrap'
                          ? 'Claim System Administrator & Enter'
                          : 'Sign In'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {status?.vault_key_ephemeral && (
                  <p className="mt-4 pt-3 border-t border-[#E6EEF6] text-[11px] text-[#5B6E87] leading-snug">
                    Note: Configure <code className="font-mono text-[#0D2240]">VAULT_ENCRYPTION_KEY</code> in your server environment before storing persistent encrypted vault records across restarts.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
