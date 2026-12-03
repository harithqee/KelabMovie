import { useRef, useState, type ChangeEvent } from 'react';
import { useCurrentUser } from '../../hooks/useCurrent';
import { imageFileToAvatar } from '../../lib/image';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { Avatar } from '../Avatar';
import { Button } from '../Button';
import { SpinnerIcon } from '../Icons';

/** Big profile photo with "Change photo" (file picker) and "Remove photo". */
export function AvatarEditor() {
  const user = useCurrentUser();
  const setAvatar = useStore((s) => s.setAvatar);
  const showToast = useUI((s) => s.showToast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      setAvatar(await imageFileToAvatar(file));
      showToast('Profile photo updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t use that photo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="relative">
        <Avatar name={user.name} src={user.avatar} size="xl" />
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-surface-base/70" aria-hidden>
            <SpinnerIcon />
          </span>
        )}
      </div>
      <div className="flex flex-col items-start gap-3">
        <input ref={inputRef} id="avatar-file" type="file" accept="image/*" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="secondary" icon={null} loading={busy} onClick={() => inputRef.current?.click()}>
            {user.avatar ? 'Change photo' : 'Add photo'}
          </Button>
          {user.avatar && (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setAvatar(null);
                showToast('Profile photo removed');
              }}
            >
              Remove photo
            </Button>
          )}
        </div>
        <p className="text-sm text-text-secondary">JPG, PNG or WebP. It’s cropped to a square.</p>
        {error && (
          <p role="alert" className="text-sm font-bold">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
