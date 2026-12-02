import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOrg } from '../context/OrgContext';

export default function ProtectedRoute({ children }) {
  const { user, loading: authLoading } = useAuth();
  const { needsOnboarding, loading: orgLoading } = useOrg();

  if (authLoading || orgLoading) {
    return <div className="flex h-screen items-center justify-center text-ink-muted">Yuklanmoqda...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;
  return children;
}
