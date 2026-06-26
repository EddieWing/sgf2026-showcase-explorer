import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <p className="text-5xl font-extrabold tracking-tight">404</p>
      <p className="mt-2 text-muted">That page isn’t in the lineup.</p>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
      >
        Back to Overview
      </Link>
    </div>
  );
}
