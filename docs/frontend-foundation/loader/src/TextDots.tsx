import './raya-loader.css';

export function TextDots({ label }: { label: string }) {
  return (
    <span>
      {label}
      <span className="raya-text-dots" aria-hidden="true">
        <span>.</span><span>.</span><span>.</span>
      </span>
    </span>
  );
}
