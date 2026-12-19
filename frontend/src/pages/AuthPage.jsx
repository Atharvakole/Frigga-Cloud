import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Activity } from 'lucide-react';
import { useAuth } from '../context/useAuth';

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventEvent?.();
    event.preventDefault();
    if (!isLogin && !form.name.trim()) return toast.error('Name is required');
    if (!form.email.includes('@')) return toast.error('Enter a valid email');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
      toast.success(isLogin ? 'Welcome back' : 'Account created');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to continue');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#101827] grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3 font-bold text-xl"><Activity className="text-blue-400" /> APIWatch</div>
        <div className="max-w-lg">
          <p className="text-blue-400 font-semibold mb-4">Monitoring that stays ahead</p>
          <h1 className="text-5xl font-bold leading-tight">Know when your APIs need attention.</h1>
          <p className="mt-6 text-slate-300 text-lg">Track availability, response time, failures and recovery in one workspace.</p>
        </div>
        <p className="text-sm text-slate-500">APIWatch Monitoring Platform</p>
      </div>
      <div className="bg-white flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-md">
          <h2 className="text-3xl font-bold text-slate-900">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
          <p className="mt-2 text-slate-500">{isLogin ? 'Sign in to manage your monitors.' : 'Start monitoring your APIs today.'}</p>
          <div className="mt-8 space-y-5">
            {!isLogin && (
              <label className="block text-sm font-semibold text-slate-700">Full name
                <input className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </label>
            )}
            <label className="block text-sm font-semibold text-slate-700">Email address
              <input type="email" className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold text-slate-700">Password
              <input type="password" className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </label>
          </div>
          <button disabled={loading} className="mt-7 w-full rounded-lg bg-blue-600 py-3.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? 'Please wait...' : isLogin ? 'Sign in' : 'Create account'}
          </button>
          <p className="mt-6 text-center text-sm text-slate-500">
            {isLogin ? 'New to APIWatch?' : 'Already have an account?'}{' '}
            <Link className="font-semibold text-blue-600" to={isLogin ? '/register' : '/login'}>{isLogin ? 'Create account' : 'Sign in'}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
