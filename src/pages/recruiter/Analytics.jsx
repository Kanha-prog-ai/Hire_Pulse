import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import api, { errMsg } from '../../api/axios';
import FunnelChart from '../../components/FunnelChart';

const Card = ({ title, children }) => (
  <div className="bg-white rounded-xl shadow p-5">
    <h2 className="font-bold text-slate-800 mb-3">{title}</h2>
    {children}
  </div>
);

export default function Analytics() {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('all');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/jobs/mine').then((r) => setJobs(r.data.jobs)).catch(() => {});
  }, []);

  useEffect(() => {
    setError('');
    const url = jobId === 'all' ? '/analytics/overview' : `/analytics/job/${jobId}`;
    api.get(url).then((r) => setData(r.data)).catch((err) => setError(errMsg(err)));
  }, [jobId]);

  return (
    <div className="max-w-5xl mx-auto mt-8 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold text-slate-800">Hiring analytics</h1>
        <select className="border border-slate-300 rounded px-2 py-1.5" value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="all">All my jobs</option>
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-xl shadow p-4"><p className="text-xs text-slate-500">Total applicants</p><p className="text-2xl font-bold">{data.total}</p></div>
            <div className="bg-white rounded-xl shadow p-4"><p className="text-xs text-slate-500">Rejected</p><p className="text-2xl font-bold">{data.rejected}</p></div>
            {data.avgScore !== undefined && (
              <div className="bg-white rounded-xl shadow p-4"><p className="text-xs text-slate-500">Average match score</p><p className="text-2xl font-bold">{data.avgScore}%</p></div>
            )}
          </div>

          <Card title="Hiring funnel (candidates who reached each stage)">
            <FunnelChart data={data.funnel} />
          </Card>

          {data.scoreBuckets && (
            <div className="grid md:grid-cols-2 gap-4">
              <Card title="Match score distribution">
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.scoreBuckets} margin={{ left: -10 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="bucket" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card title="Most common missing required skills">
                {data.topMissingSkills.length === 0 ? (
                  <p className="text-sm text-slate-500">No missing skills yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.topMissingSkills.map((s) => (
                      <li key={s.skill} className="flex justify-between text-sm">
                        <span className="px-2 py-0.5 rounded bg-red-100 text-red-800">{s.skill}</span>
                        <span className="text-slate-600">{s.count} candidates</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}

          {data.jobs && (
            <Card title="Applicants per job">
              <table className="w-full text-sm text-left">
                <thead className="text-slate-500"><tr><th className="py-1">Job</th><th>Status</th><th>Applicants</th><th>Avg score</th></tr></thead>
                <tbody>
                  {data.jobs.map((j) => (
                    <tr key={j.id} className="border-t border-slate-100">
                      <td className="py-2">{j.title}</td><td>{j.status}</td><td>{j.applicants}</td><td>{j.avgScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </>
      )}
    </div>
  );
}