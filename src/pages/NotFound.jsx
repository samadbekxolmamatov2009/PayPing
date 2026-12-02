import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-2xl font-semibold text-ink dark:text-ink-dark">404</p>
      <p className="text-ink-muted">Sahifa topilmadi</p>
      <Link to="/" className="text-accent hover:underline">
        Bosh sahifaga qaytish
      </Link>
    </div>
  );
}
