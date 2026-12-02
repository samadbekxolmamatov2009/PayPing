import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import AuthLayout from './AuthLayout';
import { Input } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function Signup() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await signUp(form.email, form.password, form.fullName);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (!data?.session) {
      toast.success(
        "Hisobingiz yaratildi! Davom etish uchun emailingizga yuborilgan tasdiqlash havolasini bosing, so'ng tizimga kiring."
      );
      navigate('/login');
      return;
    }
    toast.success("Ro'yxatdan o'tish muvaffaqiyatli! Endi biznesingizni sozlaymiz.");
    navigate('/onboarding');
  }

  return (
    <AuthLayout title="Ro'yxatdan o'tish" subtitle="Bir necha daqiqada boshlang">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="To'liq ism"
          required
          value={form.fullName}
          onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
        />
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
          minLength={6}
          required
          value={form.password}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Yaratilmoqda...' : "Ro'yxatdan o'tish"}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-ink-muted">
        Hisobingiz bormi?{' '}
        <Link to="/login" className="font-medium text-accent hover:underline">
          Kiring
        </Link>
      </p>
    </AuthLayout>
  );
}
