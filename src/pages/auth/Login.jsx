import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import AuthLayout from './AuthLayout';
import { Input } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(form.email, form.password);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate('/');
  }

  return (
    <AuthLayout title="Hisobga kirish" subtitle="Moliyangizni nazorat qilishni davom ettiring">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Email"
          type="email"
          required
          value={form.email}
          onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        />
        <Input
          label="Parol"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
        <div className="text-right">
          <Link to="/forgot-password" className="text-xs text-accent hover:underline">
            Parolni unutdingizmi?
          </Link>
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Kirilmoqda...' : 'Kirish'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-ink-muted">
        Hisobingiz yo'qmi?{' '}
        <Link to="/signup" className="font-medium text-accent hover:underline">
          Ro'yxatdan o'ting
        </Link>
      </p>
    </AuthLayout>
  );
}
