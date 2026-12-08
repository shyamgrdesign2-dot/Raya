import { useEffect, useRef, useState } from 'react';
import './raya-loader.css';

type StatusRollProps = {
  label: string;
  labels?: readonly string[];
};

export function StatusRoll({ label, labels = [] }: StatusRollProps) {
  const [shown, setShown] = useState({ current: label, previous: '' });
  const lastChange = useRef(0);

  useEffect(() => {
    if (label === shown.current) return;

    const delay = Math.max(0, 1200 - (Date.now() - lastChange.current));
    const timer = setTimeout(() => {
      setShown({ current: label, previous: shown.current });
      lastChange.current = Date.now();
    }, delay);
    return () => clearTimeout(timer);
  }, [label, shown.current]);

  return (
    <span className="raya-status-roll">
      {[...new Set([label, ...labels])].map((text) => (
        <span className="raya-status-roll__measure" key={text} aria-hidden="true">{text}</span>
      ))}
      {shown.previous && (
        <span className="raya-status-roll__previous" key={`previous:${shown.previous}`} aria-hidden="true">
          {shown.previous}
        </span>
      )}
      <span className="raya-status-roll__value" key={shown.current}>{shown.current}</span>
    </span>
  );
}
