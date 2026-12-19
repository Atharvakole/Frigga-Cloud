import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import api from '../services/api';

export default function MonitorFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(Boolean(id));
  const [form, setForm] = useState({
    name: '', url: '', method: 'GET', expectedStatusCode: 200, description: '',
    slowResponseThreshold: 3000, monitoringIntervalMinutes: 5, emailAlertsEnabled: true, isActive: true
  });

  useEffect(() => {
    if (!id) return;
    api.get(`/monitors/${id}`).then(({ data }) => setForm({
      name: data.data.name, url: data.data.url, method: data.data.method,
      expectedStatusCode: data.data.expectedStatusCode, description: data.data.description,
      slowResponseThreshold: data.data.slowResponseThreshold,
      monitoringIntervalMinutes: data.data.monitoringIntervalMinutes || 5,
      emailAlertsEnabled: data.data.emailAlertsEnabled !== false,
      isActive: data.data.isActive
    })).catch((error) => toast.error(error.response?.data?.message || 'Unable to load monitor'))
      .finally(() => setLoading(false));
  }, [id]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error('API name is required');
    try {
      new URL(form.url);
      if (!['http:', 'https:'].includes(new URL(form.url).protocol)) throw new Error();
    } catch { return toast.error('Enter a valid HTTP or HTTPS URL'); }
    setLoading(true);
    try {
      if (id) await api.put(`/monitors/${id}`, form);
      else await api.post('/monitors', form);
      toast.success(id ? 'Monitor updated' : 'Monitor registered');
      navigate('/monitors');
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to save monitor'); }
    finally { setLoading(false); }
  };

  if (loading) return <div className="text-slate-500">Loading monitor...</div>;
  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-slate-500 mb-5"><ArrowLeft size={16}/> Back</button>
      <h1 className="text-2xl font-bold">{id ? 'Edit monitor' : 'Register API'}</h1>
      <p className="mt-1 text-sm text-slate-500">Configure an endpoint and expected behavior.</p>
      <form onSubmit={submit} className="mt-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-5">
          <label className="text-sm font-semibold text-slate-700">API name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Production API"/></label>
          <label className="text-sm font-semibold text-slate-700">HTTP method<select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"><option>GET</option><option>HEAD</option></select></label>
        </div>
        <label className="block text-sm font-semibold text-slate-700">Endpoint URL<input required type="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="https://api.example.com/health"/></label>
        <div className="grid sm:grid-cols-2 gap-5">
          <label className="text-sm font-semibold text-slate-700">Expected status code<input type="number" min="100" max="599" value={form.expectedStatusCode} onChange={(e) => setForm({ ...form, expectedStatusCode: Number(e.target.value) })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"/></label>
          <label className="text-sm font-semibold text-slate-700">Slow response threshold (ms)<input type="number" min="100" value={form.slowResponseThreshold} onChange={(e) => setForm({ ...form, slowResponseThreshold: Number(e.target.value) })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5"/></label>
        </div>
        <label className="block text-sm font-semibold text-slate-700">Monitoring interval
          <select value={form.monitoringIntervalMinutes} onChange={(e) => setForm({ ...form, monitoringIntervalMinutes: Number(e.target.value) })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5">
            <option value="1">Every minute</option><option value="5">Every 5 minutes</option><option value="15">Every 15 minutes</option><option value="30">Every 30 minutes</option><option value="60">Every hour</option><option value="120">Every 2 hours</option><option value="360">Every 6 hours</option><option value="720">Every 12 hours</option><option value="1440">Every 24 hours</option>
          </select>
        </label>
        <label className="block text-sm font-semibold text-slate-700">Description<textarea rows="3" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Optional notes"/></label>
        <label className="flex items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })}/> Active monitor</label>
        <div className="rounded-lg bg-blue-50 p-4">
          <label className="flex items-center gap-3 text-sm font-semibold text-slate-800"><input type="checkbox" checked={form.emailAlertsEnabled} onChange={(e) => setForm({ ...form, emailAlertsEnabled: e.target.checked })}/> Email me when this monitor has an incident or recovers</label>
          <p className="mt-1 ml-6 text-xs text-slate-600">Email delivery requires SMTP settings in the backend environment.</p>
        </div>
        <div className="flex justify-end gap-3 pt-2"><button type="button" onClick={() => navigate('/monitors')} className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold">Cancel</button><button disabled={loading} className="px-4 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold">{loading ? 'Saving...' : id ? 'Save changes' : 'Register API'}</button></div>
      </form>
    </div>
  );
}
