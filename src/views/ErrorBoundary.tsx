import { Component, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  /** Shown instead of the children once they throw while drawing. */
  readonly fallback: ReactNode
  /** What the children show, e.g. the path: when it changes, they get another try. */
  readonly resetKey: string
  readonly children: ReactNode
}

/**
 * Keeps one broken page or picture from blanking the whole app. Moving on
 * (a new `resetKey`) tries the children again without remounting them, so a
 * Step player stays mounted from Step to Step.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean; resetKey: string }> {
  state = { failed: false, resetKey: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: { resetKey: string }) {
    return props.resetKey === state.resetKey ? null : { failed: false, resetKey: props.resetKey }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
