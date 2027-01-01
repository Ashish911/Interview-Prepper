import { afterEach, describe, expect, it, vi } from 'vitest'
import { recordClip } from './media'

const stream = () => ({ getVideoTracks: () => [], getAudioTracks: () => [] }) as unknown as MediaStream

describe('The test recording', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is nothing in a browser that can’t record', async () => {
    vi.stubGlobal('MediaRecorder', undefined)
    await expect(recordClip(stream(), false, 10)).resolves.toBeNull()
  })

  it('is nothing, not an error, when the recorder can’t start', async () => {
    vi.stubGlobal('MediaStream', class {})
    vi.stubGlobal(
      'MediaRecorder',
      class {
        static isTypeSupported = () => true
        state = 'inactive'
        start() {
          throw new DOMException('The tracks have ended', 'NotSupportedError')
        }
      },
    )
    await expect(recordClip(stream(), false, 10)).resolves.toBeNull()
  })
})
