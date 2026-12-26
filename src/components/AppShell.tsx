import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Users,
  UserCheck,
  TrendingUp,
  ShieldCheck,
  Coins,
  ShieldAlert,
  BarChart3,
  Bot,
  CheckCircle2,
  Settings,
  ClipboardCheck,
  GraduationCap,
  MessageSquareHeart,
  GitCompare,
  Radar,
  Bell,
  Menu,
  X,
  Lock,
  LayoutGrid,
  ChevronDown,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  CornerDownLeft,
  Network,
  LogOut,
  KeyRound,
} from 'lucide-react';
import { useMignote } from '../context/MignoteContext';
import { ROLE_META, t } from '../i18n/translations';
import { CohortId, ComponentId } from '../types/mignote';
import { canAccessRoute } from '../utils/exportUtils';
import { ChangePasswordModal } from './ChangePasswordModal';

interface NavItemDef {
  path: string;
  labelKey: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  section: 'main' | 'secondary' | 'utility';
  keywords?: string;
  restrictedVault?: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  { path: '/', labelKey: 'navDashboard', shortLabel: 'Overview', icon: Home, section: 'main', keywords: 'dashboard summary kpi overview home' },
  { path: '/intake', labelKey: 'navIntake', shortLabel: 'Intake', icon: Users, section: 'main', keywords: 'register household eligibility agent 1 intake' },
  { path: '/beneficiaries', labelKey: 'navBeneficiaries', shortLabel: 'Beneficiaries', icon: UserCheck, section: 'main', keywords: 'registry list hh search households' },
  { path: '/roadmaps', labelKey: 'navRoadmaps', shortLabel: 'Livelihood Roadmaps', icon: TrendingUp, section: 'main', keywords: 'business plan grant agent 2 pathway' },
  { path: '/sri', labelKey: 'navSri', shortLabel: 'SRI Monitoring', icon: Radar, section: 'main', keywords: 'self reliance index domains scores' },
  { path: '/finance', labelKey: 'navFinance', shortLabel: 'VSLA & WEEG Finance', icon: Coins, section: 'main', keywords: 'savings loans revolving fund cbo union agent 3' },
  { path: '/safeguarding', labelKey: 'navSafeguarding', shortLabel: 'Safeguarding Vault', icon: ShieldAlert, section: 'main', restrictedVault: true, keywords: 'gbv psea protection mhpss vault agent 4' },
  { path: '/reports', labelKey: 'navReports', shortLabel: 'MEL & Reports', icon: BarChart3, section: 'main', keywords: 'donor report studio draft pdf agent 5' },
  { path: '/ontology', labelKey: 'navOntology', shortLabel: 'Knowledge Graph', icon: Network, section: 'main', keywords: 'ontology knowledge graph rdf owl shacl neo4j sparql path provenance' },
  { path: '/home-visits', labelKey: 'navHomeVisits', shortLabel: 'Home Visits', icon: ClipboardCheck, section: 'secondary', keywords: 'mentor check-in visit field' },
  { path: '/education-health', labelKey: 'navEduHealth', shortLabel: 'Education & Health', icon: GraduationCap, section: 'secondary', keywords: 'cbhi schools sanitary pads health centres' },
  { path: '/cbcm', labelKey: 'navCbcm', shortLabel: 'CBCM Feedback', icon: MessageSquareHeart, section: 'secondary', keywords: 'complaints feedback hotline community' },
  { path: '/mel', labelKey: 'navMel', shortLabel: 'LogFrame Matrix', icon: ShieldCheck, section: 'secondary', keywords: 'indicators annex targets baseline' },
  { path: '/data-quality', labelKey: 'navQuality', shortLabel: 'Data Quality', icon: GitCompare, section: 'secondary', keywords: 'reconciliation conflicts audit denominator' },
  { path: '/agents', labelKey: 'navAgents', shortLabel: 'Agent Activity Centre', icon: Bot, section: 'utility', keywords: 'ai runs executions envelopes logs' },
  { path: '/approvals', labelKey: 'navApprovals', shortLabel: 'Approval Centre', icon: CheckCircle2, section: 'utility', keywords: 'pending human review override approve' },
  { path: '/settings', labelKey: 'navSettings', shortLabel: 'Settings', icon: Settings, section: 'utility', keywords: 'admin weights policy reset demo audit' },
];

