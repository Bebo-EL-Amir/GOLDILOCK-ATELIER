import { useNavigate } from 'react-router-dom';
import { normalizeEmail } from '../../services/socialApi';

const userPath = (email) =>
  `/user/${encodeURIComponent(normalizeEmail(email))}`;

/** Clickable author name → opens that user's profile. */
export default function UserChip({ email, name, label, className = '' }) {
  const navigate = useNavigate();
  const display = label || name || (email || '').split('@')[0] || 'Unknown';

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        if (email) navigate(userPath(email));
      }}
      title={email ? `View ${display}'s profile · ${email}` : 'Unknown user'}
      className={`inline-flex max-w-full items-center text-left ${className}`}
    >
      <span className="truncate">{display}</span>
    </button>
  );
}
