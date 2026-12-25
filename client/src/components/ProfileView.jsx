import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Icon } from './icons';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './ui/status-badge';
import IdVerification from './IdVerification';
import PinUpgrade from './PinUpgrade';
import ProfileEdit from './ProfileEdit';

// FEAT-069: one profile layout for Betters and Boardmen — who you are at the
// top, account facts as a list, help last. `children` adds role-specific
// rows (e.g. a Boardman's approval and location).
export default function ProfileView({ ns, children, links = [], editLocation = false }) {
  const { t } = useTranslation(ns);
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const editButton = useRef(null);
  // Focus goes back to the Edit button when the form closes, so keyboard
  // and screen-reader users don't lose their place.
  const closeEdit = (didSave) => {
    setEditing(false);
    setSaved(didSave);
    requestAnimationFrame(() => editButton.current?.focus());
  };
  // FEAT-081: every role with a profile can download or delete its data.
  const allLinks = [...links, { to: '/account/data', label: t('yourData.link', { ns: 'common' }) }];
  const initials = (user?.fullName || '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <>
      <div className="mb-4 flex items-center gap-4">
        <span aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full bg-ink font-display text-2xl font-extrabold text-lime">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="m-0 truncate text-2xl font-extrabold">{user?.fullName}</h2>
          <p className="m-0 text-sm text-muted tabular-nums">{user?.phone}</p>
        </div>
        {!editing && (
          <button
            ref={editButton}
            type="button"
            onClick={() => { setSaved(false); setEditing(true); }}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-[1.5px] border-ink px-3 text-sm font-bold text-ink hover:bg-ink/5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <Icon name="edit" size={16} />
            {t('profileEdit.edit', { ns: 'common' })}
          </button>
        )}
      </div>
      {saved && <div className="success-banner" role="status">{t('profileEdit.saved', { ns: 'common' })}</div>}
      {editing && <ProfileEdit withLocation={editLocation} onClose={closeEdit} />}
      <dl className="m-0 mb-3 rounded-[20px] bg-surface px-4 py-1">
        <div className="flex items-center justify-between gap-3 border-b border-line py-3">
          <dt className="text-sm text-muted">{t('profile.fullName')}</dt>
          <dd className="m-0 text-right text-sm font-semibold">{user?.fullName}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-line py-3">
          <dt className="text-sm text-muted">{t('profile.phoneNumber')}</dt>
          <dd className="m-0 text-right text-sm font-semibold tabular-nums">{user?.phone}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-sm text-muted">{t('profile.accountStatus')}</dt>
          <dd className="m-0"><StatusBadge kind="user" status={user?.status} /></dd>
        </div>
        {children}
      </dl>
      <PinUpgrade />
      <IdVerification />
      {allLinks.length > 0 && (
        <nav aria-label={t('profile.moreLabel', { ns: 'common' })} className="mb-3 rounded-[20px] bg-surface px-4">
          {allLinks.map(({ to, label }) => (
            <Link key={to} to={to} className="flex min-h-12 items-center justify-between gap-3 border-b border-line text-sm font-semibold text-ink no-underline last:border-b-0">
              {label}
              <Icon name="next" size={18} />
            </Link>
          ))}
        </nav>
      )}
      <section className="rounded-[20px] bg-ink p-4 text-on-ink">
        <h2 className="mb-1 mt-0 text-[17px] font-bold">{t('profile.needHelp')}</h2>
        <p className="m-0 text-sm leading-normal text-on-ink-muted">{t('profile.helpText')}</p>
      </section>
    </>
  );
}
