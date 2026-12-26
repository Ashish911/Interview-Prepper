import { Component, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  /** Shown instead of the children once they throw while drawing. */
  readonly fallback: ReactNode
  readonly children: ReactNode
}

/**
 * Keeps one broken page or picture from blanking the whole app. It stays on
 * its fallback until it is remounted, so give it (or a parent) a key that
 * changes with what it shows, and moving on tries again.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
