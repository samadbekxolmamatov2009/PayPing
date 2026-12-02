import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import AuthLayout from './AuthLayout';
import { Input } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    const { error } = await sendPasswordReset(email);
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setSent(true);
  }

  return (
    <AuthLayout title="Parolni tiklash" subtitle="Emailingizga havola yuboramiz">
      {sent ? (
        <p className="text-sm text-ink dark:text-ink-dark">
          Agar <strong>{email}</strong> ro'yxatdan o'tgan bo'lsa, parolni tiklash havolasi yuborildi.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Yuborilmoqda...' : 'Havola yuborish'}
          </Button>
        </form>
      )}
      <p className="mt-4 text-center text-sm text-ink-muted">
        <Link to="/login" className="font-medium text-accent hover:underline">
          Kirishga qaytish
        </Link>
      </p>
    </AuthLayout>
  );
}
