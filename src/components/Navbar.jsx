import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="text-xl font-bold text-indigo-600">HirePulse</Link>

        <div className="flex items-center gap-4 text-sm">
          {user?.role === 'STUDENT' && (
            <>
              <Link to="/student/profile" className="text-slate-600 hover:text-indigo-600">Profile</Link>
              <Link to="/student/jobs" className="text-slate-600 hover:text-indigo-600">Jobs</Link>
              <Link to="/student/applications" className="text-slate-600 hover:text-indigo-600">My Applications</Link>
            </>
          )}
          {(user?.role === 'RECRUITER' || user?.role === 'ADMIN') && (
            <>
              <Link to="/recruiter/post-job" className="text-slate-600 hover:text-indigo-600">Post Job</Link>
              <Link to="/recruiter/candidates" className="text-slate-600 hover:text-indigo-600">Candidates</Link>
              <Link to="/recruiter/analytics" className="text-slate-600 hover:text-indigo-600">Analytics</Link>
            </>
          )}
          {user ? (
            <>
              <span className="text-slate-500">{user.name} ({user.role})</span>
              <button onClick={onLogout} className="px-3 py-1 rounded bg-slate-100 hover:bg-slate-200">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-slate-600 hover:text-indigo-600">Login</Link>
              <Link to="/register" className="px-3 py-1 rounded bg-indigo-600 text-white hover:bg-indigo-700">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}