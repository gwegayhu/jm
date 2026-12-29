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
  ArrowRight,
  Command,
  Palette,
  Check,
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
  category: 'LOOK' | 'FIND' | 'ACT';
  restrictedVault?: boolean;
}

const NAV_ITEMS: NavItemDef[] = [
  { path: '/', labelKey: 'navDashboard', shortLabel: 'Overview', icon: Home, section: 'main', category: 'LOOK', keywords: 'dashboard summary kpi overview home' },
  { path: '/intake', labelKey: 'navIntake', shortLabel: 'Intake', icon: Users, section: 'main', category: 'ACT', keywords: 'register household eligibility agent 1 intake' },
  { path: '/beneficiaries', labelKey: 'navBeneficiaries', shortLabel: 'Right Holders', icon: UserCheck, section: 'main', category: 'FIND', keywords: 'registry list hh search households right holders' },
  { path: '/roadmaps', labelKey: 'navRoadmaps', shortLabel: 'Roadmaps', icon: TrendingUp, section: 'main', category: 'LOOK', keywords: 'business plan grant agent 2 pathway' },
  { path: '/sri', labelKey: 'navSri', shortLabel: 'SRI Index', icon: Radar, section: 'main', category: 'LOOK', keywords: 'self reliance index domains scores' },
  { path: '/finance', labelKey: 'navFinance', shortLabel: 'WEEG Finance', icon: Coins, section: 'main', category: 'LOOK', keywords: 'weeg savings loans revolving fund cbo union agent 3' },
  { path: '/safeguarding', labelKey: 'navSafeguarding', shortLabel: 'Vault', icon: ShieldAlert, section: 'main', category: 'ACT', restrictedVault: true, keywords: 'gbv psea protection mhpss vault agent 4' },
  { path: '/reports', labelKey: 'navReports', shortLabel: 'Reports', icon: BarChart3, section: 'main', category: 'ACT', keywords: 'donor report studio draft pdf agent 5' },
  { path: '/ontology', labelKey: 'navOntology', shortLabel: 'Ontology', icon: Network, section: 'main', category: 'FIND', keywords: 'ontology knowledge graph rdf owl shacl neo4j sparql path provenance' },
  { path: '/home-visits', labelKey: 'navHomeVisits', shortLabel: 'Home Visits', icon: ClipboardCheck, section: 'secondary', category: 'ACT', keywords: 'mentor check-in visit field' },
  { path: '/education-health', labelKey: 'navEduHealth', shortLabel: 'Edu & Health', icon: GraduationCap, section: 'secondary', category: 'LOOK', keywords: 'cbhi schools sanitary pads health centres' },
  { path: '/cbcm', labelKey: 'navCbcm', shortLabel: 'CBCM', icon: MessageSquareHeart, section: 'secondary', category: 'ACT', keywords: 'complaints feedback hotline community' },
  { path: '/mel', labelKey: 'navMel', shortLabel: 'LogFrame', icon: ShieldCheck, section: 'secondary', category: 'LOOK', keywords: 'indicators annex targets baseline' },
  { path: '/data-quality', labelKey: 'navQuality', shortLabel: 'Data Quality', icon: GitCompare, section: 'secondary', category: 'FIND', keywords: 'reconciliation conflicts audit denominator' },
  { path: '/agents', labelKey: 'navAgents', shortLabel: 'Agents', icon: Bot, section: 'utility', category: 'LOOK', keywords: 'ai runs executions envelopes logs' },
  { path: '/approvals', labelKey: 'navApprovals', shortLabel: 'Approvals', icon: CheckCircle2, section: 'utility', category: 'ACT', keywords: 'pending human review override approve' },
  { path: '/settings', labelKey: 'navSettings', shortLabel: 'Settings', icon: Settings, section: 'utility', category: 'ACT', keywords: 'admin weights policy reset demo audit' },
];

const AVATAR_URL = '/src/assets/images/avatar_aster_mulu_1797798536272.jpg';

type BgThemeId = 'obsidian' | 'jeccdo-navy' | 'slate' | 'daylight';

