import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';

const input = 'border border-slate-300 rounded px-2 py-1.5 text-sm w-full';
const STATUSES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'REJECTED'];
const badge = {
  APPLIED: 'bg-slate-100 text-slate-700',
  SHORTLISTED: 'bg-blue-100 text-blue-700',
  INTERVIEW: 'bg-amber-100 text-amber-700',
  OFFERED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};
const empty = { minCgpa: '', branch: '', skills: '', minScore: '', status: '', sort: 'score' };

// Send only the filters that are filled in
const clean = (f) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));

export default function Candidates() {
  const [jobs, setJobs] = useState([]);
  const [jobId, setJobId] = useState('');
  const [filters, setFilters] = useState(empty);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('SHORTLISTED');
  const [msg, setMsg] = useState(null);

  const fetchRows = async (id, f) => {
    if (!id) return;
    try {
      const { data } = await api.get(`/applications/job/${id}`, { params: clean(f) });
      setRows(data.candidates);
      setSelected([]);
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  useEffect(() => {
    api.get('/jobs/mine')
      .then((r) => {
        setJobs(r.data.jobs);
        if (r.data.jobs[0]) {
          setJobId(String(r.data.jobs[0].id));
          fetchRows(r.data.jobs[0].id, empty);
        }
      })
      .catch((err) => setMsg({ type: 'error', text: errMsg(err) }));
  }, []);

  const changeJob = (id) => {
    setJobId(id);
    fetchRows(id, filters);
  };

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const reset = () => {
    setFilters(empty);
    fetchRows(jobId, empty);
  };

  const toggle = (id) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const toggleAll = () =>
    setSelected(selected.length === rows.length ? [] : rows.map((r) => r.id));

  const applyBulk = async () => {
    setMsg(null);
    try {
      const { data } = await api.patch('/applications/bulk-status', {
        applicationIds: selected,
        status: bulkStatus,
      });
      const skipped = data.skipped.length
        ? ` ${data.skipped.length} skipped: ${data.skipped.map((s) => `#${s.id} (${s.reason})`).join(', ')}`
        : '';
      setMsg({ type: data.updatedCount ? 'ok' : 'error', text: `${data.updatedCount} updated.${skipped}` });
      fetchRows(jobId, filters);
    } catch (err) {
      setMsg({ type: 'error', text: errMsg(err) });
    }
  };

  const exportCsv = async () => {
    setMsg(null);
    try {
      const res = await api.get(`/applications/job/${jobId}/export`, {
        params: clean(filters),
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `job-${jobId}-candidates.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setMsg({ type: 'error', text: 'Could not export the CSV file.' });
    }
  };

  if (jobs.length === 0) {
    return (
      <div className="max-w-3xl mx-auto mt-8 bg-white rounded-xl shadow p-6 text-slate-600">
        {msg ? msg.text : 'You have not posted any job yet. Use "Post Job" to create one.'}
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto mt-8 space-y-4">
      <div className="bg-white rounded-xl shadow p-4">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <h1 className="text-xl font-bold text-slate-800">Candidates</h1>
          <select className="border border-slate-300 rounded px-2 py-1.5" value={jobId} onChange={(e) => changeJob(e.target.value)}>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title} ({j.applicants} applicants)</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          <input type="number" step="0.1" placeholder="Min CGPA" className={input} value={filters.minCgpa} onChange={setF('minCgpa')} />
          <input placeholder="Branch (CSE)" className={input} value={filters.branch} onChange={setF('branch')} />
          <input placeholder="Skills: React,Node.js" className={input} value={filters.skills} onChange={setF('skills')} />
          <input type="number" placeholder="Min score" className={input} value={filters.minScore} onChange={setF('minScore')} />
          <select className={input} value={filters.status} onChange={setF('status')}>
            <option value="">Any status</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select className={input} value={filters.sort} onChange={setF('sort')}>
            <option value="score">Sort: match score</option>
            <option value="cgpa">Sort: CGPA</option>
            <option value="recent">Sort: most recent</option>
          </select>
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={() => fetchRows(jobId, filters)} className="bg-indigo-600 text-white rounded px-4 py-1.5 text-sm hover:bg-indigo-700">Apply filters</button>
          <button onClick={reset} className="bg-slate-100 rounded px-4 py-1.5 text-sm hover:bg-slate-200">Reset</button>
          <button onClick={exportCsv} className="ml-auto bg-slate-800 text-white rounded px-4 py-1.5 text-sm hover:bg-slate-900">
            Export CSV {filters.status ? '' : '(shortlisted)'}
          </button>
        </div>
      </div>

      {msg && (
        <p className={`text-sm p-2 rounded ${msg.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>{msg.text}</p>
      )}

      {selected.length > 0 && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 flex items-center gap-3 text-sm">
          <span>{selected.length} selected. Move to:</span>
          <select className="border border-slate-300 rounded px-2 py-1" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
            {STATUSES.filter((s) => s !== 'APPLIED').map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={applyBulk} className="bg-indigo-600 text-white rounded px-4 py-1 hover:bg-indigo-700">Update</button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-3"><input type="checkbox" checked={rows.length > 0 && selected.length === rows.length} onChange={toggleAll} /></th>
              <th className="p-3">Candidate</th>
              <th className="p-3">Branch</th>
              <th className="p-3">CGPA</th>
              <th className="p-3">Match</th>
              <th className="p-3">Missing required</th>
              <th className="p-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="p-6 text-center text-slate-500">No candidates match these filters.</td></tr>
            )}
            {rows.map((r) => {
              const missing = (typeof r.missing_skills === 'string' ? JSON.parse(r.missing_skills) : r.missing_skills)?.required || [];
              return (
                <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="p-3"><input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} /></td>
                  <td className="p-3">
                    <p className="font-medium text-slate-800">{r.name}</p>
                    <p className="text-xs text-slate-500">{r.email}</p>
                  </td>
                  <td className="p-3">{r.branch}</td>
                  <td className="p-3">{r.cgpa}</td>
                  <td className="p-3 font-semibold">{r.match_score}%</td>
                  <td className="p-3">
                    {missing.length === 0 ? <span className="text-slate-400">None</span> : (
                      <div className="flex flex-wrap gap-1">
                        {missing.map((s) => <span key={s} className="px-2 py-0.5 rounded text-xs bg-red-100 text-red-800">{s}</span>)}
                      </div>
                    )}
                  </td>
                  <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${badge[r.status]}`}>{r.status}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}