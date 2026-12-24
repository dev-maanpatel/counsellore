import { useState, type ChangeEvent } from 'react';
import { Avatar } from '@/components/experts/Avatar';
import { ExpertHandles } from '@/components/experts/ExpertHandles';
import {
  SpecialisationPicker,
  specialisationProblem,
  type SpecialisationChoice,
} from '@/components/experts/SpecialisationPicker';
import { SelectField, TextAreaField, TextField } from '@/components/forms/Field';
import { Form, SubmitButton } from '@/components/forms/Form';
import { PageHead } from '@/components/layout/AppShell';
import { PROFESSIONS } from '@/data/professions';
import { useForm } from '@/hooks/useForm';
import { usePageMeta } from '@/hooks/usePage';
import { useUnsavedGuard } from '@/hooks/useUnsavedGuard';
import { loadImage } from '@/lib/files';
import { minLength, required } from '@/lib/validation';
import { useToast } from '@/providers/toast';
import { getProProfile, saveProProfile } from '@/services/experts';
import { PhotoCropper } from './PhotoCropper';
import { useExpert } from './ProLayout';

const PHOTO_HINT = 'JPG, PNG or WebP, up to 8 MB. You can zoom and position it before saving.';
const BIO_LIMIT = 400;

export function Component() {
  usePageMeta({ title: 'Public profile | Counsellore', noindex: true });
  const expert = useExpert();
  const toast = useToast();
  const [saved] = useState(() => getProProfile(expert.id));
  const [choice, setChoiceState] = useState<SpecialisationChoice>({
    heads: expert.specialisations,
    subs: saved?.subs ?? expert.subs,
  });
  const [showProblem, setShowProblem] = useState(false);
  const [photo, setPhoto] = useState(expert.photo);
  const [photoChanged, setPhotoChanged] = useState(false);
  /** The uploaded picture, kept so it can be adjusted again. */
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [cropping, setCropping] = useState(false);
  const [edited, setEdited] = useState(false);

  const form = useForm({
    id: 'pp',
    initial: { bio: saved?.bio ?? expert.bio, languages: saved?.languages ?? '', years: saved?.years ?? '3–5' },
    rules: {
      bio: [required('Write a short bio'), minLength(40, 'Write at least 40 characters')],
      languages: [required('Add at least one language')],
    },
    onSubmit: (v) => {
      const problem = specialisationProblem(choice);
      setShowProblem(!!problem);
      if (problem) {
        toast(problem, 'error');
        return;
      }
      if (!saveProProfile(expert.id, { ...v, specs: choice.heads, subs: choice.subs, ...(photo && { photo }) })) {
        toast('Could not save. Try a smaller photo.', 'error');
        return;
      }
      setPhotoChanged(false);
      setEdited(false);
      toast(
        !photoChanged
          ? 'Profile saved'
          : photo
            ? 'Profile and photo saved. Your listing shows the new photo.'
            : 'Profile saved. Your photo has been removed.',
      );
    },
  });
  useUnsavedGuard(edited || photoChanged);
  const setChoice = (next: SpecialisationChoice) => {
    setChoiceState(next);
    setEdited(true);
  };

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast('Choose a JPG, PNG or WebP image', 'error');
    if (file.size > 8 * 1024 * 1024) return toast('Choose an image under 8 MB', 'error');
    try {
      const img = await loadImage(file);
      if (img.width < 120 || img.height < 120) {
        return toast('That image is too small. Use one at least 300 pixels wide.', 'error');
      }
      setSource(img);
      setCropping(true);
    } catch (error) {
      toast((error as Error).message, 'error');
    }
  };

  const { label, body } = PROFESSIONS[expert.role];
  const { bio, years, languages } = form.values;
  const person = { name: expert.name, role: expert.role, photo };

  return (
    <section className="view on">
      <PageHead title="Public profile" sub="This is what clients see when they choose an expert." />
      <div className="pp">
        <Form form={form} className="panel" onChange={() => setEdited(true)}>
          <h3>Display photo</h3>
          <p className="muted">Shown on your listing and when clients book you. Use a clear, recent headshot.</p>
          <div className="photo-row">
            <Avatar person={person} size="xl" />
            <div>
              <div className="photo-btns">
                <label className="btn btn-ghost btn-sm" htmlFor="pp-photo">
                  {photo ? 'Change photo' : 'Upload photo'}
                </label>
                <input
                  type="file"
                  id="pp-photo"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={upload}
                />
                {source && (
                  <button type="button" className="btn btn-link btn-sm" onClick={() => setCropping(true)}>
                    Adjust
                  </button>
                )}
                {photo && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm"
                    onClick={() => {
                      setPhoto('');
                      setSource(null);
                      setPhotoChanged(true);
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className={photoChanged ? 'hint photo-note-ready' : 'hint'}>
                {!photoChanged
                  ? PHOTO_HINT
                  : photo
                    ? 'New photo ready. Check the preview, then save your profile to publish it.'
                    : 'Photo removed. Save your profile to update your listing.'}
              </p>
            </div>
          </div>

          <h3 style={{ marginTop: 28 }}>About you</h3>
          <p className="muted">A clear bio and focused specialisations get more bookings.</p>
          <TextAreaField
            form={form}
            name="bio"
            label="Bio"
            rows={4}
            maxLength={BIO_LIMIT}
            hint={`${bio.length} of ${BIO_LIMIT} characters`}
          />
          <fieldset className="f" style={{ border: 0, padding: 0, marginInline: 0 }}>
            <legend style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 4 }}>Specialisations</legend>
            <p className="hint" style={{ marginBottom: 12 }}>
              Choose your main areas, then tick what you handle under each. Clients find you by these.
            </p>
            <SpecialisationPicker role={expert.role} value={choice} onChange={setChoice} showProblem={showProblem} />
          </fieldset>
          <div className="grid2">
            <TextField form={form} name="languages" label="Languages" placeholder="English, Hindi, Gujarati" />
            <SelectField form={form} name="years" label="Years in practice" options={['0–2', '3–5', '6–10', '10+']} />
          </div>
          <SubmitButton busy={form.busy}>Save profile</SubmitButton>
        </Form>

        <aside className="pcard" aria-labelledby="pv-h">
          <small id="pv-h">Preview</small>
          <div>
            <div className="top">
              <Avatar person={person} size="lg" />
              <div>
                <h4>{expert.name}</h4>
                <div className="muted" style={{ fontSize: 13 }}>
                  {label} · {body} verified
                </div>
              </div>
            </div>
            <p style={{ fontSize: 14, color: 'var(--ink-2)', marginBottom: 14 }}>
              {bio || <span className="muted">Your bio appears here.</span>}
            </p>
            <div className="tags">
              {choice.heads.map((h) => (
                <span key={h} className="chip line">
                  {h}
                </span>
              ))}
            </div>
            <ExpertHandles subs={choice.subs} />
            <p className="muted" style={{ fontSize: 13 }}>
              {years} years in practice{languages && ` · Speaks ${languages}`}
            </p>
          </div>
        </aside>
      </div>
      {cropping && source && (
        <PhotoCropper
          image={source}
          onClose={() => setCropping(false)}
          onDone={(dataUrl) => {
            setPhoto(dataUrl);
            setPhotoChanged(true);
            setCropping(false);
          }}
        />
      )}
    </section>
  );
}