const AVATAR_URL = '/src/assets/images/avatar_aster_mulu_1797798536272.jpg';

const JeCCDOCrest: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className="flex flex-col items-center">
    <svg
      viewBox="0 0 80 86"
      className={compact ? 'w-9 h-10' : 'w-[50px] h-[54px]'}
      aria-label="JeCCDO emblem"
    >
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
      <path d="M40 22 C45 27 45 36 45 48 C45 57 38 61 32 58" fill="none" stroke="#FFFFFF" strokeWidth="5.4" strokeLinecap="round" />
      <circle cx="40" cy="23" r="4" fill="#F58220" />
      <text
        x="40"
        y="83"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="700"
        letterSpacing="1"
      >
        JeCCDO
      </text>
    </svg>
  </div>
);

const SidebarBottomMotif: React.FC = () => (
  <div className="relative h-[78px] w-full overflow-hidden shrink-0 select-none pointer-events-none">
    <svg viewBox="0 0 240 78" className="w-full h-full block" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#193A68" opacity="0.5">
        <rect x="6" y="52" width="18" height="26" />
        <rect x="28" y="44" width="22" height="34" />
        <polygon points="39,34 28,44 50,44" />
        <rect x="54" y="56" width="14" height="22" />
        <rect x="74" y="48" width="32" height="30" />
        <circle cx="90" cy="48" r="10" />
        <rect x="114" y="40" width="24" height="38" />
        <rect x="142" y="54" width="18" height="24" />
        <rect x="166" y="36" width="22" height="42" />
        <polygon points="177,22 170,36 184,36" />
        <rect x="194" y="50" width="42" height="28" />
      </g>
      <path d="M-10,54 C55,20 135,8 250,2 L250,15 C145,23 65,38 -10,69 Z" fill="#F58220" opacity="0.95" />
      <path d="M-10,66 C65,34 148,19 250,12 L250,21 C155,30 75,48 -10,76 Z" fill="#0057B8" opacity="0.92" />
    </svg>
  </div>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    role,
    currentUser,
    signOut,
    language,
    setLanguage,
    componentFilter,
    setComponentFilter,
    cohortFilter,
    setCohortFilter,
    pendingApprovalCount,
    openReconciliationCount,
    unreadNotificationCount,
    notifications,
    markNotificationRead,
    visibleHouseholds,
    visibleSavingsGroups,
    toast,
    clearToast,
  } = useMignote();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [showSecondary, setShowSecondary] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  // Keyboard shortcut Cmd/Ctrl + K for quick jump
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (cmdOpen) {
      setCmdQuery('');
      setTimeout(() => cmdInputRef.current?.focus(), 40);
    }
  }, [cmdOpen]);

  const visibleNotifications = notifications.filter((n) => n.allowed_roles.includes(role));
  const mainItems = NAV_ITEMS.filter((i) => i.section === 'main');
  const secondaryItems = NAV_ITEMS.filter((i) => i.section === 'secondary');
  const utilityItems = NAV_ITEMS.filter((i) => i.section === 'utility');
  const isSecondaryActive = secondaryItems.some((i) => i.path === location.pathname);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  // Search results for Command Palette
  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const pages = NAV_ITEMS.filter((item) => {
      if (!canAccessRoute(role, item.path)) return false;
      if (!q) return true;
      return (
        (item.shortLabel ?? '').toLowerCase().includes(q) ||
        t(language, item.labelKey).toLowerCase().includes(q) ||
        (item.keywords ?? '').toLowerCase().includes(q)
      );
    }).slice(0, 7);

    const matchedHH =
      q.length >= 2 && canAccessRoute(role, '/beneficiaries')
        ? visibleHouseholds
            .filter(
              (h) =>
                h.id.toLowerCase().includes(q) ||
                h.reference_no.toLowerCase().includes(q) ||
                h.subcity.toLowerCase().includes(q)
            )
            .slice(0, 3)
        : [];

    const matchedGroups =
      q.length >= 2 && canAccessRoute(role, '/finance')
        ? visibleSavingsGroups
            .filter(
              (g) =>
                g.name.toLowerCase().includes(q) ||
                (g.cbo_union ?? '').toLowerCase().includes(q)
            )
            .slice(0, 3)
        : [];

    return { pages, matchedHH, matchedGroups };
  }, [cmdQuery, role, language, visibleHouseholds, visibleSavingsGroups]);

  const markAllVisibleRead = () => {
    visibleNotifications.filter((n) => !n.read).forEach((n) => markNotificationRead(n.id));
  };

  const renderLink = (item: NavItemDef) => {
    const Icon = item.icon;
    const permitted = canAccessRoute(role, item.path);
    const label =
      language === 'am' ? t(language, item.labelKey) : (item.shortLabel ?? t(language, item.labelKey));
    const isApprovals = item.path === '/approvals';

    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={() => setMobileOpen(false)}
        title={collapsed ? label : undefined}
        className={({ isActive }) =>
          `group relative flex items-center gap-3 rounded-[10px] text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
            collapsed ? 'mx-2 h-10 justify-center px-0' : 'mx-2.5 px-3 py-2'
          } ${
            isActive
              ? 'bg-gradient-to-r from-[#E8751A] to-[#F59238] text-white shadow-[0_3px_12px_rgba(232,117,26,0.32)] font-semibold'
              : permitted
                ? 'text-[#D4E2F4] hover:bg-white/[0.08] hover:text-white'
                : 'text-[#6A83A6] hover:bg-white/[0.04]'
          }`
        }
      >
        <Icon className="w-[17px] h-[17px] shrink-0 opacity-95" />
        {!collapsed && (
          <>
            <span className="truncate flex-1">{label}</span>
            {!permitted && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
            {isApprovals && pendingApprovalCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-mono font-bold tabular-nums leading-none">
                {pendingApprovalCount}
              </span>
            )}
            {item.path === '/data-quality' && openReconciliationCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#F58220] text-white text-[10px] font-mono font-bold tabular-nums leading-none">
                {openReconciliationCount}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const SidebarContent = (
    <div
      className="flex flex-col h-full text-white"
      style={{ background: 'linear-gradient(180deg, #102B52 0%, #0A1E3A 70%, #07152B 100%)' }}
    >
      {/* Top Crest + Brand */}
      <div className="pt-5 pb-4 px-3 flex flex-col items-center border-b border-white/10 shrink-0 relative">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:flex absolute top-3 right-2.5 p-1.5 rounded-[7px] text-[#94B0D6] hover:text-white hover:bg-white/10 transition-colors"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden absolute top-3 right-2.5 p-1.5 rounded-[7px] text-[#94B0D6] hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex flex-col items-center text-center focus-visible:outline-white"
        >
          <JeCCDOCrest compact={collapsed} />
          {!collapsed && (
            <div className="mt-2">
              <div className="text-[18.5px] font-extrabold tracking-[-0.02em] text-white leading-none">
                {t(language, 'brand')}
              </div>
              <div className="text-[10.5px] text-[#AEC3DF] mt-1 leading-tight font-medium">
                Intelligent Programme Management
              </div>
            </div>
          )}
        </button>
      </div>

      {/* Main Nav Links */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5" aria-label="Main navigation">
        {mainItems.map(renderLink)}

        {!collapsed && (
          <div className="mt-2.5 px-5">
            <button
              type="button"
              onClick={() => setShowSecondary((s) => !s)}
              className="w-full flex items-center justify-between py-1.5 text-[11px] font-semibold text-[#8EAAD0] hover:text-white transition-colors"
            >
              <span>{showSecondary || isSecondaryActive ? 'Hide Field Modules' : 'More Modules (+5)'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${showSecondary || isSecondaryActive ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        )}
        {(showSecondary || isSecondaryActive || collapsed) && (
          <div className="space-y-0.5 mt-0.5">{secondaryItems.map(renderLink)}</div>
        )}

        <div className="my-3 mx-5 border-t border-white/10" />

        <div className="space-y-0.5">{utilityItems.map(renderLink)}</div>
      </nav>

      {!collapsed && <SidebarBottomMotif />}
    </div>
  );

  return (
    <div className={`min-h-screen flex bg-transparent ${language === 'am' ? 'lang-am' : ''}`}>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 shadow-[4px_0_24px_rgba(7,21,43,0.14)] ${
          collapsed ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#07152B]/65 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-[256px] max-w-[84vw] h-full z-10 shadow-2xl">{SidebarContent}</div>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[margin-left] duration-200 ${
          collapsed ? 'lg:ml-[72px]' : 'lg:ml-[244px]'
        }`}
      >
        {/* Frosted White Top Header Bar */}
        <header className="sticky top-0 z-20 bg-white/88 backdrop-blur-md border-b border-[#E1E9F2] px-4 lg:px-7 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 max-w-[1440px] mx-auto">
            {/* LEFT: Mobile Trigger + Rounded Filter Selectors + Quick Search */}
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[10px] border border-[#D4DFEC] text-[#0D2240] hover:bg-[#F1F6FC]"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="relative flex items-center">
                <LayoutGrid className="w-3.5 h-3.5 text-[#0D2240] absolute left-3 pointer-events-none" />
                <select
                  value={componentFilter}
                  disabled={currentUser?.scope.component !== 'ALL'}
                  onChange={(e) => setComponentFilter(e.target.value as ComponentId)}
                  aria-label="Component selector"
                  className="h-9 pl-8.5 pr-7 text-[12.5px] font-semibold bg-white border border-[#D4DFEC] rounded-[10px] text-[#0D2240] hover:border-[#A9BDD4] disabled:opacity-75 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#0057B8]/20 appearance-none cursor-pointer transition-colors"
                >
                  <option value="ALL">{t(language, 'allComponents')}</option>
                  <option value="COMPONENT_1">{t(language, 'comp1')}</option>
                  <option value="COMPONENT_2">{t(language, 'comp2')}</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B6E87] absolute right-2.5 pointer-events-none" />
              </div>

              <div className="relative flex items-center">
                <Users className="w-3.5 h-3.5 text-[#0D2240] absolute left-3 pointer-events-none" />
                <select
                  value={cohortFilter}
                  onChange={(e) => setCohortFilter(e.target.value as CohortId)}
                  aria-label="Cohort selector"
                  className="h-9 pl-8.5 pr-7 text-[12.5px] font-semibold bg-white border border-[#D4DFEC] rounded-[10px] text-[#0D2240] hover:border-[#A9BDD4] focus:outline-none focus:ring-2 focus:ring-[#0057B8]/20 appearance-none cursor-pointer transition-colors"
                >
                  <option value="COHORT_2">{t(language, 'cohort2')}</option>
                  <option value="ALL">{t(language, 'allCohorts')}</option>
                  <option value="HIST_2024_2026">{t(language, 'histCohort')}</option>
                  <option value="COHORT_3">{t(language, 'cohort3')}</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#5B6E87] absolute right-2.5 pointer-events-none" />
              </div>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-[10px] border border-[#D4DFEC] bg-[#F6F9FD] hover:bg-white hover:border-[#A9BDD4] text-[12px] font-medium text-[#5B6E87] hover:text-[#0D2240] transition-colors whitespace-nowrap"
                aria-label="Quick jump search"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Jump to...</span>
                <kbd className="ml-1 px-1.5 py-0.5 rounded-[5px] border border-[#DCE5F0] bg-white text-[10px] font-mono text-[#5B6E87]">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* RIGHT: EN | አማ Toggle, Bell, User Profile & Role Preview */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="flex items-center bg-[#EEF4FA] p-0.5 rounded-[10px] border border-[#D8E3EF]">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1 text-[12px] font-bold rounded-[8px] transition-all whitespace-nowrap ${
                    language === 'en' ? 'bg-[#0057B8] text-white shadow-xs' : 'text-[#4A5F79] hover:text-[#0D2240]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('am')}
                  className={`px-3 py-1 text-[12px] font-bold rounded-[8px] transition-all whitespace-nowrap ${
                    language === 'am' ? 'bg-[#0057B8] text-white shadow-xs' : 'text-[#4A5F79] hover:text-[#0D2240]'
                  }`}
                >
                  አማ
                </button>
              </div>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative h-9 w-9 flex items-center justify-center rounded-full text-[#0D2240] hover:bg-[#EEF4FA] transition-colors"
                  aria-label={t(language, 'notifications')}
                >
                  <Bell className="w-[19px] h-[19px]" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-white">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setNotifOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 mt-2 w-[332px] bg-white border border-[#D4DFEC] rounded-[14px] shadow-[0_18px_48px_rgba(13,34,64,0.16)] z-40 overflow-hidden page-enter">
                      <div className="px-4 py-3 border-b border-[#E1E9F2] flex items-center justify-between gap-2 bg-[#F8FBFF]">
                        <span className="text-[12.5px] font-bold text-[#0D2240]">
                          {t(language, 'notifications')}
                        </span>
                        <div className="flex items-center gap-3">
                          {unreadNotificationCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllVisibleRead}
                              className="text-[11px] font-semibold text-[#0057B8] hover:underline"
                            >
                              Mark all read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="text-[11px] text-[#5B6E87] hover:text-[#0D2240]"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                      <div className="max-h-[320px] overflow-y-auto divide-y divide-[#EEF3F9]">
                        {visibleNotifications.length === 0 ? (
                          <div className="p-6 text-[12.5px] text-[#5B6E87] text-center">
                            No notifications for this role.
                          </div>
                        ) : (
                          visibleNotifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                markNotificationRead(n.id);
                                setNotifOpen(false);
                                navigate(n.route);
                              }}
                              className={`w-full text-left px-4 py-3 hover:bg-[#F3F8FE] transition-colors ${
                                n.read ? 'opacity-60' : 'bg-[#F8FBFF]'
                              }`}
                            >
                              <div className="flex items-center justify-between text-[11px] text-[#5B6E87]">
                                <span
                                  className={
                                    n.severity === 'Urgent'
                                      ? 'text-[#C81E1E] font-bold'
                                      : 'font-semibold text-[#3C516C]'
                                  }
                                >
                                  {n.category}
                                </span>
                                <span className="font-mono tabular-nums">{n.timestamp.slice(11)}</span>
                              </div>
                              <p className="text-[12.5px] text-[#0D2240] mt-1 leading-snug">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Authenticated Profile & Sign Out */}
              <div className="flex items-center gap-2.5 pl-3 border-l border-[#E1E9F2]">
                <img
                  src={AVATAR_URL}
                  alt={currentUser?.full_name || 'Staff user'}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover border border-[#D4DFEC] bg-[#EEF4FA] shrink-0"
                />
                <div className="hidden sm:block leading-tight">
                  <div className="text-[12.5px] font-bold text-[#0D2240] whitespace-nowrap">
                    {currentUser?.full_name || 'Staff User'}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[11px] font-medium text-[#5B6E87] whitespace-nowrap">
                      {ROLE_META[role].short}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#0057B8] border border-[#D4DFEC] whitespace-nowrap">
                      {currentUser?.scope.component === 'COMPONENT_1'
                        ? 'C1'
                        : currentUser?.scope.component === 'COMPONENT_2'
                          ? 'C2'
                          : 'ALL'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPwModalOpen(true)}
                  title="Change password"
                  aria-label="Change password"
                  className="h-8.5 px-2 inline-flex items-center gap-1 rounded-[9px] border border-[#D4DFEC] bg-white hover:bg-[#EEF4FA] text-[12px] font-semibold text-[#4A5F79] hover:text-[#0057B8] transition-colors whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Password</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="h-8.5 px-2.5 inline-flex items-center gap-1.5 rounded-[9px] border border-[#D4DFEC] bg-white hover:bg-[#FEECEC] hover:border-[#F8C4C4] text-[12px] font-semibold text-[#4A5F79] hover:text-[#991B1B] transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        </header>

        <ChangePasswordModal
          open={pwModalOpen || Boolean(currentUser?.must_change_password)}
          forced={Boolean(currentUser?.must_change_password)}
          onClose={() => setPwModalOpen(false)}
        />

        {/* Main Content Canvas with smooth route transition */}
        <main
          key={location.pathname}
          className="flex-1 px-4 lg:px-7 py-5 max-w-[1440px] w-full mx-auto page-enter"
        >
          {children}
        </main>
      </div>

      {/* Quick Jump Command Palette (Cmd/Ctrl + K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-[#0D2240]/45 backdrop-blur-[3px] p-4"
          onClick={() => setCmdOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Quick navigation"
        >
          <div
            className="w-full max-w-lg bg-white rounded-[16px] border border-[#D4DFEC] shadow-[0_24px_64px_rgba(13,34,64,0.22)] overflow-hidden page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#E1E9F2]">
              <Search className="w-4.5 h-4.5 text-[#5B6E87] shrink-0" />
              <input
                ref={cmdInputRef}
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Jump to module, household ID, or CBO union..."
                className="flex-1 text-[13.5px] text-[#0D2240] placeholder:text-[#7E92AA] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-[11px] font-mono px-1.5 py-0.5 rounded border border-[#DCE5F0] text-[#5B6E87] hover:text-[#0D2240]"
              >
                ESC
              </button>
            </div>
            <div className="max-h-[340px] overflow-y-auto p-2 space-y-2">
              {cmdResults.pages.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#5B6E87]">
                    Modules
                  </div>
                  {cmdResults.pages.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setCmdOpen(false);
                        }}
                        className="w-full flex items-center gap-3 px-2.5 py-2 rounded-[9px] text-left text-[13px] text-[#0D2240] hover:bg-[#EEF4FA] transition-colors"
                      >
                        <Icon className="w-4 h-4 text-[#0057B8] shrink-0" />
                        <span className="flex-1 font-medium truncate">
                          {item.shortLabel ?? t(language, item.labelKey)}
                        </span>
                        <CornerDownLeft className="w-3.5 h-3.5 text-[#92A8C2] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}

              {cmdResults.matchedHH.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#5B6E87]">
                    Households (Demo Registry)
                  </div>
                  {cmdResults.matchedHH.map((hh) => (
                    <button
                      key={hh.id}
                      type="button"
                      onClick={() => {
                        navigate('/beneficiaries');
                        setCmdOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-left text-[12.5px] hover:bg-[#EEF4FA]"
                    >
                      <span className="font-mono font-semibold text-[#0D2240]">{hh.id}</span>
                      <span className="text-[#5B6E87] truncate flex-1">
                        {hh.reference_no} · {hh.subcity}
                      </span>
                      <span className="text-[11px] font-mono text-[#0057B8] tabular-nums">
                        SRI {hh.sri_score ?? '—'}%
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {cmdResults.matchedGroups.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-[11px] font-semibold text-[#5B6E87]">
                    VSLA &amp; WEEG Groups
                  </div>
                  {cmdResults.matchedGroups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        navigate('/finance');
                        setCmdOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-left text-[12.5px] hover:bg-[#EEF4FA]"
                    >
                      <span className="font-medium text-[#0D2240] truncate">{g.name}</span>
                      <span className="text-[11px] font-mono text-[#5B6E87] shrink-0">
                        {g.location}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {cmdResults.pages.length === 0 &&
                cmdResults.matchedHH.length === 0 &&
                cmdResults.matchedGroups.length === 0 && (
                  <div className="py-8 text-center text-[13px] text-[#5B6E87]">
                    No matching modules or records found.
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[12px] border shadow-[0_10px_28px_rgba(13,34,64,0.14)] text-[13px] font-medium max-w-md page-enter ${
            toast.type === 'error'
              ? 'bg-[#FEECEC] border-[#F8C4C4] text-[#991B1B]'
              : toast.type === 'warning'
                ? 'bg-[#FFF4E3] border-[#F7D49B] text-[#9A4E0B]'
                : 'bg-[#E6F6EC] border-[#BBE7CC] text-[#0A6B34]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button type="button" onClick={clearToast} className="text-current opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
