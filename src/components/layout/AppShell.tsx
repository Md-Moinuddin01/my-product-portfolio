import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  ChevronRight,
  Cpu,
  FlaskConical,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquarePlus,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Logo } from '@/components/ui/Logo';
import { FeedbackModal } from '@/components/ui/FeedbackModal';
import { cn, formatTimestamp } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyze', label: 'Analysis Lab', icon: Cpu },
  { to: '/commitments', label: 'Commitments', icon: ListChecks },
  { to: '/review', label: 'Human Review', icon: Inbox },
  { to: '/conversations', label: 'Conversations', icon: MessageSquareText },
  { to: '/analytics', label: 'NLP Analytics', icon: BarChart3 },
  { to: '/experiments', label: 'Experiments', icon: FlaskConical },
  { to: '/workspace', label: 'Workspace', icon: FolderKanban },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Intelligence Dashboard',
  '/workspace': 'Workspace & Projects',
  '/conversations': 'Conversations',
  '/analyze': 'Conversation Analysis Lab',
  '/commitments': 'Commitment Ledger',
  '/review': 'Human Review Center',
  '/analytics': 'NLP Analytics & Insights',
  '/experiments': 'Model Evaluation Center',
  '/settings': 'Settings & Preferences',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const {
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    notifications,
    markAllNotificationsRead,
    backendMode,
  } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLDialogElement>(null);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const baseRoute = `/${location.pathname.split('/')[1] || 'dashboard'}`;
  const pageTitle = location.pathname.startsWith('/commitments/')
    ? 'Commitment Detail & History'
    : ROUTE_TITLES[baseRoute] || 'PromiseTrace AI';

  useEffect(() => {
    document.title = `${pageTitle} | PromiseTrace AI`;
  }, [pageTitle]);

  useEffect(() => {
    setNotifOpen(false);
    setProfileOpen(false);
    if (mobileDrawerRef.current?.open) {
      mobileDrawerRef.current.close();
    }
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] flex">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#FFD600] px-4 py-2 text-sm font-semibold text-[#080808]"
      >
        Skip to main content
      </a>

      {/* Desktop Collapsible Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:flex flex-col shrink-0 border-r border-[#292929] bg-[#0E0E0E] sticky top-0 h-screen"
      >
        <div className="flex h-16 items-center justify-between border-b border-[#292929] px-4">
          <Link to="/" className="focus-visible:rounded-lg">
            <Logo showText={!collapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-lg border border-[#292929] bg-[#161616] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Primary application navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/30 shadow-[inset_0_1px_0_rgba(255,214,0,0.12)]'
                      : 'text-[#A1A1AA] border border-transparent hover:bg-[#171717] hover:text-[#F5F5F5]',
                    collapsed && 'justify-center px-2',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#292929] p-3">
          {!collapsed ? (
            <div className="rounded-xl border border-[#292929] bg-[#141414] p-3">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    backendMode === 'fastapi' ? 'bg-[#22C55E]' : 'bg-[#F59E0B]',
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-[11px] font-medium text-[#F5F5F5]">
                  {backendMode === 'fastapi' ? 'FastAPI NLP Live' : 'Demo Fallback Mode'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#A1A1AA] leading-snug">
                {backendMode === 'fastapi'
                  ? 'Connected to Python Scikit-Learn NLP & SQLite.'
                  : 'Offline browser NLP mode with local persistence.'}
              </p>
            </div>
          ) : (
            <div className="flex justify-center py-1" title={backendMode === 'fastapi' ? 'FastAPI NLP Live' : 'Demo Fallback Mode'}>
              <Activity className={cn('h-4 w-4', backendMode === 'fastapi' ? 'text-[#22C55E]' : 'text-[#F59E0B]')} />
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile Drawer using native <dialog> */}
      <dialog
        ref={mobileDrawerRef}
        aria-label="Mobile navigation drawer"
        className="lg:hidden m-0 h-full max-h-none w-72 max-w-[85vw] bg-[#0E0E0E] border-r border-[#292929] p-0"
      >
        <div className="flex h-full flex-col bg-[#0E0E0E] text-[#F5F5F5]">
          <div className="flex h-16 items-center justify-between border-b border-[#292929] px-4">
            <Logo />
            <button
              type="button"
              onClick={() => mobileDrawerRef.current?.close()}
              aria-label="Close navigation menu"
              className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg border border-[#292929] bg-[#171717] text-[#A1A1AA]"
              autoFocus
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium',
                      isActive
                        ? 'bg-[#FFD600]/12 text-[#FFD600] border border-[#FFD600]/30'
                        : 'text-[#A1A1AA] hover:bg-[#171717] hover:text-[#F5F5F5]',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </dialog>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#292929] bg-[#0B0B0B]/90 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => mobileDrawerRef.current?.showModal()}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#292929] bg-[#161616] text-[#F5F5F5]"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-sm">
              <Link to="/dashboard" className="text-[#A1A1AA] hover:text-[#F5F5F5]">
                PromiseTrace
              </Link>
              <ChevronRight className="h-3.5 w-3.5 text-[#71717A]" aria-hidden="true" />
              <span className="font-semibold text-[#F5F5F5] truncate">{pageTitle}</span>
            </nav>
            <span className="sm:hidden font-semibold text-sm text-[#F5F5F5] truncate">{pageTitle}</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Demo Workspace / Active Workspace badge & selector */}
            <div className="hidden md:flex items-center gap-2">
              <label htmlFor="header-workspace-select" className="visually-hidden">
                Active workspace
              </label>
              <select
                id="header-workspace-select"
                value={activeWorkspace?.id || ''}
                onChange={(e) => setActiveWorkspaceId(e.target.value)}
                className="min-h-[34px] rounded-lg border border-[#292929] bg-[#141414] px-2.5 text-xs font-medium text-[#F5F5F5] hover:border-[#3A3A3A]"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} {ws.is_demo ? '(Synthetic Demo)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {activeWorkspace?.is_demo && (
              <span className="hidden xl:inline-flex items-center rounded-full border border-[#FFD600]/30 bg-[#FFD600]/10 px-2.5 py-0.5 font-mono text-[11px] text-[#FFD600]">
                Synthetic Demo Data
              </span>
            )}

            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              aria-label="Send feedback"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#292929] bg-[#141414] px-2.5 py-1 text-xs font-medium text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-[#FFD600]" aria-hidden="true" />
              <span className="hidden sm:inline">Feedback</span>
            </button>

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
                className="relative inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#292929] bg-[#141414] text-[#A1A1AA] hover:border-[#FFD600]/40 hover:text-[#F5F5F5]"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FFD600] px-1 font-mono text-[10px] font-bold text-[#080808]">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-2 w-80 rounded-xl border border-[#292929] bg-[#141414] p-3 shadow-2xl z-40"
                  >
                    <div className="flex items-center justify-between border-b border-[#292929] pb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-xs text-[#FFD600] hover:underline"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="mt-2 max-h-72 overflow-y-auto space-y-2">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#A1A1AA]">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.link_path) navigate(n.link_path);
                            }}
                            className={cn(
                              'w-full text-left rounded-lg border p-2.5 transition-colors',
                              n.is_read
                                ? 'border-[#222222] bg-[#111111] text-[#A1A1AA]'
                                : 'border-[#FFD600]/25 bg-[#1B1A12] text-[#F5F5F5]',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold">{n.title}</span>
                              <span className="font-mono text-[10px] text-[#71717A]">{formatTimestamp(n.created_at)}</span>
                            </div>
                            <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">{n.body}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-label="User profile menu"
                className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[#292929] bg-[#141414] px-2.5 py-1 text-xs font-medium text-[#F5F5F5] hover:border-[#FFD600]/40"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD600] text-[11px] font-bold text-[#080808]">
                  {(user?.full_name || 'U').slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[110px] truncate">{user?.full_name || 'User'}</span>
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-[#292929] bg-[#141414] p-2 shadow-2xl z-40"
                  >
                    <div className="border-b border-[#292929] px-2.5 py-2">
                      <p className="text-sm font-semibold text-[#F5F5F5] truncate">{user?.full_name}</p>
                      <p className="text-xs text-[#A1A1AA] truncate">{user?.email}</p>
                    </div>
                    <div className="mt-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#F5F5F5] hover:bg-[#1E1E1E]"
                      >
                        <User className="h-3.5 w-3.5 text-[#A1A1AA]" />
                        <span>Profile & Settings</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#EF4444] hover:bg-[#EF4444]/10"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>
        <FeedbackModal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
      </div>
    </div>
  );
}
