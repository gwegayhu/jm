import React, { useCallback, useEffect, useState } from 'react';
import {
  RotateCcw,
  Plus,
  FileText,
  Users,
  ShieldCheck,
  Download,
  RefreshCw,
  AlertTriangle,
  KeyRound,
  UserX,
  UserCheck,
} from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ALL_ROLES, AuthUser, ComponentScope, OrganisationId, SourceDocument, UserRole } from '../types/mignote';
import { SectionCard, StatusLabel } from '../components/SharedUI';
import { ROLE_META } from '../i18n/translations';
import { exportToJson } from '../utils/exportUtils';

interface ServerAuditEntry {
  id: string;
  timestamp: string;
  user_id: string;
  user_name: string;
  user_role: string;
  action: string;
  record_id: string;
  record_type: string;
  previous_value: string;
  new_value: string;
  reason: string;
  entry_hash: string;
  prev_hash: string;
}

export const AdminSettings: React.FC = () => {
  const {
    role,
    permissions,
    authFetch,
    sourceDocuments,
    addSourceDocument,
    eligibilityWeights,
    updateEligibilityWeights,
    loanPolicy,
    updateLoanPolicy,
    auditLogs,
    resetDemoData,
    notify,
  } = useMignote();

  // Source doc form
  const [docTitle, setDocTitle] = useState('');
  const [docOrg, setDocOrg] = useState('EOTC-DICAC');
  const [docType, setDocType] = useState<SourceDocument['doc_type']>('Monitoring Dataset');
  const [docPeriod] = useState('Q2 2026–2027');

  // Local weights editor
  const [weights, setWeights] = useState(eligibilityWeights);
  const weightSum =
    weights.vulnerability +
    weights.economic_status +
    weights.female_headed_inclusion +
    weights.youth +
    weights.disability +
    weights.livelihood_readiness +
    weights.community_validation;

  // Staff & role management (server-backed)
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('MEAL_OFFICER');
  const [newOrg, setNewOrg] = useState<OrganisationId>('EOTC_DICAC');
  const [newComp, setNewComp] = useState<ComponentScope>('ALL');
  const [newMentorId, setNewMentorId] = useState('MNT-01');
  const [newCboId, setNewCboId] = useState('03 Kebele Iddiroch Union');
  const [creatingUser, setCreatingUser] = useState(false);

  // Admin temporary password reset dialog
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null);
  const [resetTempPw, setResetTempPw] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  // Server hash-chained audit log
  const [serverAudit, setServerAudit] = useState<ServerAuditEntry[]>([]);
  const [chainIntegrity, setChainIntegrity] = useState<{ valid: boolean; count: number; broken_at?: string } | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoadingAdmin(true);
    try {
      if (permissions.canManageUsers) {
        const uRes = await authFetch('/api/admin/users');
        if (uRes.ok) {
          const data = await uRes.json();
          setUsers(data.users ?? []);
        }
      }
      if (permissions.canViewAuditLogs) {
        const aRes = await authFetch('/api/admin/audit');
        if (aRes.ok) {
          const data = await aRes.json();
          setServerAudit(data.entries ?? []);
          setChainIntegrity(data.integrity ?? null);
        }
      }
    } finally {
      setLoadingAdmin(false);
    }
  }, [authFetch, permissions.canManageUsers, permissions.canViewAuditLogs]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim() || !newPhone.trim() || !newUsername.trim() || newPassword.length < 10) {
      notify('Enter full name, email, phone number, username, and temporary password (minimum 10 characters).', 'error');
      return;
    }
    setCreatingUser(true);
    try {
      const res = await authFetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: newName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim(),
          username: newUsername.trim().toLowerCase(),
          password: newPassword,
          role: newRole,
          must_change_password: true,
          organisation: newOrg,
          component: newRole === 'JECCDO_COORDINATOR' ? 'COMPONENT_2' : newComp,
          locations: [],
          mentor_id: newRole === 'MENTOR' ? newMentorId : null,
          cbo_id: newRole === 'CBO_OFFICER' ? newCboId : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not create staff account.', 'error');
        return;
      }
      notify(`Created @${data.user.username} (${ROLE_META[data.user.role as UserRole].short}). They will be prompted to change their password at first login.`);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewUsername('');
      setNewPassword('');
      void loadAdminData();
    } finally {
      setCreatingUser(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetTempPw.length < 10) {
      notify('Temporary password must be at least 10 characters.', 'error');
      return;
    }
    setResettingPw(true);
    try {
      const res = await authFetch(`/api/admin/users/${encodeURIComponent(resetTarget.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset_password: resetTempPw }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data?.error || 'Could not reset password.', 'error');
        return;
      }
      notify(`Temporary password reset for @${resetTarget.username}. They must change it on next sign-in.`);
      setResetTarget(null);
      setResetTempPw('');
      void loadAdminData();
    } finally {
      setResettingPw(false);
    }
  };

  const handleToggleActive = async (u: AuthUser) => {
    const res = await authFetch(`/api/admin/users/${encodeURIComponent(u.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !u.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error || 'Could not update user status.', 'error');
      return;
    }
    notify(`${u.full_name} ${u.active ? 'disabled and active sessions revoked' : 're-enabled'}.`);
    void loadAdminData();
  };

  const handleRevokeSessions = async (u: AuthUser) => {
    const res = await authFetch(`/api/admin/users/${encodeURIComponent(u.id)}/revoke-sessions`, {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error || 'Failed to revoke sessions.', 'error');
      return;
    }
    notify(`Revoked ${data.revoked ?? 0} active session(s) for ${u.full_name}.`);
  };

  const handleDownloadBackup = async () => {
    const res = await authFetch('/api/admin/backup');
    const data = await res.json();
    if (!res.ok) {
      notify(data?.error || 'Backup export denied.', 'error');
      return;
    }
    exportToJson(`mignote_core_backup_${new Date().toISOString().slice(0, 10)}.json`, data);
    notify(`Core backup exported (SHA-256: ${String(data.sha256 || '').slice(0, 12)}…). Protection Vault plaintext excluded.`);
  };

  const handleUploadDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    addSourceDocument({
      id: `DOC-${String(sourceDocuments.length + 1).padStart(3, '0')}`,
      title: docTitle.trim(),
      source_org: docOrg,
      doc_type: docType,
      reporting_period: docPeriod,
      version: 'v1.0-PROV',
      upload_date: new Date().toISOString().slice(0, 10),
      uploaded_by: ROLE_META[role].short,
      approval_status: 'PROVISIONAL',
      extracted_items_count: 0,
      notes: 'Registered via Source Document Management. AI-extracted data remains PROVISIONAL until reviewed.',
      component: docOrg.includes('JeCCDO') ? 'COMPONENT_2' : 'COMPONENT_1',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      created_by: ROLE_META[role].short,
      updated_by: ROLE_META[role].short,
      verification_status: 'PROVISIONAL',
      source_ref: `DOC-${sourceDocuments.length + 1}`,
      record_status: 'PROVISIONAL',
    });
    setDocTitle('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#0D2240] tracking-tight">
            Administration, Access Control &amp; Audit Trail
          </h1>
          <p className="text-[13px] text-[#5B6E87] mt-1">
            Manage staff accounts across all 10 roles, verify the hash-chained server audit log, export checksummed backups, and govern policies.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {permissions.canDownloadBackups && (
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="h-9 px-3.5 rounded-[10px] bg-[#0057B8] hover:bg-[#004494] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Core Backup (SHA-256)
            </button>
          )}
          {permissions.canManageUsers && (
            <button
              type="button"
              onClick={resetDemoData}
              className="h-9 px-3.5 rounded-[10px] border border-[#E1E9F2] bg-white text-[12px] font-medium text-[#4A5F79] hover:bg-[#F5F9FE] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Local Demo Seed
            </button>
          )}
        </div>
      </div>

      {/* Staff & 10-Role Account Management */}
      {permissions.canManageUsers && (
        <SectionCard
          title="Staff Accounts & Role Scoping (All 10 Phase 2 Roles)"
          subtitle="Accounts are verified server-side with salted scrypt password hashes. Disabling an account immediately revokes active sessions."
          action={
            <button
              type="button"
              onClick={() => void loadAdminData()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border border-[#D4DFEC] bg-white text-[11.5px] font-semibold text-[#0D2240] hover:bg-[#F5F9FE]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAdmin ? 'animate-spin' : ''}`} /> Refresh
            </button>
          }
        >
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-4 gap-2.5 mb-5 text-[12.5px]">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Full name"
              required
              className="h-9 px-3 border border-[#D4DFEC] rounded-[9px]"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Work email"
              required
              className="h-9 px-3 border border-[#D4DFEC] rounded-[9px]"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone (+2519...)"
              required
              className="h-9 px-3 border border-[#D4DFEC] rounded-[9px]"
            />
            <input
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Username (e.g. aster.meal)"
              required
              className="h-9 px-3 border border-[#D4DFEC] rounded-[9px] font-mono text-[12px]"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Temp password (10+)"
              minLength={10}
              required
              className="h-9 px-3 border border-[#D4DFEC] rounded-[9px]"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as UserRole)}
              className="h-9 px-2.5 border border-[#D4DFEC] rounded-[9px] bg-white"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].short}
                </option>
              ))}
            </select>
            <select
              value={newComp}
              disabled={newRole === 'JECCDO_COORDINATOR'}
              onChange={(e) => setNewComp(e.target.value as ComponentScope)}
              className="h-9 px-2.5 border border-[#D4DFEC] rounded-[9px] bg-white disabled:opacity-60"
            >
              <option value="ALL">All Components</option>
              <option value="COMPONENT_1">C1 Addis Ababa</option>
              <option value="COMPONENT_2">C2 Debre Birhan</option>
            </select>
            <button
              type="submit"
              disabled={creatingUser}
              className="h-9 px-3 rounded-[9px] bg-[#0E8A44] hover:bg-[#0A6B34] text-white font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" /> {creatingUser ? 'Adding…' : 'Add Staff'}
            </button>

            <div className="md:col-span-4 flex flex-wrap gap-3 text-[11.5px] text-[#5B6E87]">
              <label className="inline-flex items-center gap-1.5">
                <span>Org:</span>
                <select
                  value={newOrg}
                  onChange={(e) => setNewOrg(e.target.value as OrganisationId)}
                  className="h-7 px-2 border border-[#D4DFEC] rounded-[7px] bg-white text-[#0D2240]"
                >
                  <option value="EOTC_DICAC">EOTC-DICAC</option>
                  <option value="JECCDO">JeCCDO</option>
                  <option value="CBO">CBO</option>
                  <option value="DONOR_STEERING">Donor / SC</option>
                </select>
              </label>
              {newRole === 'MENTOR' && (
                <label className="inline-flex items-center gap-1.5">
                  <span>Mentor Caseload ID:</span>
                  <input
                    value={newMentorId}
                    onChange={(e) => setNewMentorId(e.target.value)}
                    className="h-7 w-24 px-2 border border-[#D4DFEC] rounded-[7px] font-mono text-[#0D2240]"
                  />
                </label>
              )}
              {newRole === 'CBO_OFFICER' && (
                <label className="inline-flex items-center gap-1.5">
                  <span>CBO Union Scope:</span>
                  <input
                    value={newCboId}
                    onChange={(e) => setNewCboId(e.target.value)}
                    className="h-7 w-52 px-2 border border-[#D4DFEC] rounded-[7px] text-[#0D2240]"
                  />
                </label>
              )}
            </div>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-[#F5F9FE] border-y border-[#E1E9F2] text-left text-[#5B6E87]">
                <tr>
                  <th className="py-2 px-3 font-medium">Staff Member</th>
                  <th className="py-2 px-3 font-medium">Username</th>
                  <th className="py-2 px-3 font-medium">Phone</th>
                  <th className="py-2 px-3 font-medium">Role &amp; Scope</th>
                  <th className="py-2 px-3 font-medium">Status</th>
                  <th className="py-2 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9]">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#F5F9FE]">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#0D2240]">{u.full_name}</div>
                      <div className="text-[11px] font-mono text-[#5B6E87]">{u.email}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#0057B8]">
                      @{u.username}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11.5px] text-[#4A5F79] whitespace-nowrap">
                      {u.phone || '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[#0D2240]">{ROLE_META[u.role]?.short ?? u.role}</div>
                      <div className="font-mono text-[10.5px] text-[#5B6E87]">
                        {u.scope.organisation} · {u.scope.component}
                        {u.scope.mentor_id ? ` · ${u.scope.mentor_id}` : ''}
                        {u.scope.cbo_id ? ` · ${u.scope.cbo_id}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <StatusLabel variant={u.active ? 'green' : 'crimson'}>
                          {u.active ? 'Active' : 'Disabled'}
                        </StatusLabel>
                        {u.must_change_password && (
                          <StatusLabel variant="amber">Temp PW</StatusLabel>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTarget(u);
                          setResetTempPw('');
                        }}
                        className="px-2 py-1 text-[11px] font-medium rounded border border-[#D4DFEC] bg-white hover:bg-[#FFF4E3] inline-flex items-center gap-1"
                        title="Reset temporary password"
                      >
                        <KeyRound className="w-3 h-3" /> Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRevokeSessions(u)}
                        className="px-2 py-1 text-[11px] font-medium rounded border border-[#D4DFEC] bg-white hover:bg-[#EEF4FA] inline-flex items-center gap-1"
                        title="Revoke active sessions"
                      >
                        Revoke
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(u)}
                        className="px-2 py-1 text-[11px] font-medium rounded border border-[#D4DFEC] bg-white hover:bg-[#EEF4FA] inline-flex items-center gap-1"
                      >
                        {u.active ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                        {u.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-5 text-center text-[#5B6E87]">
                      No accounts loaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {resetTarget && (
            <form
              onSubmit={handleResetPassword}
              className="mt-4 p-3.5 rounded-[10px] bg-[#FFF4E3] border border-[#F7D49B] flex flex-wrap items-center gap-2.5 text-[12px]"
            >
              <span className="font-semibold text-[#8A4608]">
                Reset temporary password for @{resetTarget.username}:
              </span>
              <input
                type="password"
                minLength={10}
                required
                value={resetTempPw}
                onChange={(e) => setResetTempPw(e.target.value)}
                placeholder="New temp password (10+)"
                className="h-8.5 px-2.5 rounded-[8px] border border-[#E5B869] bg-white text-[#0D2240]"
              />
              <button
                type="submit"
                disabled={resettingPw}
                className="h-8.5 px-3 rounded-[8px] bg-[#D97706] text-white font-semibold disabled:opacity-60"
              >
                {resettingPw ? 'Saving…' : 'Apply Reset'}
              </button>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="h-8.5 px-3 rounded-[8px] border border-[#E5B869] bg-white text-[#8A4608]"
              >
                Cancel
              </button>
            </form>
          )}
        </SectionCard>
      )}

      {/* Source Document Management */}
      <SectionCard
        title="Source Document Management"
        subtitle="AI-extracted figures remain PROVISIONAL until reviewed by an authorized officer."
      >
        <form onSubmit={handleUploadDoc} className="grid grid-cols-1 md:grid-cols-5 gap-2.5 mb-4 text-[12.5px]">
          <input
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            placeholder="Document title..."
            className="md:col-span-2 h-9 px-3 border border-[#E1E9F2] rounded-[10px]"
          />
          <input
            value={docOrg}
            onChange={(e) => setDocOrg(e.target.value)}
            placeholder="Source org"
            className="h-9 px-3 border border-[#E1E9F2] rounded-[10px]"
          />
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as SourceDocument['doc_type'])}
            className="h-9 px-2.5 border border-[#E1E9F2] rounded-[10px] bg-white"
          >
            <option>Annual Report</option>
            <option>Project Proposal</option>
            <option>LogFrame Matrix</option>
            <option>Monitoring Dataset</option>
            <option>Survey File</option>
            <option>Financial Statement</option>
            <option>Beneficiary List</option>
            <option>Training Report</option>
          </select>
          <button
            type="submit"
            className="h-9 px-3 rounded-[10px] bg-[#0E8A44] text-white font-medium inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Register
          </button>
        </form>
        <div className="divide-y divide-[#EEF3F9] text-[12px]">
          {sourceDocuments.map((doc) => (
            <div key={doc.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#5B6E87] shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium text-[#0D2240]">{doc.title}</div>
                  <div className="text-[11px] text-[#5B6E87]">
                    {doc.id} · {doc.source_org} · {doc.doc_type} · {doc.reporting_period} · {doc.version}
                  </div>
                </div>
              </div>
              <StatusLabel variant={doc.approval_status === 'APPROVED' ? 'green' : 'amber'}>
                {doc.approval_status}
              </StatusLabel>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Policy & Weights Configuration (Permission-Gated) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionCard
          title="Eligibility Scoring Weights (Agent 1)"
          subtitle={`Version ${weights.version} · Must sum to 100% (currently ${weightSum}%)`}
          action={<StatusLabel variant={weights.status === 'APPROVED' ? 'green' : 'amber'}>{weights.status}</StatusLabel>}
        >
          <div className="grid grid-cols-2 gap-3 text-[12px]">
            {(
              [
                ['vulnerability', 'Displacement & Vulnerability'],
                ['economic_status', 'Economic Vulnerability'],
                ['female_headed_inclusion', 'Female-Headed Inclusion'],
                ['youth', 'Youth Participation'],
                ['disability', 'Disability Inclusion'],
                ['livelihood_readiness', 'Livelihood Readiness'],
                ['community_validation', 'Community Validation'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2">
                <span className="text-[#4A5F79] truncate">{label}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!permissions.canApproveWeights}
                  value={weights[key]}
                  onChange={(e) => setWeights({ ...weights, [key]: Number(e.target.value) })}
                  className="w-16 h-8 px-2 font-mono text-right border border-[#E1E9F2] rounded-[8px] disabled:opacity-60"
                />
              </label>
            ))}
          </div>
          {!permissions.canApproveWeights && (
            <p className="mt-3 text-[11.5px] text-[#5B6E87]">
              Read-only: only EOTC-DICAC Lead or JeCCDO Coordinator can modify or approve eligibility weights.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!permissions.canApproveWeights || weightSum !== 100}
              onClick={() => void updateEligibilityWeights({ ...weights, version: 'v1.0-CUSTOM', status: 'PROVISIONAL' })}
              className="px-3.5 py-2 text-[12px] font-medium rounded-[10px] border border-[#E1E9F2] bg-white disabled:opacity-40"
            >
              Save Provisional Weights
            </button>
            <button
              type="button"
              disabled={!permissions.canApproveWeights || weightSum !== 100}
              onClick={() => void updateEligibilityWeights({ ...weights, version: 'v1.0-APPROVED', status: 'APPROVED' })}
              className="px-3.5 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white disabled:opacity-40"
            >
              Approve Framework
            </button>
          </div>
        </SectionCard>

        <SectionCard
          title="Differential Revolving Loan Policy Verification"
          subtitle={`Current Policy: ${loanPolicy.version}`}
          action={
            <StatusLabel variant={loanPolicy.status === 'APPROVED' ? 'green' : 'amber'}>
              {loanPolicy.status}
            </StatusLabel>
          }
        >
          <p className="text-[12.5px] text-[#4A5F79] leading-relaxed">{loanPolicy.notes}</p>
          <div className="mt-3 p-3 rounded-[10px] bg-[#F5F9FE] border border-[#E1E9F2] text-[12px] font-mono space-y-1">
            <div>Standard Loan: ETB {loanPolicy.standard_loan_amount_etb.toLocaleString()}</div>
            <div>IDP Proposed: {loanPolicy.idp_repayment_pct}% = ETB {Math.round(loanPolicy.standard_loan_amount_etb * loanPolicy.idp_repayment_pct / 100).toLocaleString()}</div>
            <div>Host Proposed: {loanPolicy.host_repayment_pct}% = ETB {Math.round(loanPolicy.standard_loan_amount_etb * loanPolicy.host_repayment_pct / 100).toLocaleString()}</div>
            <div>Wage Subsidy Rule: up to {loanPolicy.wage_subsidy_max_pct_min_wage}% min wage for {loanPolicy.wage_subsidy_max_months} months</div>
          </div>
          {!permissions.canApproveLoanPolicy && (
            <p className="mt-3 text-[11.5px] text-[#5B6E87]">
              Read-only: only Finance Officer, EOTC-DICAC Lead, or JeCCDO Coordinator can verify or revert loan policy.
            </p>
          )}
          <div className="mt-4 flex gap-2">
            {loanPolicy.status !== 'APPROVED' ? (
              <button
                type="button"
                disabled={!permissions.canApproveLoanPolicy}
                onClick={() =>
                  void updateLoanPolicy(
                    { ...loanPolicy, status: 'APPROVED', last_updated: new Date().toISOString().slice(0, 10) },
                    'Finance & leadership verified differential repayment policy.'
                  )
                }
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] bg-[#0E8A44] text-white disabled:opacity-40"
              >
                Mark Policy Verified &amp; Approved
              </button>
            ) : (
              <button
                type="button"
                disabled={!permissions.canApproveLoanPolicy}
                onClick={() =>
                  void updateLoanPolicy(
                    { ...loanPolicy, status: 'PENDING_POLICY_VERIFICATION', last_updated: new Date().toISOString().slice(0, 10) },
                    'Reverted policy status for re-verification.'
                  )
                }
                className="px-4 py-2 text-[12px] font-medium rounded-[10px] border border-[#F7D49B] bg-[#FFF4E3] text-[#9A4E0B] disabled:opacity-40"
              >
                Revert to Pending Verification
              </button>
            )}
          </div>
        </SectionCard>
      </div>

      {/* Server Hash-Chained Append-Only Audit Log */}
      {permissions.canViewAuditLogs && (
        <SectionCard
          title="Server Hash-Chained Audit Log (Append-Only)"
          subtitle="Every sign-in, role change, reconciliation resolution, vault access (masked), and AI agent run is linked via SHA-256 chain."
          action={
            chainIntegrity ? (
              <StatusLabel variant={chainIntegrity.valid ? 'green' : 'crimson'}>
                {chainIntegrity.valid ? (
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" /> Chain Verified ({chainIntegrity.count})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Chain Broken #{chainIntegrity.broken_at}
                  </span>
                )}
              </StatusLabel>
            ) : null
          }
          className="p-0 overflow-hidden"
        >
          <div className="overflow-x-auto max-h-[340px]">
            <table className="w-full text-[11.5px]">
              <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87] sticky top-0">
                <tr>
                  <th className="py-2 px-4 font-medium">Timestamp</th>
                  <th className="py-2 px-3 font-medium">User / Role</th>
                  <th className="py-2 px-3 font-medium">Action</th>
                  <th className="py-2 px-3 font-medium">Record</th>
                  <th className="py-2 px-3 font-medium">Chain Hash</th>
                  <th className="py-2 px-4 font-medium">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F9]">
                {serverAudit.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F5F9FE]">
                    <td className="py-2 px-4 font-mono text-[#5B6E87] whitespace-nowrap">{log.timestamp.replace('T', ' ').slice(0, 19)}</td>
                    <td className="py-2 px-3">
                      <div className="font-medium text-[#0D2240]">{log.user_name}</div>
                      <div className="text-[10.5px] font-mono text-[#5B6E87]">{log.user_role}</div>
                    </td>
                    <td className="py-2 px-3 font-mono text-[#0D2240]">{log.action}</td>
                    <td className="py-2 px-3 font-mono text-[#4A5F79]">{log.record_id}</td>
                    <td className="py-2 px-3 font-mono text-[10.5px] text-[#0057B8]">{log.entry_hash?.slice(0, 12)}…</td>
                    <td className="py-2 px-4 text-[#4A5F79] max-w-[260px]">{log.reason}</td>
                  </tr>
                ))}
                {serverAudit.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[#5B6E87]">
                      No server audit records yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* Local Session Activity Log */}
      <SectionCard
        title="Local Workspace Activity Log"
        subtitle="Preview-session changes inside local browser memory (not authoritative for security audits)."
        className="p-0 overflow-hidden"
      >
        <div className="overflow-x-auto max-h-[260px]">
          <table className="w-full text-[11.5px]">
            <thead className="bg-[#F5F9FE] border-b border-[#E1E9F2] text-left text-[#5B6E87] sticky top-0">
              <tr>
                <th className="py-2 px-4 font-medium">Timestamp</th>
                <th className="py-2 px-3 font-medium">User / Role</th>
                <th className="py-2 px-3 font-medium">Action</th>
                <th className="py-2 px-3 font-medium">Record</th>
                <th className="py-2 px-4 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F9]">
              {auditLogs.slice(0, 40).map((log) => (
                <tr key={log.id} className="hover:bg-[#F5F9FE]">
                  <td className="py-2 px-4 font-mono text-[#5B6E87] whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2 px-3">
                    <div className="font-medium text-[#0D2240]">{log.user_name}</div>
                    <div className="text-[10.5px] font-mono text-[#5B6E87]">{log.user_role}</div>
                  </td>
                  <td className="py-2 px-3 font-mono text-[#0D2240]">{log.action}</td>
                  <td className="py-2 px-3 font-mono text-[#4A5F79]">{log.record_id}</td>
                  <td className="py-2 px-4 text-[#4A5F79] max-w-[280px]">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
};
