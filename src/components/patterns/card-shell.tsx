import { useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Icon } from '@/components/icons'
import type { IconName } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

export type CardTone = 'neutral' | 'ai' | 'info' | 'success' | 'warning' | 'error'

export interface HeaderStatus {
  label: string
  tone?: Exclude<CardTone, 'ai'>
  icon?: IconName
}

interface HeadingFactsProps {
  facts: ReadonlyArray<{ key: string; text: ReactNode }>
}

export function HeadingFacts({ facts }: HeadingFactsProps) {
  return <span data-header-facts="">
    {facts.map(fact => <span key={fact.key}>{fact.text}</span>)}
  </span>
}

export function HeaderStatusTag({ label, tone = 'neutral', icon }: HeaderStatus) {
  return <Badge variant="secondary" data-header-status={tone}>{icon && <Icon name={icon} size="xs" />}{label}</Badge>
}

interface CardActionProps extends Omit<ComponentProps<typeof Button>, 'children' | 'variant' | 'asChild'> {
  href?: string
  label: string
  roleInFooter?: 'primary' | 'secondary' | 'reject'
  detail?: ReactNode
  icon?: IconName
  kind?: 'standard' | 'open-record' | 'undo'
}

export function CardAction({
  label, detail, roleInFooter = 'secondary', icon, kind = 'standard', href, ...button
}: CardActionProps) {
  const go = kind === 'open-record'
  const glyph = kind === 'undo' ? 'undo' : icon
  const contents = <>
    {!go && glyph && <span data-icon="inline-start"><Icon name={glyph} size="sm" /></span>}
    <span>{label}</span>
    {detail != null && <span data-action-detail="">{detail}</span>}
    {go && <span data-icon="inline-end"><Icon name="right" size="sm" /></span>}
  </>
  if (href) return <Button variant="outline" data-card-action={roleInFooter} asChild><a href={href}>{contents}</a></Button>
  return <Button {...button} type={button.type ?? 'button'} variant="outline" data-card-action={roleInFooter}>{contents}</Button>
}

interface CardShellProps {
  title: ReactNode
  titleElement?: 'h2' | 'h3' | 'h4'
  titleFocus?: boolean
  facts?: HeadingFactsProps['facts']
  status?: HeaderStatus
  tone?: CardTone
  icon?: IconName
  lead?: ReactNode
  headerActions?: ReactNode
  footerMeta?: ReactNode
  secondaryAction?: ReactNode
  primaryAction?: ReactNode
  children?: ReactNode
}

export function CardShell({
  title, titleElement: Title = 'h3', titleFocus = false, facts, status, tone = status?.tone ?? 'neutral',
  icon, lead, headerActions, footerMeta, secondaryAction, primaryAction, children,
}: CardShellProps) {
  const titleId = useId()
  return <Card role="region" aria-labelledby={titleId} data-raya-card={tone}>
    <CardHeader data-card-zone="header">
      {(icon || lead) && <span data-card-tile="" aria-hidden="true">
        {lead ?? (icon && <Icon name={icon} variant="bold" size="md" />)}
      </span>}
      <div data-card-heading="">
        <CardTitle data-card-title-line="">
          <Title id={titleId} data-card-title="" tabIndex={titleFocus ? -1 : undefined}>{title}</Title>
          {status && <HeaderStatusTag {...status} />}
        </CardTitle>
        {!!facts?.length && <CardDescription data-card-description="">
          <HeadingFacts facts={facts} />
        </CardDescription>}
      </div>
      {headerActions && <div data-card-header-actions="">{headerActions}</div>}
    </CardHeader>
    {children != null && <CardContent data-card-zone="body">{children}</CardContent>}
    {(footerMeta || secondaryAction || primaryAction) && <CardFooter data-card-zone="footer">
      {footerMeta && <div data-card-meta="">{footerMeta}</div>}
      {(secondaryAction || primaryAction) && <div data-card-actions="">
        {secondaryAction}{primaryAction}
      </div>}
    </CardFooter>}
  </Card>
}
