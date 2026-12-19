import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Step } from '../catalogue/types'
import { framedVisual } from './framedVisual'

interface LightFrame {
  readonly colour: string
  readonly caption: string
}

const TrafficLight = framedVisual<LightFrame>(
  {
    stop: { colour: 'red', caption: 'Wait.' },
    go: { colour: 'green', caption: 'Cross now.' },
  },
  {
    idPrefix: 'light',
    label: () => 'Traffic light visual',
    describe: (frame) => `The light is ${frame.colour}.`,
    viewBox: (narrow) => (narrow ? { x: 0, y: 0, width: 100, height: 300 } : { x: 0, y: 0, width: 300, height: 100 }),
    draw: (frame, narrow) => <text>{`${frame.colour} lamp, ${narrow ? 'stacked' : 'side by side'}`}</text>,
  },
)

const step = (id: string): Step => ({ id, heading: id, explanation: '' })
const show = (stepId: string) => render(<TrafficLight step={step(stepId)} index={0} total={2} />)

describe('A framed visual', () => {
  it('shows a Step’s frame, described for assistive tech and captioned', () => {
    show('stop')

    expect(screen.getByRole('figure', { name: 'Traffic light visual' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'The light is red.' })).toBeInTheDocument()
    expect(screen.getByText('Wait.')).toBeInTheDocument()
    expect(screen.getByText('red lamp, side by side')).toBeInTheDocument()
  })

  it('shows nothing for a Step it has no frame for', () => {
    show('amber')

    expect(screen.queryByRole('figure')).not.toBeInTheDocument()
  })

  it('reports the Steps it has frames for', () => {
    expect(TrafficLight.stepIds).toEqual(['stop', 'go'])
  })

  describe('in a stage of a measured width', () => {
    /** Tells the observed stage it is now `width` px wide, as a resize would. */
    let resizeTo: (width: number) => void = () => {}

    /** A stage `width` px wide, as the browser would measure and observe it. */
    function stageWidth(width: number) {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width } as DOMRect)
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(onResize: (entries: { contentRect: { width: number } }[]) => void) {
            resizeTo = (to) => act(() => onResize([{ contentRect: { width: to } }]))
          }
          observe() {}
          disconnect() {}
        },
      )
    }
    afterEach(() => vi.unstubAllGlobals())

    it('draws the narrow layout in a stage too narrow for the wide one', () => {
      stageWidth(360)
      show('go')

      expect(screen.getByText('green lamp, stacked')).toBeInTheDocument()
    })

    it('keeps the wide layout in a stage wide enough for it', () => {
      stageWidth(470)
      show('go')

      expect(screen.getByText('green lamp, side by side')).toBeInTheDocument()
    })

    it('switches layout as its stage is resized across the narrow width', () => {
      stageWidth(470)
      show('go')

      resizeTo(360)
      expect(screen.getByText('green lamp, stacked')).toBeInTheDocument()

      resizeTo(500)
      expect(screen.getByText('green lamp, side by side')).toBeInTheDocument()
    })
  })
})
