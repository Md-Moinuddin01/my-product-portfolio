import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  FlaskConical,
  Play,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/lib/api';
import { useWorkspace } from '@/context/WorkspaceContext';
import type { AnalyzeResponse, ModelExperiment } from '@/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/Dialog';
import { downloadFile, parseConversationInput } from '@/lib/utils';

export function ExperimentsPage() {
  const { activeWorkspace, backendMode, pushToast } = useWorkspace();
  const [experiments, setExperiments] = useState<ModelExperiment[]>([]);
  const [selectedExp, setSelectedExp] = useState<ModelExperiment | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newConfig, setNewConfig] = useState<ModelExperiment['config_key']>('proposed');

  // Test conversation playground
  const [testInput, setTestInput] = useState(
    'Priya: Frontend mera hai, Friday tak ready kar dunga.\nPriya: Actually Thursday ko basic version bhejunga.\nRohan: Main shayad next week kar paunga.',
  );
  const [testOutput, setTestOutput] = useState<AnalyzeResponse | null>(null);

  const loadExperiments = useCallback(async () => {
    if (!activeWorkspace) return;
    const rows = await api.listExperiments(activeWorkspace.id);
    setExperiments(rows);
    if (rows.length && !selectedExp) setSelectedExp(rows[0]);
  }, [activeWorkspace, selectedExp]);

  useEffect(() => {
    loadExperiments();
  }, [loadExperiments]);

  const handleRunEval = async (exp: ModelExperiment) => {
    if (!activeWorkspace) return;
    setRunningId(exp.id);
    try {
      await api.evaluateExperiment({
        workspace_id: activeWorkspace.id,
        experiment_id: exp.id,
        config_key: exp.config_key,
        name: exp.name,
      });
      await loadExperiments();
      const updated = (await api.listExperiments(activeWorkspace.id)).find((e) => e.id === exp.id);
      if (updated) setSelectedExp(updated);
      pushToast({
        title: 'Evaluation completed',
        description: backendMode === 'fastapi'
          ? `Computed real metrics on benchmark split for ${exp.name}.`
          : `Generated illustrative offline demo snapshot (start FastAPI backend for live Scikit-Learn eval).`,
        variant: 'success',
      });
    } finally {
      setRunningId(null);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !newName.trim()) return;
    await api.evaluateExperiment({
      workspace_id: activeWorkspace.id,
      config_key: newConfig,
      name: newName.trim(),
    });
    setCreateOpen(false);
    setNewName('');
    await loadExperiments();
    pushToast({ title: 'Experiment evaluated', variant: 'success' });
  };

  const handleRunTestConv = async () => {
    if (!activeWorkspace) return;
    const parsed = parseConversationInput(testInput);
    const res = await api.analyzeConversation({
      workspace_id: activeWorkspace.id,
      persist: false,
      messages: parsed,
    });
    setTestOutput(res);
  };

  const comparisonData = experiments
    .filter((e) => e.latest_result)
    .map((e) => ({
      name: e.config_key.toUpperCase(),
      SpeechActF1: Math.round((e.latest_result!.speech_act_f1 ?? 0) * 100),
      EntityF1: Math.round((e.latest_result!.entity_extraction_f1 ?? 0) * 100),
      MatchingF1: Math.round((e.latest_result!.commitment_matching_f1 ?? 0) * 100),
      StateAccuracy: Math.round((e.latest_result!.final_state_accuracy ?? 0) * 100),
    }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">NLP Model Evaluation Center</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Compare Baseline A, Baseline B, Proposed Model, and Ablations. Un-evaluated models strictly display "Not evaluated".
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadFile('promisetrace-evaluation-report.json', JSON.stringify(experiments, null, 2), 'application/json')}
          >
            <Download className="h-3.5 w-3.5" /> Export Report
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New Experiment Run
          </Button>
        </div>
      </div>

      {/* Experiment Matrix */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {experiments.map((exp) => {
          const res = exp.latest_result;
          const isSelected = selectedExp?.id === exp.id;
          return (
            <Card
              key={exp.id}
              hover
              className={`flex flex-col justify-between ${isSelected ? 'border-[#FFD600]/65' : ''}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-[#FFD600]">{exp.config_key}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      exp.status === 'not_evaluated'
                        ? 'bg-zinc-800 text-[#A1A1AA]'
                        : exp.status === 'demo_illustrative'
                        ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        : 'bg-[#22C55E]/15 text-[#22C55E]'
                    }`}
                  >
                    {exp.status === 'not_evaluated'
                      ? 'Not evaluated'
                      : exp.status === 'demo_illustrative'
                      ? 'Illustrative Demo'
                      : 'Evaluated'}
                  </span>
                </div>
                <h2 className="mt-2 text-sm font-semibold text-[#F5F5F5]">{exp.name}</h2>
                <p className="mt-1 text-xs text-[#A1A1AA] line-clamp-2">{exp.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#292929] space-y-2">
                {res ? (
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                    <div>
                      <span className="text-[10px] text-[#71717A] block">Macro F1</span>
                      <strong className="text-[#FFD600]">{((res.macro_f1 ?? 0) * 100).toFixed(1)}%</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#71717A] block">State Acc</span>
                      <strong className="text-[#22C55E]">{((res.final_state_accuracy ?? 0) * 100).toFixed(1)}%</strong>
                    </div>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#71717A]">Not evaluated yet</p>
                )}

                <div className="flex gap-1.5">
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => setSelectedExp(exp)}>
                    Inspect
                  </Button>
                  <Button size="sm" variant="primary" loading={runningId === exp.id} onClick={() => handleRunEval(exp)}>
                    <Play className="h-3 w-3" /> Run
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Comparison Chart + Selected Details */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <h2 className="text-base font-semibold">Model Comparison (%)</h2>
          <p className="text-xs text-[#A1A1AA]">Populated only from configurations you have evaluated.</p>
          <div className="mt-4 h-72">
            {comparisonData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-[#A1A1AA]">
                <FlaskConical className="h-7 w-7 text-[#FFD600]" />
                <p className="mt-2">No models evaluated yet. Click "Run" on any configuration above.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonData}>
                  <CartesianGrid stroke="#222222" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#A1A1AA" fontSize={11} />
                  <YAxis stroke="#A1A1AA" fontSize={11} domain={[0, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: '#141414', borderColor: '#292929', borderRadius: 10 }} />
                  <Legend />
                  <Bar dataKey="SpeechActF1" fill="#FFD600" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="MatchingF1" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="StateAccuracy" fill="#22C55E" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">{selectedExp?.name || 'Select Experiment'}</h2>
              <p className="font-mono text-xs text-[#A1A1AA]">{selectedExp?.dataset_split}</p>
            </div>
            {selectedExp?.latest_result?.is_illustrative_demo && (
              <span className="rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-mono text-[10px] text-[#F59E0B]">
                Illustrative Demo Data
              </span>
            )}
          </div>

          {!selectedExp?.latest_result ? (
            <div className="rounded-xl border border-[#292929] bg-[#111111] p-6 text-center text-sm text-[#A1A1AA]">
              Status: <strong className="text-[#F5F5F5]">Not evaluated</strong>. Click Run to compute precision, recall,
              macro F1, confusion matrix, and error analysis.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                {[
                  ['Precision', selectedExp.latest_result.precision_macro],
                  ['Recall', selectedExp.latest_result.recall_macro],
                  ['Macro F1', selectedExp.latest_result.macro_f1],
                  ['Entity F1', selectedExp.latest_result.entity_extraction_f1],
                  ['Match F1', selectedExp.latest_result.commitment_matching_f1],
                  ['State F1', selectedExp.latest_result.state_change_f1],
                  ['Final Acc', selectedExp.latest_result.final_state_accuracy],
                  ['Speech F1', selectedExp.latest_result.speech_act_f1],
                ].map(([label, val]) => (
                  <div key={String(label)} className="rounded-lg border border-[#292929] bg-[#111111] p-2.5">
                    <span className="text-[10px] text-[#71717A] block">{label}</span>
                    <strong className="text-sm text-[#FFD600]">{val != null ? `${(Number(val) * 100).toFixed(1)}%` : 'N/A'}</strong>
                  </div>
                ))}
              </div>

              {selectedExp.latest_result.confusion_matrix && (
                <div>
                  <p className="font-mono text-[11px] uppercase text-[#A1A1AA] mb-2">Confusion Matrix</p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-center font-mono text-[11px] border border-[#292929]">
                      <thead className="bg-[#111111]">
                        <tr>
                          <th className="p-1.5 border border-[#292929] text-left">True \ Pred</th>
                          {selectedExp.latest_result.confusion_matrix.labels.map((l) => (
                            <th key={l} className="p-1.5 border border-[#292929] truncate max-w-[90px]">{l}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {selectedExp.latest_result.confusion_matrix.matrix.map((row, ri) => (
                          <tr key={ri}>
                            <th className="p-1.5 border border-[#292929] text-left bg-[#111111]">
                              {selectedExp.latest_result!.confusion_matrix!.labels[ri]}
                            </th>
                            {row.map((val, ci) => (
                              <td
                                key={ci}
                                className={`p-1.5 border border-[#292929] ${
                                  ri === ci && val > 0 ? 'bg-[#FFD600]/20 text-[#FFD600] font-bold' : ''
                                }`}
                              >
                                {val}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              <div>
                <p className="font-mono text-[11px] uppercase text-[#A1A1AA] mb-1.5">Error Analysis</p>
                {selectedExp.latest_result.error_analysis.length === 0 ? (
                  <p className="text-xs text-[#22C55E]">Zero misclassifications on benchmark split.</p>
                ) : (
                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                    {selectedExp.latest_result.error_analysis.map((err, i) => (
                      <div key={i} className="rounded-lg border border-[#292929] bg-[#111111] p-2 text-xs">
                        <p className="text-[#F5F5F5]">"{err.text}"</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#A1A1AA]">
                          Expected: <span className="text-[#22C55E]">{err.expected}</span> · Predicted:{' '}
                          <span className="text-[#EF4444]">{err.predicted}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Test Conversation Sandbox */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Evaluation Sandbox — Test Any Multilingual Conversation</h2>
            <p className="text-xs text-[#A1A1AA]">Run non-persisted inference to inspect predictions and confidence behavior.</p>
          </div>
          <Button size="sm" variant="primary" onClick={handleRunTestConv}>Run Test Inference</Button>
        </div>
        <textarea
          aria-label="Test conversation input"
          rows={4}
          value={testInput}
          onChange={(e) => setTestInput(e.target.value)}
          className="w-full rounded-xl border border-[#292929] bg-[#111111] p-3 font-mono text-xs text-[#F5F5F5]"
        />
        {testOutput && (
          <div className="grid gap-3 md:grid-cols-3">
            {testOutput.message_analyses.map((m) => (
              <div key={m.message_id} className="rounded-xl border border-[#292929] bg-[#111111] p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <strong className="text-[#FFD600]">{m.speech_act}</strong>
                  <span className="font-mono">{Math.round(m.classification_confidence * 100)}%</span>
                </div>
                <p className="text-[#F5F5F5]">"{m.original_text}"</p>
                <p className="font-mono text-[10px] text-[#A1A1AA]">Change: {m.change_type}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ModalDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create & Run Model Experiment">
        <form onSubmit={handleCreateCustom} className="space-y-4">
          <div>
            <label htmlFor="exp-name" className="block text-xs text-[#A1A1AA] mb-1">Experiment Name</label>
            <input id="exp-name" required autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Proposed Hinglish v1.2 Run" className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]" />
          </div>
          <div>
            <label htmlFor="exp-cfg" className="block text-xs text-[#A1A1AA] mb-1">Configuration</label>
            <select id="exp-cfg" value={newConfig} onChange={(e) => setNewConfig(e.target.value as ModelExperiment['config_key'])} className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3 py-2 text-sm text-[#F5F5F5]">
              <option value="baseline_a">Baseline A: TF-IDF + Logistic Regression</option>
              <option value="baseline_b">Baseline B: Normalized Cosine Matching</option>
              <option value="proposed">Proposed Model (Speech-Act + Matching + State Tracking)</option>
              <option value="ablation_a">Ablation A: Without Speech-Act Classifier</option>
              <option value="ablation_b">Ablation B: Without Conversational History</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Run & Save</Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
