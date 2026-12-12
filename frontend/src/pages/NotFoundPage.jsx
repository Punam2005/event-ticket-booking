import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <EmptyState
      title="This page doesn't exist"
      action={
        <Link to="/" className="rounded-full bg-ink px-6 py-3 font-semibold text-white hover:bg-ink-soft">
          Go to events
        </Link>
      }
    >
      The link may be old, or the address has a typo.
    </EmptyState>
  );
}
