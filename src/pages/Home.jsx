import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';

  return (
    <div className="max-w-3xl mx-auto mt-16 text-center">
      <h1 className="text-4xl font-bold text-slate-800">Welcome to HirePulse</h1>
      <p className="mt-3 text-slate-600">
        Placement tracking with resume-to-job matching and transparent skill-gap reports.
      </p>
      <div className="mt-8">
        {!user && (
          <Link to="/register" className="px-5 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700">
            Get started
          </Link>
        )}
        {user && (
          <Link
            to={isStudent ? '/student/jobs' : '/recruiter/candidates'}
            className="px-5 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {isStudent ? 'Browse jobs' : 'View candidates'}
          </Link>
        )}
      </div>
    </div>
  );
}