import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../../api/axios';

const input = 'w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300';
const list = (text) => text.split(',').map((s) => s.trim()).filter(Boolean);

export default function PostJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', company: '', description: '', location: 'Remote', jobType: 'FULL_TIME',
    minCgpa: '0', minExperience: '0', required: '', optional: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const skills = [
      ...list(form.required).map((name) => ({ name, isRequired: true })),
      ...list(form.optional).map((name) => ({ name, isRequired: false })),
    ];
    if (skills.length === 0) {
      setError('Add at least one required skill.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/jobs', {
        title: form.title,
        company: form.company,
        description: form.description,
        location: form.location,
        jobType: form.jobType,
        minCgpa: form.minCgpa,
        minExperience: form.minExperience,
        skills,
      });
      navigate('/recruiter/candidates');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="max-w-2xl mx-auto mt-8 bg-white rounded-xl shadow p-6 space-y-4">
      <h1 className="text-xl font-bold text-slate-800">Post a job</h1>
      {error && <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm text-slate-600">Job title
          <input required className={input} placeholder="Full Stack Developer" value={form.title} onChange={set('title')} />
        </label>
        <label className="text-sm text-slate-600">Company
          <input required className={input} placeholder="Acme Tech" value={form.company} onChange={set('company')} />
        </label>
      </div>

      <label className="block text-sm text-slate-600">Description (at least 20 characters)
        <textarea required rows={4} className={input} value={form.description} onChange={set('description')} />
      </label>

      <div className="grid sm:grid-cols-4 gap-3">
        <label className="text-sm text-slate-600">Location
          <input className={input} value={form.location} onChange={set('location')} />
        </label>
        <label className="text-sm text-slate-600">Job type
          <select className={input} value={form.jobType} onChange={set('jobType')}>
            <option value="FULL_TIME">Full time</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="CONTRACT">Contract</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">Min CGPA
          <input type="number" step="0.01" min="0" max="10" className={input} value={form.minCgpa} onChange={set('minCgpa')} />
        </label>
        <label className="text-sm text-slate-600">Min experience (years)
          <input type="number" step="0.5" min="0" className={input} value={form.minExperience} onChange={set('minExperience')} />
        </label>
      </div>

      <label className="block text-sm text-slate-600">Required skills (comma separated)
        <input className={input} placeholder="React, Node.js, MySQL, JWT" value={form.required} onChange={set('required')} />
      </label>
      <label className="block text-sm text-slate-600">Nice-to-have skills (comma separated, optional)
        <input className={input} placeholder="Docker, AWS" value={form.optional} onChange={set('optional')} />
      </label>

      <button disabled={busy} className="bg-indigo-600 text-white rounded px-5 py-2 hover:bg-indigo-700 disabled:opacity-60">
        {busy ? 'Posting...' : 'Post job'}
      </button>
    </form>
  );
}