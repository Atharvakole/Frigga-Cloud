import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock3, Plus, Zap } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/dashboard/stats'), api.get('/dashboard/activity')])
      .then(([statsResponse, activityResponse]) => {
        setStats(statsResponse.data.data);
        setActivity(activityResponse.data.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const cards = stats ? [
    { label: 'Total monitors', value: stats.total, icon: Activity, color: 'text-blue-600 bg-blue-50' },
    { label: 'Healthy', value: stats.healthy, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Degraded', value: stats.degraded, icon: Zap, color: 'text-amber-600 bg-amber-50' },
    { label: 'Down', value: stats.down, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
    { label: 'Not checked', value: stats.unknown, icon: Clock3, color: 'text-slate-600 bg-slate-100' }
  ] : [];

  if (loading) return <div className="text-slate-500">Loading dashboard...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-7">
        <div><p className="text-sm text-slate-500">Overview</p><h1 className="text-2xl font-bold text-slate-900">Dashboard</h1></div>
        <Link to="/monitors/new" className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={18} /> Add monitor</Link>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {cards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className={`w-10 h-10 rounded-lg grid place-items-center ${color}`}><Icon size={20} /></div>
            <p className="mt-5 text-3xl font-bold text-slate-900">{value}</p>
            <p className="mt-1 text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mt-5">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between">
            <div><h2 className="font-bold text-slate-900">Response time</h2><p className="text-sm text-slate-500">Recent health checks</p></div>
            <div className="text-right"><p className="text-xl font-bold text-slate-900">{stats?.averageResponseTime == null ? 'N/A' : `${stats.averageResponseTime} ms`}</p><p className="text-xs text-slate-500">Average</p></div>
          </div>
          <div className="h-64 mt-5">
            {activity.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[...activity].reverse().map((item, index) => ({ name: index + 1, response: item.responseTime }))}>
                  <defs><linearGradient id="colorResponse" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.25}/><stop offset="95%" stopColor="#2563eb" stopOpacity={0}/></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" hide /><YAxis tick={{ fontSize: 12 }} /><Tooltip />
                  <Area type="monotone" dataKey="response" stroke="#2563eb" fill="url(#colorResponse)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : <div className="h-full grid place-items-center text-sm text-slate-400">No monitoring data yet</div>}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h2 className="font-bold text-slate-900">Availability</h2>
          <div className="mt-8 text-center">
            <div className="w-40 h-40 mx-auto rounded-full grid place-items-center" style={{ background: `conic-gradient(#2563eb ${stats?.availability || 0}%, #e2e8f0 0)` }}>
            <div className="w-32 h-32 rounded-full bg-white grid place-items-center"><div><p className="text-3xl font-bold">{stats?.availability == null ? 'N/A' : `${stats.availability}%`}</p><p className="text-xs text-slate-500">Overall</p></div></div>
            </div>
          </div>
          <div className="mt-7 flex justify-between text-sm"><span className="text-slate-500">Open incidents</span><span className="font-bold text-slate-900">{stats?.openIncidents || 0}</span></div>
        </div>
      </div>

      <div className="mt-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center"><div><h2 className="font-bold">Recent activity</h2><p className="text-xs text-slate-500">Latest health-check results</p></div><Link to="/monitors" className="text-sm font-semibold text-blue-600 flex items-center gap-1">View all <ArrowRight size={15}/></Link></div>
        {activity.length ? <div className="divide-y divide-slate-100">{activity.slice(0, 6).map((item) => (
          <div key={item._id} className="px-5 py-4 flex items-center gap-4">
            <div className="w-9 h-9 rounded-lg bg-slate-100 grid place-items-center"><Clock3 size={17} className="text-slate-500"/></div>
            <div className="flex-1 min-w-0"><p className="font-semibold text-sm truncate">{item.monitorId?.name || 'Monitor'}</p><p className="text-xs text-slate-500 truncate">{item.httpStatusCode ? `HTTP ${item.httpStatusCode}` : 'Connection failed'} · {item.responseTime} ms</p></div>
            <StatusBadge status={item.status}/>
          </div>
        ))}</div> : <div className="p-10 text-center text-sm text-slate-400">No health checks recorded</div>}
      </div>
    </div>
  );
}
