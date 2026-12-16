import React, { useState } from 'react';
import { FolderPlus, Plus, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';

export function WorkspacePage() {
  const { user } = useAuth();
  const { workspaces, activeWorkspace, setActiveWorkspaceId, createWorkspace, createProject } = useWorkspace();

  const [wsModalOpen, setWsModalOpen] = useState(false);
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');

  const [projModalOpen, setProjModalOpen] = useState(false);
  const [projName, setProjName] = useState('');
  const [projCode, setProjCode] = useState('');
  const [projDesc, setProjDesc] = useState('');

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    await createWorkspace(wsName.trim(), wsDesc.trim(), user?.id || 'user-demo-lead');
    setWsName('');
    setWsDesc('');
    setWsModalOpen(false);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim() || !projCode.trim()) return;
    await createProject(projName.trim(), projCode.trim(), projDesc.trim());
    setProjName('');
    setProjCode('');
    setProjDesc('');
    setProjModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workspace & Project Management</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Organize team conversations, projects, and Row-Level-Secured commitment ledgers.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setProjModalOpen(true)}>
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            New Project
          </Button>
          <Button variant="primary" size="sm" onClick={() => setWsModalOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Workspace
          </Button>
        </div>
      </div>

      {/* Workspaces Switcher */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {workspaces.map((ws) => {
          const isActive = ws.id === activeWorkspace?.id;
          return (
            <Card key={ws.id} hover className={isActive ? 'border-[#FFD600]/60' : ''}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#F5F5F5]">{ws.name}</h2>
                  <p className="font-mono text-xs text-[#71717A]">{ws.slug}</p>
                </div>
                {ws.is_demo && (
                  <span className="rounded-full border border-[#FFD600]/30 bg-[#FFD600]/10 px-2 py-0.5 font-mono text-[10px] text-[#FFD600]">
                    Synthetic Demo
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs text-[#A1A1AA]">{ws.description || 'Team commitment workspace.'}</p>
              <div className="mt-4 flex items-center justify-between border-t border-[#292929] pt-3 text-xs">
                <span className="text-[#A1A1AA]">{ws.projects?.length || 0} projects</span>
                <Button
                  size="sm"
                  variant={isActive ? 'primary' : 'outline'}
                  onClick={() => setActiveWorkspaceId(ws.id)}
                >
                  {isActive ? 'Active' : 'Switch'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Projects & Members */}
      {activeWorkspace && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Projects in {activeWorkspace.name}</h2>
              <Button size="sm" variant="ghost" onClick={() => setProjModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            <div className="mt-4 space-y-2.5">
              {activeWorkspace.projects.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#A1A1AA]">
                  No projects yet. Create a project to link conversations and commitments.
                </p>
              ) : (
                activeWorkspace.projects.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-xl border border-[#292929] bg-[#111111] p-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#FFD600]">{p.code}</span>
                        <span className="text-sm font-medium">{p.name}</span>
                      </div>
                      {p.description && <p className="mt-0.5 text-xs text-[#A1A1AA]">{p.description}</p>}
                    </div>
                    <span className="rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2 py-0.5 text-[11px] text-[#22C55E]">
                      {p.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              <h2 className="text-base font-semibold">Workspace Members</h2>
            </div>
            <div className="mt-4 space-y-2.5">
              {activeWorkspace.members.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-xl border border-[#292929] bg-[#111111] p-3">
                  <div>
                    <p className="text-sm font-medium">{m.full_name}</p>
                    <p className="text-xs text-[#A1A1AA]">{m.email}</p>
                  </div>
                  <span className="rounded-md border border-[#292929] bg-[#171717] px-2.5 py-1 font-mono text-[11px] uppercase text-[#FFD600]">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      <ModalDialog open={wsModalOpen} onClose={() => setWsModalOpen(false)} title="Create Workspace" description="Create an isolated commitment intelligence workspace.">
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <label htmlFor="ws-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Workspace Name</label>
            <input
              id="ws-name"
              required
              autoFocus
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="e.g. Engineering Sprint Ops"
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            />
          </div>
          <div>
            <label htmlFor="ws-desc" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Description</label>
            <textarea
              id="ws-desc"
              rows={3}
              value={wsDesc}
              onChange={(e) => setWsDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setWsModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Workspace</Button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog open={projModalOpen} onClose={() => setProjModalOpen(false)} title="Create Project" description={`Add a project to ${activeWorkspace?.name || 'workspace'}.`}>
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label htmlFor="proj-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Project Name</label>
            <input
              id="proj-name"
              required
              autoFocus
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="e.g. Billing V2 Rollout"
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            />
          </div>
          <div>
            <label htmlFor="proj-code" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Project Code</label>
            <input
              id="proj-code"
              required
              value={projCode}
              onChange={(e) => setProjCode(e.target.value)}
              placeholder="e.g. BILL-V2"
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm font-mono uppercase text-[#F5F5F5]"
            />
          </div>
          <div>
            <label htmlFor="proj-desc" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">Description</label>
            <input
              id="proj-desc"
              value={projDesc}
              onChange={(e) => setProjDesc(e.target.value)}
              placeholder="Optional scope note"
              className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setProjModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Project</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
