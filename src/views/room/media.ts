/**
 * The Practice Room's own checks of your camera and microphone, beside the
 * design's: a live wave of your voice, and a short test recording to watch
 * or listen to before the interview. Like the answers, a test recording lives
 * only in memory, as long as the tab, and you can download it.
 *
 * The recording types, bitrate, file ending and wave colour repeat the
 * design's own (roomLogic.ts's talk() and done()) on purpose: that file is
 * generated verbatim and can't import these, so they record the same way.
 */

/** A recording's type, in the order the design tries them. */
function recordingType(video: boolean): string {
  if (typeof MediaRecorder === 'undefined') return ''
  const types = video
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    : ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']
  return types.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
}

/** A recording of `stream` for `ms`, or null when this browser can't record or the recorder fails. */
export function recordClip(stream: MediaStream, video: boolean, ms: number): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return Promise.resolve(null)
  const withVideo = video && stream.getVideoTracks().length > 0
  const source = withVideo ? stream : new MediaStream(stream.getAudioTracks())
  const type = recordingType(withVideo)
  let rec: MediaRecorder
  try {
    rec = new MediaRecorder(source, type ? { mimeType: type, videoBitsPerSecond: 1500000 } : undefined)
  } catch {
    return Promise.resolve(null)
  }
  const chunks: Blob[] = []
  return new Promise((done) => {
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => done(chunks.length ? new Blob(chunks, { type: rec.mimeType || type }) : null)
    rec.onerror = () => done(null)
    try {
      rec.start(250)
    } catch {
      // The stream's tracks have ended, say.
      done(null)
      return
    }
    setTimeout(() => {
      if (rec.state !== 'inactive') rec.stop()
    }, ms)
  })
}

/** The file ending for a recording's type. */
export const extensionOf = (type: string) => (/mp4/.test(type) ? 'mp4' : 'webm')

/** How many of the latest levels the live wave shows. */
export const WAVE_LENGTH = 96

/**
 * Draws your voice as it comes in: one bar for each level, newest on the
 * right, mirrored about the middle, in the accent the scenes use for load.
 */
export function drawWave(canvas: HTMLCanvasElement, levels: readonly number[]) {
  const g = canvas.getContext('2d')
  if (!g) return
  const W = canvas.width
  const H = canvas.height
  const step = W / WAVE_LENGTH
  const bar = Math.max(2, step * 0.55)
  g.clearRect(0, 0, W, H)
  g.fillStyle = '#5d7cff'
  const off = WAVE_LENGTH - levels.length
  levels.forEach((v, i) => {
    const h = Math.max(3, Math.min(1, v * 1.6) * H * 0.9)
    const x = (off + i) * step + (step - bar) / 2
    g.beginPath()
    if (g.roundRect) g.roundRect(x, (H - h) / 2, bar, h, bar / 2)
    else g.rect(x, (H - h) / 2, bar, h)
    g.fill()
  })
}
