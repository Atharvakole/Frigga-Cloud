import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, RefreshCw, Search, Trash2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function MonitorsPage() {
  const [monitors, setMonitors] = useState([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const load = async () => {
    try {
      const { data } = await api.get('/monitors', { params: { search: appliedSearch, status } });
      setMonitors(data.data);
    } catch (error) { toast.error(error.response?.data?.message || 'Unable to load monitors'); }
  };

  useEffect(() => {
    let active = true;
    api.get('/monitors', { params: { search: appliedSearch, status } })
      .then(({ data }) => { if (active) setMonitors(data.data); })
      .catch((error) => { if (active) toast.error(error.response?.data?.message || 'Unable to load monitors'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [appliedSearch, status]);

  const check = async (id) => {
    try {
      await api.post(`/monitors/${id}/check`);
      toast.success('Health check completed');
      load();
    } catch (error) { toast.error(error.response?.data?.message || 'Health check failed'); }
  };

  const remove = async (monitor) => {
    if (!window.confirm(`Delete "${monitor.name}" and all of its history?`)) return;
    try { await api.delete(`/monitors/${monitor._id}`); toast.success('Monitor deleted'); load(); }
    catch (error) { toast.error(error.response?.data?.message || 'Unable to delete monitor'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><p className="text-sm text-slate-500">Infrastructure</p><h1 className="text-2xl font-bold">Monitors</h1></div>
        <Link to="/monitors/new" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={18}/> Add monitor</Link>
      </div>
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1"><Search size={17} className="absolute left-3 top-3 text-slate-400"/><input value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setAppliedSearch(search)} placeholder="Search monitors..." className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2.5 text-sm"/></div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm"><option value="">All statuses</option><option>HEALTHY</option><option>DEGRADED</option><option>DOWN</option></select>
        </div>
        {loading ? <div className="p-10 text-center text-slate-400">Loading monitors...</div> : monitors.length ? (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="text-left px-5 py-3 font-medium">Monitor</th><th className="text-left px-5 py-3 font-medium">Status</th><th className="text-left px-5 py-3 font-medium">Response</th><th className="text-left px-5 py-3 font-medium">Last checked</th><th className="px-5 py-3"></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{monitors.map((monitor) => (
              <tr key={monitor._id} className="hover:bg-slate-50"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{monitor.name}</p><p className="text-xs text-slate-500 truncate max-w-xs">{monitor.method} · {monitor.url}</p></td><td className="px-5 py-4"><StatusBadge status={monitor.currentStatus}/></td><td className="px-5 py-4">{monitor.latestResponseTime ? `${monitor.latestResponseTime} ms` : 'Not checked'}</td><td className="px-5 py-4 text-slate-500">{monitor.lastCheckedAt ? new Date(monitor.lastCheckedAt).toLocaleString() : 'Never'}</td><td className="px-5 py-4"><div className="flex justify-end gap-1"><button title="View" onClick={() => navigate(`/monitors/${monitor._id}`)} className="p-2 rounded hover:bg-slate-100"><Eye size={16}/></button><button title="Check now" onClick={() => check(monitor._id)} className="p-2 rounded hover:bg-slate-100"><RefreshCw size={16}/></button><button title="Delete" onClick={() => remove(monitor)} className="p-2 rounded text-red-500 hover:bg-red-50"><Trash2 size={16}/></button></div></td></tr>
            ))}</tbody></table></div>
        ) : <div className="p-12 text-center"><p className="font-semibold text-slate-700">No monitors found</p><p className="mt-1 text-sm text-slate-500">Register an API to begin monitoring it.</p></div>}
      </div>
    </div>
  );
}
