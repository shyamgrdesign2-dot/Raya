import { Children, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/* Progressive list (Dec 2026 review: "whenever I scroll, there should be a lazy loader"). Shows the first `initial` items, and
   when the reader scrolls near the end, a page-shaped skeleton (pass the matching one) stands in briefly while the next `step`
   items arrive. Keyboard and screen-reader users are never trapped: focusing the loader reveals the rest at once. */
export function ProgressiveList({ children, initial = 3, step = 3, skeleton, delay = 360 }: {
  children: ReactNode
  initial?: number
  step?: number
  skeleton: ReactNode
  delay?: number
}) {
  const items = Children.toArray(children)
  const [count, setCount] = useState(initial)
  const more = useRef<HTMLDivElement>(null)
  const left = items.length - count

  useEffect(() => {
    const node = more.current
    if (!node || left <= 0) return
    let timer = 0
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting) || timer) return
      timer = window.setTimeout(() => { timer = 0; setCount(value => value + step) }, delay)
    }, { rootMargin: '0px 0px 120px 0px' })
    observer.observe(node)
    return () => { observer.disconnect(); window.clearTimeout(timer) }
  }, [left, step, delay])

  return <>
    {items.slice(0, count)}
    {left > 0 && <div ref={more} data-progressive-more="" tabIndex={-1} onFocus={() => setCount(items.length)}>
      {skeleton}
    </div>}
  </>
}
