import type { ReactNode } from 'react'
import { Icon, type IconName } from '@/components/icons'

/* Section divider (Dec 2026 review, after the section tags in the TatvaPractice Doctor Agent UI): the section name is a tag at the
   left (icon, name, count), and 1 hairline runs from it to the right, solid at the tag and fading out at the end.
   Pass `as` to keep the heading level for screen readers; `aside` holds the count. */
export function SectionDivider({ children, id, as: Heading = 'h2', aside, icon }: { children: ReactNode; id?: string; as?: 'h2' | 'h3'; aside?: ReactNode; icon?: IconName }) {
  return <div data-section-divider="">
    <Heading id={id} data-section-divider-label="">{icon && <Icon name={icon} size="sm" variant="bulk" />}{children}{aside}</Heading>
  </div>
}
