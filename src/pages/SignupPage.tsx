import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useWorkspace } from '@/context/WorkspaceContext';
import { Logo } from '@/components/ui/Logo';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function SignupPage() {
  const { signup } = useAuth();
  const { pushToast } = useWorkspace();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(fullName, email, password);
      pushToast({ title: 'Account created', description: 'Welcome to PromiseTrace AI!', variant: 'success' });
      navigate('/workspace');
    } catch (err: any) {
      setError(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] bg-grid-pattern flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/"><Logo /></Link>
        </div>

        <Card>
          <h1 className="text-2xl font-bold text-[#F5F5F5]">Create your PromiseTrace account</h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Set up your multilingual commitment intelligence workspace.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Priya Nair"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FFD600]"
              />
            </div>
            <div>
              <label htmlFor="signup-email" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Work Email
              </label>
              <input
                id="signup-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@company.com"
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FFD600]"
              />
            </div>
            <div>
              <label htmlFor="signup-password" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                Password (minimum 6 characters)
              </label>
              <input
                id="signup-password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-[#292929] bg-[#111111] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FFD600]"
              />
            </div>

            <Button type="submit" variant="primary" className="w-full" loading={loading}>
              Create account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#A1A1AA]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#FFD600] hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
