import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Profile from './pages/student/Profile';
import Jobs from './pages/student/Jobs';
import MyApplications from './pages/student/MyApplications';
import PostJob from './pages/recruiter/PostJob';
import Candidates from './pages/recruiter/Candidates';
import Analytics from './pages/recruiter/Analytics';

const student = (el) => <ProtectedRoute roles={['STUDENT']}>{el}</ProtectedRoute>;
const recruiter = (el) => <ProtectedRoute roles={['RECRUITER', 'ADMIN']}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="px-4 pb-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/student/profile" element={student(<Profile />)} />
          <Route path="/student/jobs" element={student(<Jobs />)} />
          <Route path="/student/applications" element={student(<MyApplications />)} />

          <Route path="/recruiter/post-job" element={recruiter(<PostJob />)} />
          <Route path="/recruiter/candidates" element={recruiter(<Candidates />)} />
          <Route path="/recruiter/analytics" element={recruiter(<Analytics />)} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}