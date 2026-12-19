import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/axios';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'STUDENT' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 bg-white rounded-xl shadow p-8">
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Create account</h1>
      {error && <p className="mb-4 text-sm text-red-600 bg-red-50 p-2 rounded">{error}</p>}
      <form onSubmit={onSubmit} className="space-y-4">
        <input
          required placeholder="Full name"
          className="w-full border border-slate-300 rounded px-3 py-2"
          value={form.name} onChange={set('name')}
        />
        <input
          type="email" required placeholder="Email"
          className="w-full border border-slate-300 rounded px-3 py-2"
          value={form.email} onChange={set('email')}
        />
        <input
          type="password" required minLength={8} placeholder="Password (min 8 characters)"
          className="w-full border border-slate-300 rounded px-3 py-2"
          value={form.password} onChange={set('password')}
        />
        <select
          className="w-full border border-slate-300 rounded px-3 py-2"
          value={form.role} onChange={set('role')}
        >
          <option value="STUDENT">I am a Student</option>
          <option value="RECRUITER">I am a Recruiter</option>
        </select>
        <button
          disabled={loading}
          className="w-full bg-indigo-600 text-white rounded py-2 hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? 'Creating...' : 'Register'}
        </button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        Already registered? <Link to="/login" className="text-indigo-600">Login</Link>
      </p>
    </div>
  );
}