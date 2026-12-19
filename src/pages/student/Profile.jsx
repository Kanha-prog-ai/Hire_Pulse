import { useEffect, useState } from 'react';
import api, { errMsg } from '../../api/axios';

const input = 'w-full border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300';

const Step = ({ n, done, title }) => (
  <div className="flex items-center gap-3 mb-4">
    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold text-white ${done ? 'bg-green-500' : 'bg-indigo-600'}`}>
      {done ? '✓' : n}
    </span>
    <h2 className="text-lg font-bold text-slate-800">{title}</h2>
  </div>
);

export default function Profile() {
  const [form, setForm] = useState({ cgpa: '', branch: '', graduationYear: '', skills: '' });
  const [exists, setExists] = useState(false);
  const [file, setFile] = useState(null);
  const [parsed, setParsed] = useState(null);
  const [drag, setDrag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);
  const [upMsg, setUpMsg] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/students/profile');
      const p = data.profile;
      setForm({ cgpa: p.cgpa, branch: p.branch, graduationYear: p.graduation_year, skills: p.skills.join(', ') });
      setExists(true);
    } catch (err) {
      if (err.response?.status !== 404) setSaveMsg({ type: 'error', text: errMsg(err) });
    }
  };

  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setSaveMsg(null);
    setSaving(true);
    try {
      const skills = form.skills.split(',').map((s) => s.trim()).filter(Boolean);
      await api.put('/students/profile', {
        cgpa: form.cgpa,
        branch: form.branch,
        graduationYear: form.graduationYear,
        skills: exists ? skills : skills.length ? skills : undefined,
      });
      setExists(true);
      setSaveMsg({ type: 'ok', text: 'Details saved. Now upload your resume in Step 2.' });
      load();
    } catch (err) {
      setSaveMsg({ type: 'error', text: errMsg(err) });
    } finally {
      setSaving(false);
    }
  };

  const pick = (f) => {
    setUpMsg(null);
    if (f && f.type !== 'application/pdf') {
      setFile(null);
      setUpMsg({ type: 'error', text: 'Only PDF files are allowed. Save your CV as a PDF and try again.' });
      return;
    }
    setFile(f || null);
  };

  const upload = async () => {
    setUpMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      const { data } = await api.post('/students/resume', fd);
      setParsed(data);
      setFile(null);
      setUpMsg({ type: 'ok', text: `Resume parsed. ${data.detectedSkills.length} skills found and added to your profile.` });
      load();
    } catch (err) {
      setUpMsg({ type: 'error', text: errMsg(err) });
    } finally {
      setUploading(false);
    }
  };

  const Msg = ({ m }) =>
    m && (
      <p className={`mt-3 text-sm p-2 rounded ${m.type === 'ok' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'}`}>
        {m.text}
      </p>
    );

  return (
    <div className="max-w-2xl mx-auto mt-8 space-y-6">
      {/* STEP 1 */}
      <form onSubmit={save} className="bg-white rounded-xl shadow p-6">
        <Step n={1} done={exists} title="Enter your details" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="text-sm text-slate-600">
            CGPA (0 to 10)
            <input required type="number" step="0.01" min="0" max="10" placeholder="7.33" className={input} value={form.cgpa} onChange={set('cgpa')} />
          </label>
          <label className="text-sm text-slate-600">
            Branch
            <input required placeholder="CSE" className={input} value={form.branch} onChange={set('branch')} />
          </label>
          <label className="text-sm text-slate-600">
            Graduation year
            <input required type="number" placeholder="2027" className={input} value={form.graduationYear} onChange={set('graduationYear')} />
          </label>
        </div>
        <label className="block text-sm text-slate-600 mt-3">
          Skills (comma separated, optional)
          <textarea rows={2} className={input} placeholder="React, Node.js, MySQL" value={form.skills} onChange={set('skills')} />
        </label>
        <button disabled={saving} className="mt-4 bg-indigo-600 text-white rounded px-5 py-2 hover:bg-indigo-700 disabled:opacity-60">
          {saving ? 'Saving...' : exists ? 'Update details' : 'Save details'}
        </button>
        <Msg m={saveMsg} />
      </form>

      {/* STEP 2 */}
      <div className="bg-white rounded-xl shadow p-6">
        <Step n={2} done={Boolean(parsed)} title="Upload your resume (PDF)" />

        {!exists && (
          <p className="mb-3 text-sm bg-amber-50 text-amber-800 p-2 rounded">
            Save your details in Step 1 first, then you can upload.
          </p>
        )}

        <label
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
          className={`block border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition
            ${drag ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'}
            ${!exists ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <input type="file" accept="application/pdf" className="hidden" onChange={(e) => pick(e.target.files[0])} />
          {file ? (
            <>
              <p className="font-medium text-slate-800">📄 {file.name}</p>
              <p className="text-xs text-slate-500 mt-1">{(file.size / 1024).toFixed(0)} KB. Click again to choose a different file.</p>
            </>
          ) : (
            <>
              <p className="font-medium text-slate-700">Click here or drag and drop your PDF</p>
              <p className="text-xs text-slate-500 mt-1">PDF only, maximum 5 MB</p>
            </>
          )}
        </label>

        <button
          onClick={upload}
          disabled={!file || !exists || uploading}
          className="mt-4 bg-slate-800 text-white rounded px-5 py-2 hover:bg-slate-900 disabled:opacity-40"
        >
          {uploading ? 'Reading resume...' : 'Upload and detect skills'}
        </button>
        {!file && exists && <p className="mt-2 text-xs text-slate-500">The button works once a PDF is selected.</p>}
        <Msg m={upMsg} />

        {parsed && (
          <div className="mt-4">
            <p className="text-sm font-medium text-slate-700 mb-2">Skills found in your resume:</p>
            <div className="flex flex-wrap gap-1">
              {parsed.detectedSkills.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded text-xs bg-indigo-50 text-indigo-700">{s}</span>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">Now go to the Jobs page to see your match score.</p>
          </div>
        )}
      </div>
    </div>
  );
}