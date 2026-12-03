import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { wait } from '../../hooks/useCurrent';
import { imageFileToAvatar } from '../../lib/image';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import type { Group } from '../../types';
import { Button } from '../Button';
import { CameraIcon, SpinnerIcon, XIcon } from '../Icons';
import { Modal } from '../Modal';
import { GroupPhoto } from './GroupPhoto';

const MAX_DESCRIPTION = 140;

const inputClass =
  'mt-2 w-full rounded-sm border border-text-secondary bg-surface-base px-5 py-3 text-sm text-text-primary placeholder:text-text-secondary hover:border-text-primary aria-[invalid=true]:border-accent';

/**
 * Admin-only editor for a group's photo, name and description, with a confirmed delete at the bottom.
 * Changes are kept in the form until "Save changes", so Cancel throws them away.
 */
export function EditGroupModal({ group, open, onClose }: { group: Group; open: boolean; onClose: () => void }) {
  const updateGroup = useStore((s) => s.updateGroup);
  const deleteGroup = useStore((s) => s.deleteGroup);
  const showToast = useUI((s) => s.showToast);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');
  const [photo, setPhoto] = useState(group.photo);
  const [nameError, setNameError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Start from the saved details each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setName(group.name);
    setDescription(group.description ?? '');
    setPhoto(group.photo);
    setNameError('');
    setPhotoError('');
    setConfirmDelete(false);
    setDeleteError('');
  }, [open, group]);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    setPhotoError('');
    setProcessing(true);
    try {
      setPhoto(await imageFileToAvatar(file, 400));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Couldn’t use that photo.');
    } finally {
      setProcessing(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setNameError('The group needs a name.');
    setSaving(true);
    await wait();
    const ok = updateGroup(group.id, { name, description, photo: photo ?? null });
    setSaving(false);
    if (!ok) return showToast('Only the group admin can change these details.');
    showToast('Group details saved');
    onClose();
  };

  const onDelete = async () => {
    setDeleting(true);
    setDeleteError('');
    let ok = false;
    try {
      ok = await deleteGroup(group.id);
    } catch (err) {
      console.error('[groups] delete failed', err);
      setDeleting(false);
      const code = (err as { code?: string }).code;
      return setDeleteError(
        code === 'permission-denied'
          ? "Firebase didn't allow the delete. Make sure the latest security rules are deployed (npx firebase deploy --only firestore)."
          : "Couldn't delete the group. Check your connection and try again.",
      );
    }
    setDeleting(false);
    if (!ok) return setDeleteError('Only the group admin can delete it.');
    showToast(`Deleted ${group.name}`);
    onClose();
  };

  const busy = saving || deleting;

  return (
    <Modal open={open} onClose={onClose} labelledBy="edit-group-title" className="max-w-lg">
      <form onSubmit={onSubmit} noValidate className="p-8 md:p-10">
        <div className="flex items-start justify-between gap-5">
          <h2 id="edit-group-title" className="text-lg font-bold">
            Edit group
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-3 -mt-3 inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-text-primary/10 active:bg-text-primary/20"
          >
            <XIcon />
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-7">
          <div className="relative">
            <GroupPhoto name={name || group.name} src={photo} size="lg" />
            {processing && (
              <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface-base/70" aria-hidden>
                <SpinnerIcon />
              </span>
            )}
          </div>
          <div className="flex flex-col items-start gap-3">
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
            <Button size="sm" variant="secondary" icon={<CameraIcon width={16} height={16} />} loading={processing} onClick={() => fileRef.current?.click()}>
              {photo ? 'Change photo' : 'Upload photo'}
            </Button>
            {photo && (
              <Button size="sm" variant="ghost" disabled={processing} onClick={() => setPhoto(undefined)}>
                Remove photo
              </Button>
            )}
            <p className="text-xs text-text-secondary">JPG, PNG or WebP, up to 10 MB. Cropped to a square.</p>
          </div>
        </div>
        {photoError && (
          <p role="alert" className="mt-3 text-sm font-bold">
            {photoError}
          </p>
        )}

        <label htmlFor="edit-group-name" className="mt-8 block text-sm">
          Group name
        </label>
        <input
          id="edit-group-name"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!nameError}
          aria-describedby={nameError ? 'edit-group-name-error' : undefined}
          className={inputClass}
        />
        {nameError && (
          <p id="edit-group-name-error" role="alert" className="mt-2 text-sm font-bold">
            {nameError}
          </p>
        )}

        <label htmlFor="edit-group-description" className="mt-7 block text-sm">
          Description <span className="text-text-secondary">(optional)</span>
        </label>
        <textarea
          id="edit-group-description"
          value={description}
          maxLength={MAX_DESCRIPTION}
          rows={3}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What’s this group about?"
          aria-describedby="edit-group-description-count"
          className={`${inputClass} resize-none`}
        />
        <p id="edit-group-description-count" className="mt-2 text-right text-xs text-text-secondary">
          {description.length}/{MAX_DESCRIPTION}
        </p>

        <div className="mt-8 flex flex-wrap justify-end gap-5">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" icon={null} loading={saving} disabled={processing || deleting}>
            Save changes
          </Button>
        </div>

        <section aria-labelledby="delete-group-title" className="mt-10 border-t border-text-primary/10 pt-8">
          <h3 id="delete-group-title" className="text-sm font-bold">
            Danger zone
          </h3>
          {!confirmDelete ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-5">
              <p className="max-w-xs text-sm text-text-secondary">Delete this group for everyone in it. This can't be undone.</p>
              <Button variant="ghost" size="sm" icon={null} disabled={busy} onClick={() => setConfirmDelete(true)} className="border-accent text-accent hover:bg-accent/10">
                Delete group
              </Button>
            </div>
          ) : (
            <div role="alert" className="mt-3 rounded-sm border border-accent/60 bg-accent/10 p-6">
              <p className="text-sm">
                Delete <strong>{group.name}</strong>? Its {group.memberIds.length} {group.memberIds.length === 1 ? 'member loses' : 'members lose'} the
                group's swipes, matches, watched list and reviews. Public reviews and wishlists stay. This can't be undone.
              </p>
              <div className="mt-5 flex flex-wrap justify-end gap-4">
                <Button variant="ghost" size="sm" disabled={deleting} onClick={() => setConfirmDelete(false)}>
                  Keep group
                </Button>
                <Button variant="accent" size="sm" icon={null} loading={deleting} onClick={onDelete}>
                  {deleting ? 'Deleting…' : 'Yes, delete group'}
                </Button>
              </div>
            </div>
          )}
          {deleteError && (
            <p role="alert" className="mt-3 text-sm font-bold">
              {deleteError}
            </p>
          )}
        </section>
      </form>
    </Modal>
  );
}