const BG_THEMES: Array<{
  id: BgThemeId;
  label: string;
  desc: string;
  canvas: string;
  card: string;
  accent: string;
}> = [
  { id: 'obsidian', label: 'Obsidian', desc: 'Deep dark command center', canvas: '#090B10', card: '#11151E', accent: '#2D52A2' },
  { id: 'jeccdo-navy', label: 'JeCCDO Navy', desc: 'Signature logo cobalt navy', canvas: '#0B1630', card: '#112247', accent: '#3B6FD4' },
  { id: 'slate', label: 'Midnight Slate', desc: 'Balanced cool charcoal', canvas: '#121826', card: '#1B2436', accent: '#F47B20' },
  { id: 'daylight', label: 'Daylight', desc: 'Clean bright workspace', canvas: '#F4F7FC', card: '#FFFFFF', accent: '#2D52A2' },
];

const JeCCDOCrest: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className={`${compact ? 'w-9 h-9 p-0.5 rounded-[10px]' : 'w-10 h-10 p-1 rounded-[10px]'} bg-white shrink-0 flex items-center justify-center ring-2 ring-[#2D52A2]/70 relative`}>
    <img
      src="/assets/aistudio/image_5c0f0a61.png"
      alt="JeCCDO official emblem"
      className="w-full h-full object-contain"
    />
    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#F47B20] ring-2 ring-[#0D1017]" aria-hidden="true" />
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

  // Default to Image 3's sleek narrow icon rail; expandable anytime
  const [expanded, setExpanded] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [showSecondary, setShowSecondary] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdCat, setCmdCat] = useState<'ALL' | 'LOOK' | 'FIND' | 'ACT'>('ALL');
  const [cmdPreviewPath, setCmdPreviewPath] = useState<string>('/');
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [bgTheme, setBgTheme] = useState<BgThemeId>(() => {
    try {
      const saved = localStorage.getItem('mignote_bg_theme');
      if (saved === 'obsidian' || saved === 'jeccdo-navy' || saved === 'slate' || saved === 'daylight') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'obsidian';
  });
  const cmdInputRef = useRef<HTMLInputElement>(null);

  const location = useLocation();
  const navigate = useNavigate();

  const applyTheme = (themeId: BgThemeId) => {
    setBgTheme(themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    if (themeId === 'daylight') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    try {
      localStorage.setItem('mignote_bg_theme', themeId);
    } catch {
      // ignore
    }
    setThemeMenuOpen(false);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', bgTheme);
    if (bgTheme === 'daylight') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  }, [bgTheme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
        setThemeMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (cmdOpen) {
      setCmdQuery('');
      setCmdPreviewPath(location.pathname || '/');
      setTimeout(() => cmdInputRef.current?.focus(), 40);
    }
  }, [cmdOpen, location.pathname]);

  const visibleNotifications = notifications.filter((n) => n.allowed_roles.includes(role));
  const mainItems = NAV_ITEMS.filter((i) => i.section === 'main');
  const secondaryItems = NAV_ITEMS.filter((i) => i.section === 'secondary');
  const utilityItems = NAV_ITEMS.filter((i) => i.section === 'utility');
  const isSecondaryActive = secondaryItems.some((i) => i.path === location.pathname);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const cmdResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const pages = NAV_ITEMS.filter((item) => {
      if (!canAccessRoute(role, item.path)) return false;
      if (cmdCat !== 'ALL' && item.category !== cmdCat) return false;
      if (!q) return true;
      return (
        (item.shortLabel ?? '').toLowerCase().includes(q) ||
        t(language, item.labelKey).toLowerCase().includes(q) ||
        (item.keywords ?? '').toLowerCase().includes(q)
      );
    });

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

    return { pages: pages.slice(0, 8), matchedHH, matchedGroups };
  }, [cmdQuery, cmdCat, role, language, visibleHouseholds, visibleSavingsGroups]);

  const previewItem =
    NAV_ITEMS.find((i) => i.path === cmdPreviewPath) || cmdResults.pages[0] || NAV_ITEMS[0];

  const markAllVisibleRead = () => {
    visibleNotifications.filter((n) => !n.read).forEach((n) => markNotificationRead(n.id));
  };

  const renderLink = (item: NavItemDef, isMobileDrawer = false) => {
    const Icon = item.icon;
    const permitted = canAccessRoute(role, item.path);
    const label =
      language === 'am' ? t(language, item.labelKey) : (item.shortLabel ?? t(language, item.labelKey));
    const showLabel = expanded || isMobileDrawer;
    const badgeCount =
      item.path === '/approvals'
        ? pendingApprovalCount
        : item.path === '/data-quality'
          ? openReconciliationCount
          : 0;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={() => setMobileOpen(false)}
        title={!showLabel ? label : undefined}
        className={({ isActive }) =>
          `group relative flex items-center gap-3 rounded-[10px] text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
            showLabel ? 'mx-2.5 px-3 h-10' : 'mx-auto w-10 h-10 justify-center'
          } ${
            isActive
              ? 'bg-[#2D52A2] text-white font-bold shadow-[0_6px_18px_rgba(45,82,162,0.35)] ring-1 ring-[#F47B20]/45'
              : permitted
                ? 'text-[#94A3B8] hover:bg-[#1B2231] hover:text-[#F8FAFC]'
                : 'text-[#4F5E78] hover:bg-[#151A25]'
          }`
        }
      >
        <Icon className="w-[18px] h-[18px] shrink-0" />
        {showLabel && (
          <>
            <span className="truncate flex-1">{label}</span>
            {!permitted && <Lock className="w-3 h-3 shrink-0 opacity-60" />}
            {badgeCount > 0 && (
              <span className="font-mono text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded bg-[#F5C451] text-[#0B0E14] leading-none">
                {badgeCount}
              </span>
            )}
          </>
        )}
        {!showLabel && badgeCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F87171] text-[#0B0E14] text-[9.5px] font-mono font-bold flex items-center justify-center leading-none">
            {badgeCount}
          </span>
        )}
      </NavLink>
    );
  };

  const renderSidebar = (isMobileDrawer = false) => {
    const showLabel = expanded || isMobileDrawer;
    return (
      <div className="flex flex-col h-full mignote-sidebar border-r">
        {/* Brand Crest */}
        <div className={`h-16 flex items-center border-b border-[#1F2636] shrink-0 ${showLabel ? 'px-4 justify-between' : 'justify-center'}`}>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left"
          >
            <JeCCDOCrest compact={!showLabel} />
            {showLabel && (
              <span className="text-[16px] font-extrabold tracking-[-0.02em] text-[#F8FAFC] whitespace-nowrap">
                {t(language, 'brand')}
              </span>
            )}
          </button>
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1B2231]"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-3 space-y-1" aria-label="Main navigation">
          {mainItems.map((i) => renderLink(i, isMobileDrawer))}

          {showLabel ? (
            <div className="pt-2 px-4">
              <button
                type="button"
                onClick={() => setShowSecondary((s) => !s)}
                className="w-full flex items-center justify-between py-1.5 text-[11px] font-semibold text-[#7C8DA6] hover:text-[#F8FAFC]"
              >
                <span>{showSecondary || isSecondaryActive ? 'Hide Field Modules' : 'Field Modules (+5)'}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSecondary || isSecondaryActive ? 'rotate-180' : ''}`} />
              </button>
            </div>
          ) : (
            <div className="my-2 mx-3 border-t border-[#1F2636]" />
          )}

          {(showSecondary || isSecondaryActive || !showLabel) && (
            <div className="space-y-1">{secondaryItems.map((i) => renderLink(i, isMobileDrawer))}</div>
          )}

          <div className="my-2 mx-3 border-t border-[#1F2636]" />
          <div className="space-y-1">{utilityItems.map((i) => renderLink(i, isMobileDrawer))}</div>
        </nav>

        {/* Bottom Rail Controls */}
        <div className="p-2.5 border-t border-[#1F2636] space-y-1 shrink-0">
          {!isMobileDrawer && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Collapse rail' : 'Expand sidebar'}
              aria-label={expanded ? 'Collapse rail' : 'Expand sidebar'}
              className={`flex items-center gap-3 rounded-[10px] h-9 text-[12.5px] font-medium text-[#7C8DA6] hover:text-[#F8FAFC] hover:bg-[#1B2231] transition-colors ${
                expanded ? 'w-full px-3' : 'w-10 mx-auto justify-center'
              }`}
            >
              {expanded ? <PanelLeftClose className="w-4 h-4 shrink-0" /> : <PanelLeftOpen className="w-4 h-4 shrink-0" />}
              {expanded && <span className="whitespace-nowrap">Collapse Rail</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title="Sign out"
            aria-label="Sign out"
            className={`flex items-center gap-3 rounded-[10px] h-9 text-[12.5px] font-medium text-[#7C8DA6] hover:text-[#F87171] hover:bg-[#F87171]/10 transition-colors ${
              showLabel ? 'w-full px-3' : 'w-10 mx-auto justify-center'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {showLabel && <span className="whitespace-nowrap">Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen flex mignote-shell ${language === 'am' ? 'lang-am' : ''}`}>
      {/* Desktop Icon Rail (Image 3 signature) */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ${
          expanded ? 'w-[240px]' : 'w-[72px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="relative w-[256px] max-w-[84vw] h-full z-10">{renderSidebar(true)}</div>
        </div>
      )}

      {/* Main Viewport Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[margin-left] duration-200 ${
          expanded ? 'lg:ml-[240px]' : 'lg:ml-[72px]'
        }`}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-20 mignote-header backdrop-blur-md border-b px-4 lg:px-6 h-16 flex items-center">
          <div className="flex items-center justify-between gap-3 w-full max-w-[1480px] mx-auto">
            {/* LEFT: Mobile trigger, Brand, Filter Selects, Command Trigger */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[10px] border border-[#232B3B] bg-[#11151E] text-[#F1F5F9] hover:bg-[#1B2231]"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="hidden sm:flex items-center gap-2 pr-2 mr-1 border-r border-[#1F2636] whitespace-nowrap shrink-0"
              >
                <span className="text-[15px] font-extrabold tracking-[-0.02em] text-[#F8FAFC]">
                  Mignote<span className="text-[#F47B20]">.ai</span>
                </span>
              </button>

              <div className="relative flex items-center">
                <LayoutGrid className="w-3.5 h-3.5 text-[#7C8DA6] absolute left-2.5 pointer-events-none" />
                <select
                  value={componentFilter}
                  disabled={currentUser?.scope.component !== 'ALL'}
                  onChange={(e) => setComponentFilter(e.target.value as ComponentId)}
                  aria-label="Component selector"
                  className="h-9 pl-8 pr-7 text-[12px] font-semibold bg-[#131722] border border-[#232B3B] rounded-[10px] text-[#E2E8F0] hover:border-[#36435C] disabled:opacity-70 appearance-none cursor-pointer"
                >
                  <option value="ALL">{t(language, 'allComponents')}</option>
                  <option value="COMPONENT_1">{t(language, 'comp1')}</option>
                  <option value="COMPONENT_2">{t(language, 'comp2')}</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7C8DA6] absolute right-2 pointer-events-none" />
              </div>

              <div className="relative hidden sm:flex items-center">
                <Users className="w-3.5 h-3.5 text-[#7C8DA6] absolute left-2.5 pointer-events-none" />
                <select
                  value={cohortFilter}
                  onChange={(e) => setCohortFilter(e.target.value as CohortId)}
                  aria-label="Cohort selector"
                  className="h-9 pl-8 pr-7 text-[12px] font-semibold bg-[#131722] border border-[#232B3B] rounded-[10px] text-[#E2E8F0] hover:border-[#36435C] appearance-none cursor-pointer"
                >
                  <option value="COHORT_2">{t(language, 'cohort2')}</option>
                  <option value="ALL">{t(language, 'allCohorts')}</option>
                  <option value="HIST_2024_2026">{t(language, 'histCohort')}</option>
                  <option value="COHORT_3">{t(language, 'cohort3')}</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#7C8DA6] absolute right-2 pointer-events-none" />
              </div>

              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden md:inline-flex items-center gap-2 h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#131722] hover:border-[#A78BFA]/60 text-[12px] font-medium text-[#94A3B8] hover:text-[#F8FAFC] transition-colors whitespace-nowrap"
                aria-label="Ask or command"
              >
                <Search className="w-3.5 h-3.5 text-[#A78BFA]" />
                <span>Ask or command</span>
                <kbd className="ml-1 px-1.5 py-0.5 rounded border border-[#283246] bg-[#0B0E15] text-[10px] font-mono text-[#7C8DA6]">
                  ⌘K
                </kbd>
              </button>
            </div>

            {/* RIGHT: Compact status clusters (Image 2 & 3 style), lang toggle, bell, user profile */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden xl:flex items-center gap-2 text-[11.5px] font-mono tabular-nums">
                <button
                  type="button"
                  onClick={() => navigate('/approvals')}
                  className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#131722] hover:border-[#F5C451]/50 flex items-center gap-2 text-[#E2E8F0] whitespace-nowrap"
                >
                  <span className="font-bold text-[#F5C451]">{pendingApprovalCount}</span>
                  <span className="font-sans text-[#94A3B8] text-[11px]">approvals</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/data-quality')}
                  className="h-9 px-3 rounded-[10px] border border-[#232B3B] bg-[#131722] hover:border-[#F87171]/50 flex items-center gap-2 text-[#E2E8F0] whitespace-nowrap"
                >
                  <span className="font-bold text-[#F87171]">{openReconciliationCount}</span>
                  <span className="font-sans text-[#94A3B8] text-[11px]">disputed</span>
                </button>
              </div>

              {/* Background Color Switcher */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setThemeMenuOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="h-9 px-2.5 flex items-center gap-2 rounded-[10px] border border-[#232B3B] bg-[#131722] text-[#E2E8F0] hover:border-[#2D52A2] transition-colors"
                  aria-label="Switch background theme"
                  title="Switch background color"
                >
                  <Palette className="w-3.5 h-3.5 text-[#F47B20]" />
                  <span
                    className="w-3 h-3 rounded-full ring-1 ring-white/25"
                    style={{ backgroundColor: BG_THEMES.find((x) => x.id === bgTheme)?.canvas }}
                  />
                </button>
                {themeMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setThemeMenuOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 mt-2 w-[238px] obsidian-glass rounded-[14px] z-40 p-2 page-enter">
                      <div className="px-2.5 py-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#7C8DA6]">
                        Background Theme
                      </div>
                      <div className="space-y-1">
                        {BG_THEMES.map((th) => {
                          const active = bgTheme === th.id;
                          return (
                            <button
                              key={th.id}
                              type="button"
                              onClick={() => applyTheme(th.id)}
                              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[10px] text-left transition-colors ${
                                active
                                  ? 'bg-[#2D52A2]/22 ring-1 ring-[#2D52A2]'
                                  : 'hover:bg-[#1B2231]'
                              }`}
                            >
                              <span
                                className="w-6 h-6 rounded-[7px] border border-white/20 shrink-0 flex items-center justify-center overflow-hidden relative"
                                style={{ backgroundColor: th.canvas }}
                              >
                                <span
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: th.accent }}
                                />
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="text-[12.5px] font-bold text-[#F8FAFC] leading-tight">
                                  {th.label}
                                </div>
                                <div className="text-[10.5px] text-[#7C8DA6] truncate">
                                  {th.desc}
                                </div>
                              </div>
                              {active && <Check className="w-3.5 h-3.5 text-[#F47B20] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Language toggle */}
              <div className="flex items-center bg-[#131722] p-0.5 rounded-[10px] border border-[#232B3B]">
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-[8px] transition-colors whitespace-nowrap ${
                    language === 'en' ? 'bg-[#2D52A2] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('am')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-[8px] transition-colors whitespace-nowrap ${
                    language === 'am' ? 'bg-[#2D52A2] text-white' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  አማ
                </button>
              </div>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative h-9 w-9 flex items-center justify-center rounded-[10px] border border-[#232B3B] bg-[#131722] text-[#E2E8F0] hover:border-[#36435C]"
                  aria-label={t(language, 'notifications')}
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F87171] text-[#0B0E14] text-[9.5px] font-mono font-bold flex items-center justify-center leading-none">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setNotifOpen(false)} aria-hidden="true" />
                    <div className="absolute right-0 mt-2 w-[332px] obsidian-glass rounded-[14px] z-40 overflow-hidden page-enter">
                      <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-bold text-[#F8FAFC]">{t(language, 'notifications')}</span>
                        <div className="flex items-center gap-3">
                          {unreadNotificationCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllVisibleRead}
                              className="text-[11px] font-semibold text-[#A78BFA] hover:underline"
                            >
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="text-[11px] text-[#94A3B8] hover:text-white"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                      <div className="max-h-[320px] overflow-y-auto divide-y divide-white/[0.06]">
                        {visibleNotifications.length === 0 ? (
                          <div className="p-6 text-[12.5px] text-[#7C8DA6] text-center">No notifications for this role.</div>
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
                              className={`w-full text-left px-4 py-3 hover:bg-white/[0.05] transition-colors ${n.read ? 'opacity-55' : ''}`}
                            >
                              <div className="flex items-center justify-between text-[11px] text-[#7C8DA6]">
                                <span className={n.severity === 'Urgent' ? 'text-[#F87171] font-bold' : 'font-semibold text-[#A5B4C9]'}>
                                  {n.category}
                                </span>
                                <span className="font-mono tabular-nums">{n.timestamp.slice(11)}</span>
                              </div>
                              <p className="text-[12.5px] text-[#F1F5F9] mt-1 leading-snug">{n.message}</p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* User profile (Image 3 right header style) */}
              <div className="flex items-center gap-2.5 pl-2.5 border-l border-[#1F2636]">
                <div className="hidden md:block text-right leading-tight">
                  <div className="text-[12.5px] font-bold text-[#F8FAFC] whitespace-nowrap">
                    {currentUser?.full_name || 'Staff User'}
                  </div>
                  <div className="text-[11px] text-[#7C8DA6] whitespace-nowrap">
                    {ROLE_META[role].short} ·{' '}
                    {currentUser?.scope.component === 'COMPONENT_1'
                      ? 'C1'
                      : currentUser?.scope.component === 'COMPONENT_2'
                        ? 'C2'
                        : 'ALL'}
                  </div>
                </div>
                <img
                  src={AVATAR_URL}
                  alt={currentUser?.full_name || 'Staff user'}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover ring-1 ring-white/20 bg-[#1B2231] shrink-0"
                />
                <button
                  type="button"
                  onClick={() => setPwModalOpen(true)}
                  title="Change password"
                  aria-label="Change password"
                  className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#232B3B] bg-[#131722] text-[#94A3B8] hover:text-[#F8FAFC] hover:border-[#36435C]"
                >
                  <KeyRound className="w-3.5 h-3.5" />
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

        {/* Main Content Canvas */}
        <main
          key={location.pathname}
          className="flex-1 px-4 lg:px-6 py-5 max-w-[1480px] w-full mx-auto page-enter"
        >
          {children}
        </main>
      </div>

      {/* Centered Two-Pane Frosted Obsidian Command Palette (Image 2 signature!) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setCmdOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <div
            className="w-full max-w-3xl obsidian-glass rounded-[16px] overflow-hidden page-enter"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header row */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <Command className="w-4 h-4 text-[#A78BFA] shrink-0" />
                <input
                  ref={cmdInputRef}
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Ask, jump to module, household ID, or WEEG group..."
                  className="flex-1 bg-transparent text-[13.5px] text-[#F8FAFC] placeholder:text-[#6B7E99] focus:outline-none min-w-0"
                />
              </div>
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="p-1 rounded-md text-[#7C8DA6] hover:text-white hover:bg-white/10"
                aria-label="Close command palette"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Two-pane body */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[340px]">
              {/* Left command list */}
              <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-white/10 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-1 px-1">
                  <span className="text-[11px] font-semibold text-[#7C8DA6]">Commands</span>
                  <div className="flex items-center gap-1">
                    {(['ALL', 'LOOK', 'FIND', 'ACT'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCmdCat(cat)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition-colors ${
                          cmdCat === cat ? 'bg-[#2D52A2] text-white' : 'text-[#7C8DA6] hover:text-[#F8FAFC]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-0.5 max-h-[260px] overflow-y-auto">
                  {cmdResults.pages.map((item) => {
                    const Icon = item.icon;
                    const active = previewItem?.path === item.path;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onMouseEnter={() => setCmdPreviewPath(item.path)}
                        onClick={() => {
                          navigate(item.path);
                          setCmdOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[9px] text-left text-[12.5px] transition-colors ${
                          active ? 'bg-white/10 text-white' : 'text-[#A5B4C9] hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <Icon className="w-4 h-4 text-[#A78BFA] shrink-0" />
                        <span className="flex-1 truncate font-medium">{item.shortLabel ?? t(language, item.labelKey)}</span>
                        <span className="text-[10px] font-mono text-[#7C8DA6]">{item.category}</span>
                      </button>
                    );
                  })}

                  {cmdResults.matchedHH.map((hh) => (
                    <button
                      key={hh.id}
                      type="button"
                      onClick={() => {
                        navigate('/beneficiaries');
                        setCmdOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-left text-[12px] text-[#E2E8F0] hover:bg-white/[0.08]"
                    >
                      <span className="font-mono font-semibold text-[#F5C451]">{hh.id}</span>
                      <span className="text-[#94A3B8] truncate flex-1">{hh.subcity}</span>
                      <CornerDownLeft className="w-3 h-3 text-[#7C8DA6]" />
                    </button>
                  ))}

                  {cmdResults.matchedGroups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        navigate('/finance');
                        setCmdOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[9px] text-left text-[12px] text-[#E2E8F0] hover:bg-white/[0.08]"
                    >
                      <span className="truncate font-medium">{g.name}</span>
                      <span className="font-mono text-[10px] text-[#38BDF8] shrink-0">{g.location}</span>
                    </button>
                  ))}

                  {cmdResults.pages.length === 0 && cmdResults.matchedHH.length === 0 && cmdResults.matchedGroups.length === 0 && (
                    <div className="py-6 text-center text-[12px] text-[#7C8DA6]">No matching commands found.</div>
                  )}
                </div>
              </div>

              {/* Right live preview pane (Image 2 signature) */}
              <div className="md:col-span-7 p-5 flex flex-col justify-between bg-[#0B0E15]/60">
                <div className="space-y-4">
                  <div className="text-[11px] font-mono text-[#7C8DA6]">
                    {previewItem.category} · Opens module view
                  </div>
                  <div>
                    <h3 className="text-[20px] font-bold text-[#F8FAFC]">
                      {previewItem.shortLabel ?? t(language, previewItem.labelKey)}
                    </h3>
                    <p className="text-[12.5px] text-[#94A3B8] mt-1">
                      Mignote AI workspace module scoped to {componentFilter === 'ALL' ? 'both components (Addis Ababa & Debre Birhan)' : componentFilter}.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/[0.08]">
                    <div>
                      <div className="text-[11px] text-[#7C8DA6]">Households</div>
                      <div className="text-[22px] font-bold font-mono tabular-nums text-[#F1F5F9]">
                        {visibleHouseholds.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#7C8DA6]">WEEG Groups</div>
                      <div className="text-[22px] font-bold font-mono tabular-nums text-[#34D399]">
                        {visibleSavingsGroups.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#7C8DA6]">Approvals</div>
                      <div className="text-[22px] font-bold font-mono tabular-nums text-[#F5C451]">
                        {pendingApprovalCount}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-4 border-t border-white/[0.08] text-[11px] text-[#7C8DA6]">
                  <span>Esc to close · Click any row to navigate</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigate(previewItem.path);
                      setCmdOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#2D52A2] text-white text-[12px] font-bold hover:bg-[#3B64C0] transition-colors"
                  >
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[12px] border text-[13px] font-medium max-w-md page-enter ${
            toast.type === 'error'
              ? 'bg-[#2A1215] border-[#F87171]/40 text-[#FCA5A5]'
              : toast.type === 'warning'
                ? 'bg-[#2A2010] border-[#F5C451]/40 text-[#FDE68A]'
                : 'bg-[#0F2922] border-[#34D399]/40 text-[#6EE7B7]'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
          <span className="flex-1">{toast.message}</span>
          <button type="button" onClick={clearToast} className="text-current opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
