import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider }    from './AuthContext';
import ProtectedRoute      from './components/ProtectedRoute';
import Navbar              from './components/Navbar';
import Home                from './pages/Home';
import Projects            from './pages/Projects';
import Security            from './pages/Security';
import Build               from './pages/Build';
import ProjectDetail       from './pages/ProjectDetail';
import Skills              from './pages/Skills';
import ExperiencePage      from './pages/Experience';
import Contact             from './pages/Contact';
import Links               from './pages/Links';
import Login               from './pages/Login';
import Dashboard           from './dashboard/Dashboard';
import ProjectsManager     from './dashboard/ProjectsManager';
import SkillsManager       from './dashboard/SkillsManager';
import ExperienceManager   from './dashboard/ExperienceManager';
import MessagesInbox       from './dashboard/MessagesInbox';
import ProfileEditor       from './dashboard/ProfileEditor';
import Footer from './components/Footer';
import CourtBackdrop from './components/CourtBackdrop';
import { ApiStatusProvider, ApiStatusBanner } from './components/ApiStatus';


/** Public pages sit on the court backdrop; the dashboard and login stay plain. */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bp-shell">
      <CourtBackdrop />
      {children}
    </div>
  );
}

function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell>
      <a href="#main" className="bp-skip-link">Skip to content</a>
      <Navbar />
      <ApiStatusBanner />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer />
    </Shell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ApiStatusProvider>
      <BrowserRouter>
        <Routes>
          {/* public */}
          <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
          <Route path="/security" element={<PublicLayout><Security /></PublicLayout>} />
          <Route path="/build" element={<PublicLayout><Build /></PublicLayout>} />
          <Route path="/projects" element={<PublicLayout><Projects /></PublicLayout>} />
          <Route path="/projects/:id" element={<PublicLayout><ProjectDetail /></PublicLayout>} />
          <Route path="/skills" element={<PublicLayout><Skills /></PublicLayout>} />
          <Route path="/experience" element={<PublicLayout><ExperiencePage /></PublicLayout>} />
          <Route path="/contact" element={<PublicLayout><Contact /></PublicLayout>} />
          {/* link-in-bio page for social profiles: standalone, no navbar or footer */}
          <Route path="/links" element={<Shell><Links /></Shell>} />
          {/* auth */}
          <Route path="/login" element={<Login />} />
          {/* dashboard — protected */}
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/dashboard/projects" element={<ProtectedRoute><ProjectsManager /></ProtectedRoute>} />
          <Route path="/dashboard/skills" element={<ProtectedRoute><SkillsManager /></ProtectedRoute>} />
          <Route path="/dashboard/experience" element={<ProtectedRoute><ExperienceManager /></ProtectedRoute>} />
          <Route path="/dashboard/messages" element={<ProtectedRoute><MessagesInbox /></ProtectedRoute>} />
          <Route path="/dashboard/profile" element={<ProtectedRoute><ProfileEditor /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
      </ApiStatusProvider>
    </AuthProvider>
  );
}