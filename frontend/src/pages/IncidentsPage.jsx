import { useEffect, useState } from 'react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function IncidentsPage() {
  const [incidents, setIncidents] = useState([]);
  const [status, setStatus] = useState('');
  useEffect(() => {
    api.get('/incidents', { params: { status } }).then(({ data }) => setIncidents(data.data));
  }, [status]);
  return (
    <div>
      <div className="flex justify-between mb-6"><div><p className="text-sm text-slate-500">Reliability</p><h1 className="text-2xl font-bold">Incidents</h1></div><select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 border border-slate-300 rounded-lg px-3 text-sm bg-white"><option value="">All incidents</option><option>OPEN</option><option>RESOLVED</option></select></div>
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {incidents.length ? <div className="divide-y divide-slate-100">{incidents.map((incident) => (
          <div key={incident._id} className="p-5 flex items-start gap-4"><div className={`w-2 h-12 rounded-full ${incident.status === 'OPEN' ? 'bg-red-500' : 'bg-emerald-500'}`}/><div className="flex-1"><div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">{incident.title}</h2><StatusBadge status={incident.status}/></div><p className="mt-1 text-sm text-slate-500">{incident.description}</p><p className="mt-2 text-xs text-slate-400">{new Date(incident.startedAt).toLocaleString()} · {incident.monitorId?.name}</p></div></div>
        ))}</div> : <div className="p-12 text-center"><p className="font-semibold text-slate-700">No incidents found</p><p className="mt-1 text-sm text-slate-500">Your monitored APIs are not reporting any matching incidents.</p></div>}
      </div>
    </div>
  );
}
