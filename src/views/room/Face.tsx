import { BehavFaceLogic } from './faceLogic'
import type { Bag } from '../../visuals/scene/engine'

export interface FaceProps {
  readonly who?: 'nadia' | 'tom' | 'grace' | string
  /** talk, listen, note (writing something down), smile or still. */
  readonly mood?: string
  /** False for a face alone, without the room behind it. */
  readonly room?: boolean
  readonly theme?: string
}

/**
 * One of the Practice Room's three interviewers, Nadia, Tom and Grace, from
 * docs/Design's BehavFace: a line drawing that talks, listens, writes
 * something down or smiles, on the design's own logic (faceLogic.ts).
 */
export class Face extends BehavFaceLogic<FaceProps> {
  render() {
    const r = this.renderVals() as Bag
    return (
    <div className={r.cls} data-theme={r.theme} data-accent="blue" data-mood={r.mood}>
      <svg viewBox="0 0 480 320" preserveAspectRatio="xMidYMin slice" role="img" aria-label={r.alt}>
        {r.room ? (
          <>
            {r.nadia ? (
              <>
                <g className="rm">
                  <path className="f0" d="M34 40H128V150H34Z" />
                  <path className="l1" d="M34 40H128V150H34ZM81 40V150M34 95H128" />
                  <path className="l1" d="M372 320V262M372 268C352 262 340 244 340 224C360 226 372 242 372 262C372 238 384 216 404 212C406 234 394 254 372 268" />
                  <path className="f1" d="M350 292H396L390 330H356Z" />
                </g>
              </>
            ) : null}
            {r.tom ? (
              <>
                <g className="rm">
                  <path className="l1" d="M20 92H140M20 176H140M336 60H470" />
                  <path className="f1" d="M34 48H44V92H34ZM62 40H74V92H62ZM92 128H102V176H92Z" />
                  <path className="f0" d="M46 54H58V92H46ZM78 52H86V92H78ZM40 134H52V176H40ZM56 126H64V176H56ZM68 138H84V176H68ZM356 26H372V60H356Z" />
                  <path className="l1" d="M46 54H58V92H46ZM78 52H86V92H78ZM40 134H52V176H40ZM56 126H64V176H56ZM68 138H84V176H68ZM356 26H372V60H356Z" />
                  <path className="f2" d="M380 22H392V60H380ZM400 32H408V60H400Z" />
                </g>
              </>
            ) : null}
            {r.grace ? (
              <>
                <g className="rm">
                  <path className="f0" d="M330 36H440V120H330Z" />
                  <path className="l1" d="M330 36H440V120H330Z" />
                  <path className="f2" d="M344 106C362 74 378 72 392 90C402 76 414 78 426 106Z" />
                  <path className="l1" d="M78 320V170" />
                  <path className="f1" d="M46 170C48 134 60 118 78 118C96 118 108 134 110 170Z" />
                </g>
              </>
            ) : null}
          </>
        ) : null}
        <g className="bod">
          {r.nadia ? (
            <>
              <path className="hr" d="M172 128C158 66 196 26 243 27C292 28 326 66 313 128C308 156 318 182 330 212C312 236 286 230 274 214L208 214C196 232 170 236 152 214C166 184 178 158 172 128Z" />
              <path className="top" d="M92 330C94 262 134 246 190 232C206 250 276 250 292 232C346 246 386 262 388 330Z" />
              <path className="sk" d="M213 176V230C222 250 260 250 269 230V176Z" />
              <path className="l2" d="M190 232C206 254 276 254 292 232M130 330C132 306 136 290 142 280M350 330C348 306 344 290 338 280" />
            </>
          ) : null}
          {r.tom ? (
            <>
              <path className="ink" d="M78 330C82 262 126 246 192 230L240 262L288 230C354 246 398 262 402 330Z" />
              <path className="sk" d="M208 172V226C216 246 230 258 240 262C250 258 264 246 272 226V172Z" />
              <path className="shl" d="M206 222L240 264L216 286L188 232ZM274 222L240 264L264 286L292 232Z" />
              <path className="lw" d="M240 270V330" />
            </>
          ) : null}
          {r.grace ? (
            <>
              <path className="ink" d="M92 330C94 264 132 248 194 232L240 330ZM388 330C386 264 348 248 286 232L240 330Z" />
              <path className="top" d="M194 232L240 330L286 232C276 244 204 244 194 232Z" />
              <path className="sk" d="M213 176V228C222 250 258 250 267 228V176Z" />
              <path className="lw" d="M168 252L206 288L196 262M312 252L274 288L284 262" />
            </>
          ) : null}
          <g className="hed">
            {r.grace ? (
              <>
                <path className="gr" d="M184 150C166 146 160 128 168 114C156 102 162 82 178 78C176 60 194 46 210 52C218 38 240 36 250 46C264 38 284 46 288 60C306 62 316 80 308 96C320 108 318 128 304 134C304 146 296 152 288 152Z" />
              </>
            ) : null}
            <path className="sk" d="M190 118C182 114 178 122 181 132C183 140 188 144 193 142ZM290 118C298 114 302 122 299 132C297 140 292 144 287 142Z" />
            <path className="sk" d="M189 112C187 74 208 54 240 54C272 54 293 74 291 112C290 156 268 192 240 192C212 192 190 156 189 112Z" />
            {r.nadia ? (
              <>
                <path className="hr" d="M187 122C186 98 198 86 216 80C238 73 252 64 258 52C278 62 292 84 293 122C300 84 288 40 242 40C194 40 180 84 187 122Z" />
              </>
            ) : null}
            {r.tom ? (
              <>
                <path className="hr" d="M187 108C176 66 202 38 244 38C284 38 304 66 293 108C291 94 286 86 278 80C258 84 222 84 206 78C196 84 190 96 187 108Z" />
                <path className="hr" d="M188 116C190 164 212 198 240 198C268 198 290 164 292 116C289 134 284 146 270 149C260 151 252 147 240 147C228 147 220 151 210 149C196 146 191 134 188 116Z" />
              </>
            ) : null}
            {r.grace ? (
              <>
                <path className="grc" d="M187 104C183 70 206 50 240 50C274 50 297 70 293 104Z" />
                <path className="gr" d="M190 108C182 94 188 78 202 76C206 64 222 60 232 66C242 58 258 60 264 70C280 70 292 86 290 106C284 98 276 94 268 94C260 100 250 98 244 92C234 100 222 98 216 94C206 94 196 98 190 108Z" />
                <circle className="acc" cx="185" cy="152" r="5.5" />
                <circle className="acc" cx="295" cy="152" r="5.5" />
              </>
            ) : null}
            <g className="fac">
              <path className="brw" d="M208 104C214 99 224 98 230 101M250 101C256 98 266 99 272 104" />
              <g className="eys">
                <ellipse cx="219" cy="119" rx="4.2" ry="5.4" />
                <ellipse cx="261" cy="119" rx="4.2" ry="5.4" />
              </g>
              <path className="lid" d="M211 119C215 122 223 122 227 119M253 119C257 122 265 122 269 119" />
              {r.tom ? (
                <>
                  <path className="gls" d="M202 106H234V122C234 132 228 137 218 137C208 137 202 132 202 122ZM246 106H278V122C278 132 272 137 262 137C252 137 246 132 246 122ZM234 113C238 110 242 110 246 113M202 111L190 109M278 111L290 109" />
                </>
              ) : null}
              <path className="nos" d="M241 122C240 131 236 137 235 141C238 145 244 145 247 143" />
              <g className={r.mth}>
                <path className="m0" d="M223 160C231 167 249 167 257 160" />
                <path className="m1" d="M227 160C234 158 246 158 253 160C250 169 230 169 227 160Z" />
                <path className="m2" d="M225 159C233 155 247 155 255 159C254 177 226 177 225 159Z" />
                <path className="m3" d="M232 162C233 155 247 155 248 162C248 172 232 172 232 162Z" />
                <path className="m4" d="M218 158C230 163 250 163 262 158C258 176 222 176 218 158Z" />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
    )
  }
}
