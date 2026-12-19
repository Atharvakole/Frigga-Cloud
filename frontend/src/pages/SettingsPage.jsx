import { useAuth } from '../context/useAuth';

export default function SettingsPage() {
  const { user } = useAuth();
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-bold">Account</h2>
        <p className="mt-1 text-sm text-slate-500">Basic profile information for this workspace.</p>
        <div className="mt-6 grid sm:grid-cols-2 gap-5">
          <label className="text-sm font-semibold text-slate-700">Name<input readOnly value={user?.name || ''} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 bg-slate-50"/></label>
          <label className="text-sm font-semibold text-slate-700">Email<input readOnly value={user?.email || ''} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 bg-slate-50"/></label>
        </div>
        <div className="mt-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-bold">Email alerts</h2>
          <p className="mt-2 text-sm text-slate-500">Monitor alert preferences are configured on each monitor. To deliver email notifications, the server operator must configure SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, and optionally SMTP_FROM in the backend environment.</p>
          <p className="mt-2 text-sm text-slate-500">The server sends email when an incident opens and when the monitor recovers. Without SMTP configuration, in-app incident tracking continues to work.</p>
        </div>
      </div>
    </div>
  );
}
