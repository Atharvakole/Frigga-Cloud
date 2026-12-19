import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, RefreshCw } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function MonitorDetailsPage() {
  const { id } = useParams();
  const [monitor, setMonitor] = useState(null);
  const [history, setHistory] = useState({ results: [], pagination: {} });
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [appliedRange, setAppliedRange] = useState({ from: '', to: '' });

  const load = useCallback(async () => {
    const params = { status, page, limit: 20 };
    if (appliedRange.from) params.from = new Date(`${appliedRange.from}T00:00:00`).toISOString();
    if (appliedRange.to) params.to = new Date(`${appliedRange.to}T23:59:59.999`).toISOString();
    const [monitorResponse, historyResponse] = await Promise.all([
      api.get(`/monitors/${id}`),
      api.get(`/monitors/${id}/history`, { params })
    ]);
    return { monitor: monitorResponse.data.data, history: historyResponse.data.data };
  }, [id, status, page, appliedRange]);

  const refresh = useCallback(async () => {
    const data = await load();
    setMonitor(data.monitor);
    setHistory(data.history);
  }, [load]);

  useEffect(() => {
    let active = true;
    load()
      .then((data) => {
        if (active) {
          setMonitor(data.monitor);
          setHistory(data.history);
        }
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || 'Unable to load monitor');
      });
    return () => { active = false; };
  }, [load]);

  const check = async () => {
    try { await api.post(`/monitors/${id}/check`); toast.success('Health check completed'); await refresh(); }
    catch (error) { toast.error(error.response?.data?.message || 'Health check failed'); }
  };

  if (!monitor) return <div className="text-slate-500">Loading monitor...</div>;
  return (
    <div>
      <Link to="/monitors" className="flex items-center gap-2 text-sm text-slate-500 mb-5"><ArrowLeft size={16}/> Back to monitors</Link>
      <div className="flex flex-wrap gap-3 justify-between items-start">
        <div><div className="flex items-center gap-3"><h1 className="text-2xl font-bold">{monitor.name}</h1><StatusBadge status={monitor.currentStatus}/></div><p className="mt-1 text-sm text-slate-500 break-all">{monitor.method} · {monitor.url}</p></div>
        <div className="flex gap-2"><Link to={`/monitors/${id}/edit`} className="flex items-center gap-2 border border-slate-300 rounded-lg px-3 py-2.5 text-sm font-semibold bg-white"><Edit size={16}/> Edit</Link><button onClick={check} className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white"><RefreshCw size={16}/> Check now</button></div>
      </div>
      <div className="mt-6 grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-xs text-slate-500">Latest response</p><p className="mt-2 text-2xl font-bold">{monitor.latestResponseTime ?? 0} ms</p></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-xs text-slate-500">Expected status</p><p className="mt-2 text-2xl font-bold">{monitor.expectedStatusCode}</p></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-xs text-slate-500">Check interval</p><p className="mt-2 text-2xl font-bold">{monitor.monitoringIntervalMinutes || 5} min</p></div>
        <div className="bg-white border border-slate-200 rounded-xl p-5"><p className="text-xs text-slate-500">Last checked</p><p className="mt-2 text-sm font-bold">{monitor.lastCheckedAt ? new Date(monitor.lastCheckedAt).toLocaleString() : 'Never'}</p></div>
      </div>
      <div className="mt-5 bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="font-bold mb-4">Response-time history</h2>
        <div className="h-64">{history.results.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={[...history.results].reverse()}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="checkedAt" tickFormatter={(value) => new Date(value).toLocaleDateString()} tick={{fontSize:11}}/><YAxis tick={{fontSize:11}}/><Tooltip/><Area type="monotone" dataKey="responseTime" stroke="#2563eb" fill="#dbeafe"/></AreaChart></ResponsiveContainer> : <div className="h-full grid place-items-center text-sm text-slate-400">No history available</div>}</div>
      </div>
      <div className="mt-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="font-bold">Monitoring history</h2>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm"><option value="">All statuses</option><option>HEALTHY</option><option>DEGRADED</option><option>DOWN</option></select>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="text-xs font-medium text-slate-600">From<input type="date" value={dateRange.from} onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm"/></label>
            <label className="text-xs font-medium text-slate-600">To<input type="date" value={dateRange.to} onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm"/></label>
            <button onClick={() => { setAppliedRange(dateRange); setPage(1); }} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Apply dates</button>
            <button onClick={() => { const empty = { from: '', to: '' }; setDateRange(empty); setAppliedRange(empty); setPage(1); }} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Clear</button>
          </div>
        </div>
        {history.results.length ? <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="text-left px-5 py-3">Status</th><th className="text-left px-5 py-3">HTTP</th><th className="text-left px-5 py-3">Response</th><th className="text-left px-5 py-3">Checked</th></tr></thead><tbody className="divide-y divide-slate-100">{history.results.map((item) => <tr key={item._id}><td className="px-5 py-3"><StatusBadge status={item.status}/></td><td className="px-5 py-3">{item.httpStatusCode || '-'}</td><td className="px-5 py-3">{item.responseTime} ms</td><td className="px-5 py-3 text-slate-500">{new Date(item.checkedAt).toLocaleString()}</td></tr>)}</tbody></table></div> : <div className="p-10 text-center text-sm text-slate-400">No results match this filter</div>}
        {history.pagination?.pages > 1 && <div className="p-4 border-t border-slate-200 flex justify-end gap-2"><button disabled={page === 1} onClick={() => setPage(page - 1)} className="border rounded px-3 py-1.5 disabled:opacity-40">Previous</button><button disabled={page === history.pagination.pages} onClick={() => setPage(page + 1)} className="border rounded px-3 py-1.5 disabled:opacity-40">Next</button></div>}
      </div>
    </div>
  );
}
