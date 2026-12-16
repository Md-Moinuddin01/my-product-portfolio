import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Logo } from '@/components/ui/Logo';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function LoginPage() {
  const { login, loginDemo } = useAuth();
  const { pushToast } = useWorkspace();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('arjun@promisetrace.ai');
  const [password, setPassword] = useState('promisetrace-demo');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      pushToast({ title: 'Welcome back', description: 'Signed in to PromiseTrace AI.', variant: 'success' });
      navigate(redirectTo, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    await loginDemo();
    pushToast({ title: 'Demo Workspace Active', description: 'Loaded synthetic multilingual demo workspace.', variant: 'info' });
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#080808] bg-grid-pattern flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/"><Logo /></Link>
        </div>

        <Card>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Sign in to PromiseTrace AI</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Track multilingual team commitments and drift history.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FFD600]"
              />
            </div>
            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FFD600]"
              />
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="mt-4 pt-4 border-t border-[#292929]">
            <Button type="button" variant="secondary" className="w-full" onClick={handleDemo} loading={loading}>
              <Sparkles className="h-4 w-4 text-[#FFD600]" aria-hidden="true" />
              Continue with Demo Workspace
            </Button>
          </div>

          <p className="mt-5 text-center text-xs text-[#A1A1AA]">
            New to PromiseTrace AI?{' '}
            <Link to="/signup" className="font-medium text-[#FFD600] hover:underline">
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
