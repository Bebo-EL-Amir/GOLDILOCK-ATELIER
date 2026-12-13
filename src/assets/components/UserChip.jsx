import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { normalizeEmail } from '../../services/socialApi';

const userPath = (email) =>
  `/user/${encodeURIComponent(normalizeEmail(email))}`;

/** Clickable author badge: avatar + name → opens that user's profile. */
export default function UserChip({
  email,
  name,
  avatar,
  label,
  className = '',
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);

  const display = label || name || (email || '').split('@')[0] || 'Unknown';
  const src =
    avatar ||
    (email
      ? `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(email)}`
      : '');

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        if (email) navigate(userPath(email));
      }}
      title={email ? `View ${display}'s profile · ${email}` : 'Unknown user'}
      className={`flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/75 py-0.5 pl-0.5 pr-2 text-left text-[11px] font-medium text-slate-100 backdrop-blur-sm transition hover:border-amber-400/50 hover:bg-slate-900/90 ${className}`}
     >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-400/20 text-[10px] font-bold text-amber-200">
        {src && !failed ? (
          <img
            src={src}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setFailed(true)}
          />
        ) : (
          display.charAt(0).toUpperCase()
        )}
      </span>
      <span className="truncate">{display}</span>
    </button>
  );
}
