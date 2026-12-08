import './raya-loader.css';

export function LabelSweep({ label, working = true }: { label: string; working?: boolean }) {
  return (
    <span className="raya-label-sweep">
      {label}
      {working && (
        <span className="raya-label-sweep__clip" aria-hidden="true">
          <span className="raya-label-sweep__overlay">{label}</span>
        </span>
      )}
    </span>
  );
}
