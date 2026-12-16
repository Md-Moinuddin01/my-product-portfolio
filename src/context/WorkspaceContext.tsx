import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getBackendMode, subscribeBackendMode, type BackendMode } from '@/lib/api';
import type { AppNotification, Project, Workspace } from '@/types';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}

interface WorkspaceContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  activeProjectId: string;
  setActiveWorkspaceId: (id: string) => void;
  setActiveProjectId: (id: string) => void;
  refreshWorkspaces: () => Promise<void>;
  createWorkspace: (name: string, description: string, ownerId: string) => Promise<Workspace>;
  createProject: (name: string, code: string, description: string) => Promise<Project | null>;
  notifications: AppNotification[];
  refreshNotifications: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  backendMode: BackendMode;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>(
    () => localStorage.getItem('promisetrace_active_ws') || 'ws-demo-001',
  );
  const [activeProjectId, setActiveProjectId] = useState<string>('all');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [backendMode, setBackendMode] = useState<BackendMode>(getBackendMode());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsub = subscribeBackendMode(setBackendMode);
    api.checkHealth();
    return unsub;
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshWorkspaces = useCallback(async () => {
    const list = await api.listWorkspaces();
    setWorkspaces(list);
    if (list.length > 0 && !list.some((w) => w.id === activeWorkspaceId)) {
      setActiveWorkspaceIdState(list[0].id);
    }
  }, [activeWorkspaceId]);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) || workspaces[0] || null;

  const refreshNotifications = useCallback(async () => {
    if (!activeWorkspace) return;
    const list = await api.listNotifications(activeWorkspace.id);
    setNotifications(list);
  }, [activeWorkspace]);

  useEffect(() => {
    refreshWorkspaces();
  }, [refreshWorkspaces]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const setActiveWorkspaceId = (id: string) => {
    setActiveWorkspaceIdState(id);
    setActiveProjectId('all');
    localStorage.setItem('promisetrace_active_ws', id);
  };

  const createWorkspace = async (name: string, description: string, ownerId: string) => {
    const ws = await api.createWorkspace(name, description, ownerId);
    await refreshWorkspaces();
    setActiveWorkspaceId(ws.id);
    pushToast({ title: 'Workspace created', description: `${ws.name} is now active.`, variant: 'success' });
    return ws;
  };

  const createProject = async (name: string, code: string, description: string) => {
    if (!activeWorkspace) return null;
    const proj = await api.createProject(activeWorkspace.id, name, code, description);
    await refreshWorkspaces();
    pushToast({ title: 'Project created', description: `${proj.name} (${proj.code}) added.`, variant: 'success' });
    return proj;
  };

  const markAllNotificationsRead = async () => {
    if (!activeWorkspace) return;
    await api.markNotificationsRead(activeWorkspace.id);
    await refreshNotifications();
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        activeProjectId,
        setActiveWorkspaceId,
        setActiveProjectId,
        refreshWorkspaces,
        createWorkspace,
        createProject,
        notifications,
        refreshNotifications,
        markAllNotificationsRead,
        backendMode,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
