import type { SVGProps } from 'react';
import { iconPaths, type IconName, type IconVariant } from './icons.generated';

const iconSizes = { xs: 14, sm: 16, md: 20, lg: 24 } as const;

/* HMS reference table icons (twelfth review, 8 Dec 2026), shared by the user: the 3 sort states and the filter funnel. They replace
   the set's own glyphs everywhere, in every variant, so tables and filters read the same as HMS. */
const line = 'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"';
const sortLines = `<path d="M2.25 6.82H10.65" ${line}/><path d="M2.25 12.3H10.65" ${line}/><path d="M2.25 17.78H6.31" ${line}/>`;
const hmsIcons: Record<string, string> = {
  sort: `<path d="M3 7H21" ${line}/><path d="M6 12H18" ${line}/><path d="M10 17H14" ${line}/>`,
  sortUp: `<g transform="translate(0 -0.41)">${sortLines}<path d="M18.09 5.6V20.22" ${line}/><path d="M21.75 9.25 18.09 5.6 14.44 9.25" ${line}/></g>`,
  sortDown: `<g transform="translate(0 -0.41)">${sortLines}<path d="M18.09 20.22V5.6" ${line}/><path d="M21.75 16.57 18.09 20.22 14.44 16.57" ${line}/></g>`,
  filter: `<path d="M5.4 2.1H18.6c1.1 0 2 .9 2 2v2.2c0 .8-.5 1.8-1 2.3l-4.3 3.8c-.6.5-1 1.5-1 2.3V19c0 .6-.4 1.4-.9 1.7l-1.4.9c-1.3.8-3.1-.1-3.1-1.7v-5.3c0-.7-.4-1.6-.8-2.1L4.3 8.5c-.5-.5-.9-1.4-.9-2V4.2c0-1.2.9-2.1 2-2.1Z" ${line} stroke-miterlimit="10"/><path d="M10.93 2.1 6 10" ${line} stroke-miterlimit="10"/>`,
  // Thumbtack (the free Iconsax set has none): outline when off, filled head when pinned.
  thumbtack: `<path d="M8.5 3h7" ${line}/><path d="M10 3v5.6l-2.8 3.8c-.3.4 0 1 .5 1h8.6c.5 0 .8-.6.5-1L14 8.6V3" ${line}/><path d="M12 13.4V21" ${line}/>`,
  // New conversation (user-supplied, 8 Dec 2026): a square speech bubble with a plus, bulk.
  chatAdd: `<path opacity=".4" d="M16 2H8C4 2 2 4 2 8v13c0 .55.45 1 1 1h13c4 0 6-2 6-6V8c0-4-2-6-6-6Z" fill="currentColor"/><path d="M15.5 11.25h-2.75V8.5c0-.41-.34-.75-.75-.75s-.75.34-.75.75v2.75H8.5c-.41 0-.75.34-.75.75s.34.75.75.75h2.75v2.75c0 .41.34.75.75.75s.75-.34.75-.75v-2.75h2.75c.41 0 .75-.34.75-.75s-.34-.75-.75-.75Z" fill="currentColor"/>`,
  // Composer add (user-supplied, 8 Dec 2026): a plain open plus, stroke 1.71, for the chat composer's add-context button.
  composerPlus: `<path d="M12 2V22" stroke="currentColor" stroke-width="1.71" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 11.94H22" stroke="currentColor" stroke-width="1.71" stroke-linecap="round" stroke-linejoin="round"/>`,
  pinned: `<path d="M10 3v5.6l-2.8 3.8c-.3.4 0 1 .5 1h8.6c.5 0 .8-.6.5-1L14 8.6V3Z" fill="currentColor" opacity=".4"/><path d="M8.5 3h7" ${line}/><path d="M10 3v5.6l-2.8 3.8c-.3.4 0 1 .5 1h8.6c.5 0 .8-.6.5-1L14 8.6V3" ${line}/><path d="M12 13.4V21" ${line}/>`,
};
export type HmsIconName = 'sort' | 'sortUp' | 'sortDown' | 'thumbtack' | 'pinned' | 'chatAdd' | 'composerPlus';
const solidControls = new Set<IconName>(['close-square', 'more', 'dotsH', 'dots']);

export type IconSize = keyof typeof iconSizes;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name' | 'children' | 'dangerouslySetInnerHTML'> {
  name: IconName | HmsIconName;
  size?: IconSize;
  variant?: IconVariant;
  active?: boolean;
  label?: string;
}

export function Icon({
  name,
  size = 'md',
  variant,
  active = false,
  label,
  className,
  ...props
}: IconProps) {
  const selectedVariant = variant ?? (active || solidControls.has(name as IconName) ? 'bold' : 'linear');
  const pixels = iconSizes[size];

  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={pixels}
      height={pixels}
      fill="none"
      focusable="false"
      className={className ? `shrink-0 ${className}` : 'shrink-0'}
      data-icon={name}
      data-variant={selectedVariant}
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      dangerouslySetInnerHTML={{ __html: hmsIcons[name] ?? iconPaths[selectedVariant][name as IconName] }}
    />
  );
}
