import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';
import SkillGapCard from '../../components/SkillGapCard';

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState(null);

  const load = async (search = '') => {
    try {
      const { data } = await api.get('/jobs', { params: search ? { q: search } : {} });
      setJobs(data.jobs);
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const apply = async (id) => {
    setMsg(null);
    try {
      const { data } = await api.post(`/jobs/${id}/apply`);
      setMsg({ type: 'ok', text: `Applied. Your match score: ${data.matchScore}%` });
      load(q);
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-8">
      <div className="flex gap-2 mb-4">
        <input
          className="flex-1 border border-slate-300 rounded px-3 py-2"
          placeholder="Search jobs..." value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(q)}
        />
        <button onClick={() => load(q)} className="bg-indigo-600 text-white rounded px-4">Search</button>
      </div>

      {msg && (
        <p className={`text-sm p-2 rounded mb-4 ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
          {msg.text}
        </p>
      )}

      {jobs.length === 0 && <p className="text-slate-500">No open jobs found.</p>}

      <div className="space-y-4">
        {jobs.map((j) => (
          <div key={j.id} className="bg-white rounded-xl shadow p-5">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-slate-800">{j.title}</h2>
                <p className="text-sm text-slate-500">
                  {j.company} | {j.location} | Min CGPA {j.min_cgpa}
                </p>
              </div>
              {j.applied ? (
                <span className="text-sm text-green-700 bg-green-50 px-3 py-1 rounded">Applied</span>
              ) : (
                <button
                  onClick={() => apply(j.id)}
                  disabled={j.match && !j.match.eligible}
                  className="bg-indigo-600 text-white rounded px-4 py-1 hover:bg-indigo-700 disabled:opacity-50"
                >
                  Apply
                </button>
              )}
            </div>
            <p className="text-sm text-slate-600 mt-2">{j.description}</p>
            {j.match && !j.match.eligible && (
              <p className="text-sm text-red-600 mt-2">{j.match.reasons.join('. ')}</p>
            )}
            {j.match ? (
              <SkillGapCard
                score={j.match.score}
                matched={j.skills.filter((s) => !j.match.missingRequired.includes(s.name) && !j.match.missingOptional.includes(s.name)).map((s) => s.name)}
                missingRequired={j.match.missingRequired}
                missingOptional={j.match.missingOptional}
              />
            ) : (
              <p className="text-xs text-slate-400 mt-2">Create your profile to see your match score.</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}