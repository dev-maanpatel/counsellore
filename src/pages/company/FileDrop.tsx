interface Props {
  label: string;
  note: string;
  file?: File;
  /** Highlight as still needed. */
  missing?: boolean;
  onFile: (file: File) => void;
}

export function FileDrop({ label, note, file, missing, onFile }: Props) {
  return (
    <label className={file ? 'drop ok' : 'drop'} style={missing ? { borderColor: 'var(--red)' } : undefined}>
      <div>
        <b>{label}</b>
        <span>{file?.name ?? note}</span>
      </div>
      <input
        type="file"
        accept="image/*,.pdf"
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) onFile(chosen);
        }}
      />
      <span className="btn btn-ghost btn-sm">{file ? 'Change' : 'Upload'}</span>
    </label>
  );
}
