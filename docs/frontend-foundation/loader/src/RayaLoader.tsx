import type { CSSProperties } from 'react';
import './raya-loader.css';

export type RayaLoaderState = 'working' | 'done' | 'error' | 'waiting' | 'paused' | 'stopped';
export type RayaLoaderSize = 12 | 16 | 20 | 24 | 32 | 48 | 64 | 96;

type RayaLoaderProps = {
  size?: RayaLoaderSize;
  state?: RayaLoaderState;
  label?: string;
  tone?: 'ai' | 'current';
};

export function RayaLoader({
  size = 24,
  state = 'working',
  label,
  tone = 'ai',
}: RayaLoaderProps) {
  return (
    <span
      className="raya-loader"
      data-size={size}
      data-state={state}
      data-tone={tone}
      data-micro={size <= 16 ? '' : undefined}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ '--loader-size': `${size}px` } as CSSProperties}
    >
      <span className="raya-loader__core" />
      <span className="raya-loader__track">
        <span className="raya-loader__orbit">
          <span className="raya-loader__comet" />
        </span>
      </span>
      <span className="raya-loader__satellite" />
      <span className="raya-loader__glint">
        <span className="raya-loader__glint-light" />
      </span>
    </span>
  );
}
