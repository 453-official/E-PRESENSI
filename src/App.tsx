import { useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useDisplaySettings, useEffectiveOrientation } from './lib/displayMode';
import { AdminLayout } from './components/AdminLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { TeacherLayout } from './components/TeacherLayout';
import { LoadingState } from './components/ui';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { SchoolSettingsProvider } from './hooks/useSchoolSettings';
import { supabaseConfig } from './lib/env';
import { LoginPage } from './pages/LoginPage';
import { SetupPage } from './pages/SetupPage';
import { AcademicYearsPage } from './pages/admin/AcademicYearsPage';
import { ActivitiesPage } from './pages/admin/ActivitiesPage';
import { AcademicPage } from './pages/admin/AcademicPage';
import { AdminProfilePage } from './pages/admin/AdminProfilePage';
import { CheckInPage } from './pages/admin/CheckInPage';
import { CheckOutPage } from './pages/admin/CheckOutPage';
import { ClassesPage } from './pages/admin/ClassesPage';
import { DashboardPage } from './pages/admin/DashboardPage';
import { QrCodesPage } from './pages/admin/QrCodesPage';
import { CertificatesPage } from './pages/admin/CertificatesPage';
import { DesignStudioPage } from './pages/admin/DesignStudioPage';
import { StudioLayout } from './pages/admin/StudioLayout';
import { ExamsPage } from './pages/admin/ExamsPage';
import { RecapPage } from './pages/admin/RecapPage';
import { SettingsPage } from './pages/admin/SettingsPage';
import { StudentsPage } from './pages/admin/StudentsPage';
import { TeachersPage } from './pages/admin/TeachersPage';
import { HistoryPage } from './pages/teacher/HistoryPage';
import { HomePage } from './pages/teacher/HomePage';
import { ProfilePage } from './pages/teacher/ProfilePage';
import { ScannerPage } from './pages/teacher/ScannerPage';
import { SyncPage } from './pages/teacher/SyncPage';

/** Bingkai mode orientasi: vertikal dipusatkan seperti bingkai HP, horizontal diputar penuh di layar potret. */
function OrientationFrame({ children }: { children: ReactNode }) {
  const [settings] = useDisplaySettings();
  const effective = useEffectiveOrientation();
  const [naturalLandscape, setNaturalLandscape] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= window.innerHeight
  );

  useEffect(() => {
    const onResize = () => setNaturalLandscape(window.innerWidth >= window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (settings.orientation === 'auto' || effective === (naturalLandscape ? 'landscape' : 'portrait')) {
    return <>{children}</>;
  }
  if (settings.orientation === 'portrait') {
    return (
      <div className="flex min-h-dvh justify-center bg-brand-950">
        <div className="w-full shadow-2xl" style={{ maxWidth: 'calc(100dvh * 9 / 16)' }}>
          {children}
        </div>
      </div>
    );
  }
  return (
    <div className="fixed inset-0 overflow-hidden bg-brand-950">
      <div
        className="overflow-y-auto"
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: '100dvh',
          height: '100dvw',
          transform: 'translate(-50%, -50%) rotate(-90deg)'
        }}
      >
        {children}
      </div>
    </div>
  );
}

function RootRedirect() {
  const { profile, loading } = useAuth();
  if (loading) return <LoadingState label="Menyiapkan aplikasi…" />;
  if (!profile) {
    // Pertahankan query SSO callback (code/state) saat dialihkan ke login.
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return <Navigate to={`/login${search}`} replace />;
  }
  return <Navigate to={profile.role === 'administrator' ? '/admin' : '/teacher'} replace />;
}

export default function App() {
  if (!supabaseConfig.configured) return <SetupPage />;

  return (
    <AuthProvider>
      <SchoolSettingsProvider>
        <OrientationFrame>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute roles={['administrator']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="teachers" element={<TeachersPage />} />
                <Route path="classes" element={<ClassesPage />} />
                <Route path="academic-years" element={<AcademicYearsPage />} />
                <Route path="academic" element={<AcademicPage />} />
                <Route path="studio" element={<StudioLayout />}>
                  <Route index element={<Navigate to="kartu" replace />} />
                  <Route path="kartu" element={<QrCodesPage />} />
                  <Route path="sertifikat" element={<CertificatesPage />} />
                  <Route path="pustaka" element={<DesignStudioPage />} />
                </Route>
                <Route path="qr-codes" element={<Navigate to="/admin/studio/kartu" replace />} />
                <Route path="certificates" element={<Navigate to="/admin/studio/sertifikat" replace />} />
                <Route path="design-studio" element={<Navigate to="/admin/studio/pustaka" replace />} />
                <Route path="exams" element={<ExamsPage />} />
                <Route path="activities" element={<ActivitiesPage />} />
                <Route path="check-in" element={<CheckInPage />} />
                <Route path="check-out" element={<CheckOutPage />} />
                <Route path="recap" element={<RecapPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<AdminProfilePage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute roles={['teacher']} />}>
              <Route path="/teacher" element={<TeacherLayout />}>
                <Route index element={<HomePage />} />
                <Route path="scanner" element={<ScannerPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="sync" element={<SyncPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </OrientationFrame>
      </SchoolSettingsProvider>
    </AuthProvider>
  );
}
