import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import SkillGapCard from '../../components/SkillGapCard';

const badge = {
  APPLIED: 'bg-slate-100 text-slate-700',
  SHORTLISTED: 'bg-blue-100 text-blue-700',
  INTERVIEW: 'bg-amber-100 text-amber-700',
  OFFERED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};

const asObj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);

export default function MyApplications() {
  const [apps, setApps] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/applications/mine')
      .then((r) => setApps(r.data.applications))
      .catch((err) => setError(errMsg(err)));
  }, []);

  return (
    <div className="max-w-3xl mx-auto mt-8 space-y-4">
      <h1 className="text-xl font-bold text-slate-800">My applications</h1>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {apps.length === 0 && !error && <p className="text-slate-500">You have not applied to any job yet.</p>}

      {apps.map((a) => {
        const missing = asObj(a.missing_skills) || {};
        return (
          <div key={a.id} className="bg-white rounded-xl shadow p-5">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-bold text-slate-800">{a.title}</h2>
                <p className="text-sm text-slate-500">
                  {a.company} | Applied {new Date(a.applied_at).toLocaleDateString()}
                </p>
              </div>
              <span className={`text-xs px-3 py-1 rounded ${badge[a.status]}`}>{a.status}</span>
            </div>
            <SkillGapCard
              score={a.match_score}
              matched={asObj(a.matched_skills) || []}
              missingRequired={missing.required}
              missingOptional={missing.optional}
            />
          </div>
        );
      })}
    </div>
  );
}