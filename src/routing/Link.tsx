import type { AnchorHTMLAttributes, MouseEvent } from 'react'
import { navigate } from './hashRoute'
import { href } from './paths'

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** An app path such as `/system-design/caching`. */
  readonly to: string
}

/**
 * An in-app link. A plain click navigates through the router; modified clicks
 * (new tab, new window) are left to the browser.
 */
export function Link({ to, onClick, ...rest }: LinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event)
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    navigate(to)
  }
  return <a href={href(to)} onClick={handleClick} {...rest} />
}
