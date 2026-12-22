'use client'

import { useEffect, useRef, useCallback } from 'react'
import Image, { type StaticImageData } from 'next/image'
import TherabodyLogo      from '@/app/assets/Therabody.jpeg'
import SpaceXLogo         from '@/app/assets/Space X.jpeg'
import PoppiLogo          from '@/app/assets/Poppi.png'
import DiamondFoundryLogo from '@/app/assets/Diamond Foundry.jpeg'
import SystemLabsLogo     from '@/app/assets/System Labs.svg'
import MagicSpoonLogo     from '@/app/assets/Magic Spoon.svg'
import PathLogo           from '@/app/assets/Path.png'

type Company = {
  name:   string
  url?:   string
  logo?:  StaticImageData
  scale?: number  // enlarges logos whose source file has heavy padding
  light?: boolean // logo is already light grey; skip the resting fade so it doesn't wash out
}

// Companies without a logo file would render as a text wordmark.
const COMPANIES: Company[] = [
  { name: 'Therabody',       url: 'https://www.therabody.com',      logo: TherabodyLogo                },
  { name: 'SpaceX',          url: 'https://www.spacex.com',         logo: SpaceXLogo,      scale: 2.2  },
  { name: 'Poppi',           url: 'https://drinkpoppi.com',         logo: PoppiLogo                    },
  { name: 'Diamond Foundry', url: 'https://www.diamondfoundry.com', logo: DiamondFoundryLogo           },
  { name: 'System Labs',     url: 'https://www.systemlabs.com',     logo: SystemLabsLogo               },
  { name: 'Path',                                                   logo: PathLogo,        light: true },
  { name: 'Magic Spoon',     url: 'https://www.magicspoon.com',     logo: MagicSpoonLogo               },
]

// Enough copies of the set to cover very wide screens while looping seamlessly.
const COPIES = 3

// Motion tuning (pixels per second unless noted)
const AUTO_SPEED      = 38    // idle drift
const MAX_FLING       = 3200  // cap on release velocity
const NUDGE           = 900   // impulse from arrow buttons / keys
const SETTLE_RATE     = 2.4   // how quickly velocity eases back to the idle drift
const DRAG_THRESHOLD  = 6     // px of movement before a press counts as a drag
const MAX_SKEW_DEG    = 4     // lean applied to the strip during fast flings

function CompanyTile({ company, hidden }: { company: Company; hidden: boolean }) {
  const { name, url, logo, scale, light } = company

  const face = (
    <div
      className="relative w-full h-[84px] sm:h-[104px] rounded-[6px] bg-white border border-rule flex items-center justify-center px-4 sm:px-6 overflow-hidden
                 transition-[transform,box-shadow,border-color] duration-300 ease-out
                 group-hover/tile:-translate-y-1 group-hover/tile:border-navy/25
                 group-hover/tile:shadow-[0_14px_30px_-12px_rgba(28,53,87,0.28)]
                 group-focus-visible/tile:-translate-y-1 group-focus-visible/tile:border-navy/40"
    >
      {/* Gold hairline that draws in on hover */}
      <span
        aria-hidden="true"
        className="absolute bottom-0 left-1/2 h-[2px] w-0 -translate-x-1/2 bg-gold transition-[width] duration-500 ease-out group-hover/tile:w-full"
      />
      {logo ? (
        <Image
          src={logo}
          alt={hidden ? '' : `${name} logo`}
          draggable={false}
          unoptimized={logo.src.endsWith('.svg')}
          className={`max-h-[48px] sm:max-h-[64px] w-auto object-contain grayscale ${light ? 'opacity-100' : 'opacity-60'} transition-[filter,opacity] duration-500
                     group-hover/tile:grayscale-0 group-hover/tile:opacity-100
                     group-focus-visible/tile:grayscale-0 group-focus-visible/tile:opacity-100`}
          style={{ maxWidth: '100%', height: 'auto', transform: scale ? `scale(${scale})` : undefined }}
        />
      ) : (
        <span className="text-[15px] sm:text-[18px] font-semibold text-charcoal/60 tracking-[0.02em] text-center leading-tight transition-colors duration-500 group-hover/tile:text-charcoal">
          {name}
        </span>
      )}
    </div>
  )

  return (
    <li className="flex-shrink-0 w-[140px] sm:w-[188px] mx-[7px] sm:mx-[10px] py-3">
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          draggable={false}
          tabIndex={hidden ? -1 : 0}
          aria-label={hidden ? undefined : `${name} (opens in a new tab)`}
          className="group/tile block rounded-[6px] outline-none"
        >
          {face}
        </a>
      ) : (
        <div className="group/tile">{face}</div>
      )}
    </li>
  )
}

function ArrowButton({ dir, onClick }: { dir: 'prev' | 'next'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={dir === 'prev' ? 'Scroll investments left' : 'Scroll investments right'}
      className="w-10 h-10 rounded-full border border-rule bg-white text-charcoal flex items-center justify-center
                 transition-all duration-200 hover:border-navy hover:bg-navy hover:text-white active:scale-95
                 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        {dir === 'prev'
          ? <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
          : <path d="M9 5l7 7-7 7"  strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    </button>
  )
}

export default function PortfolioCarousel() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const trackRef    = useRef<HTMLDivElement>(null)
  const setRef      = useRef<HTMLUListElement>(null)

  // All motion state lives in a ref so the animation loop never triggers React renders.
  const m = useRef({
    x:          0,      // scroll offset into the looping strip
    v:          AUTO_SPEED,
    dir:        1,      // idle drift direction; follows the last fling
    setWidth:   0,
    hovered:    false,
    visible:    true,
    reduced:    false,
    dragging:   false,
    dragged:    false,
    pointerId:  -1,
    startX:     0,
    lastX:      0,
    samples:    [] as { x: number; t: number }[],
  })

  const nudge = useCallback((direction: 1 | -1) => {
    const s = m.current
    s.v   = direction * NUDGE
    s.dir = direction
  }, [])

  useEffect(() => {
    const s        = m.current
    const viewport = viewportRef.current
    const track    = trackRef.current
    const firstSet = setRef.current
    if (!viewport || !track || !firstSet) return

    // Respect the visitor's motion preference: no idle drift, no lean.
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const applyMotionPref = () => {
      s.reduced = motionQuery.matches
      if (s.reduced) s.v = 0
    }
    applyMotionPref()
    motionQuery.addEventListener('change', applyMotionPref)

    // Track the width of one set so the loop wraps exactly.
    const measure = () => { s.setWidth = firstSet.getBoundingClientRect().width }
    measure()
    const resizeObserver = new ResizeObserver(measure)
    resizeObserver.observe(firstSet)

    // Stop animating while the section is off screen.
    const intersectionObserver = new IntersectionObserver(([entry]) => { s.visible = entry.isIntersecting })
    intersectionObserver.observe(viewport)

    let raf = 0
    let last = performance.now()

    const render = () => {
      const w = s.setWidth
      if (w > 0) s.x = ((s.x % w) + w) % w
      const lean = s.reduced
        ? 0
        : Math.max(-MAX_SKEW_DEG, Math.min(MAX_SKEW_DEG, -(s.v - AUTO_SPEED * s.dir) / 260))
      track.style.transform = `translate3d(${-s.x}px,0,0) skewX(${lean.toFixed(2)}deg)`
    }

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) // clamp long frames (tab switches)
      last = now

      if (s.visible && !s.dragging) {
        const target = s.hovered || s.reduced ? 0 : AUTO_SPEED * s.dir
        s.v += (target - s.v) * (1 - Math.exp(-SETTLE_RATE * dt))
        s.x += s.v * dt
        render()
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    // ── Pointer drag with momentum ──────────────────────────────
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      s.dragging  = true
      s.dragged   = false
      s.pointerId = e.pointerId
      s.startX    = e.clientX
      s.lastX     = e.clientX
      s.samples   = [{ x: e.clientX, t: e.timeStamp }]
      s.v         = 0
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!s.dragging || e.pointerId !== s.pointerId) return
      if (!s.dragged && Math.abs(e.clientX - s.startX) > DRAG_THRESHOLD) {
        s.dragged = true
        viewport.setPointerCapture(e.pointerId)
        viewport.classList.add('is-dragging')
      }
      if (!s.dragged) return
      s.x    -= e.clientX - s.lastX
      s.lastX = e.clientX
      s.samples.push({ x: e.clientX, t: e.timeStamp })
      if (s.samples.length > 6) s.samples.shift()
      render()
    }

    const endDrag = (e: PointerEvent) => {
      if (!s.dragging || e.pointerId !== s.pointerId) return
      s.dragging = false
      viewport.classList.remove('is-dragging')
      if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId)
      if (!s.dragged) return

      // Release velocity from the last ~100ms of movement.
      const recent = s.samples.filter((p) => e.timeStamp - p.t < 100)
      if (recent.length >= 2) {
        const a = recent[0], b = recent[recent.length - 1]
        const dt = Math.max((b.t - a.t) / 1000, 0.001)
        const fling = -(b.x - a.x) / dt
        s.v = Math.max(-MAX_FLING, Math.min(MAX_FLING, fling))
        if (Math.abs(s.v) > 60) s.dir = s.v > 0 ? 1 : -1
      }
    }

    // A drag should never also count as a click on a logo link.
    const onClickCapture = (e: MouseEvent) => {
      if (s.dragged) {
        e.preventDefault()
        e.stopPropagation()
        s.dragged = false
      }
    }

    // Trackpad horizontal swipes scroll the strip too.
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      s.x += e.deltaX
      s.v  = Math.max(-MAX_FLING, Math.min(MAX_FLING, e.deltaX * 30))
      if (Math.abs(e.deltaX) > 2) s.dir = e.deltaX > 0 ? 1 : -1
      render()
    }

    const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') s.hovered = true  }
    const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') s.hovered = false }

    viewport.addEventListener('pointerdown',   onPointerDown)
    viewport.addEventListener('pointermove',   onPointerMove)
    viewport.addEventListener('pointerup',     endDrag)
    viewport.addEventListener('pointercancel', endDrag)
    viewport.addEventListener('pointerenter',  onEnter)
    viewport.addEventListener('pointerleave',  onLeave)
    viewport.addEventListener('click',         onClickCapture, true)
    viewport.addEventListener('wheel',         onWheel, { passive: false })

    return () => {
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      motionQuery.removeEventListener('change', applyMotionPref)
      viewport.removeEventListener('pointerdown',   onPointerDown)
      viewport.removeEventListener('pointermove',   onPointerMove)
      viewport.removeEventListener('pointerup',     endDrag)
      viewport.removeEventListener('pointercancel', endDrag)
      viewport.removeEventListener('pointerenter',  onEnter)
      viewport.removeEventListener('pointerleave',  onLeave)
      viewport.removeEventListener('click',         onClickCapture, true)
      viewport.removeEventListener('wheel',         onWheel)
    }
  }, [])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); nudge(-1) }
    if (e.key === 'ArrowRight') { e.preventDefault(); nudge(1)  }
  }

  return (
    <section
      id="portfolio"
      aria-roledescription="carousel"
      aria-label="Select investments"
      className="scroll-mt-[72px] border-b border-rule bg-cream overflow-hidden"
    >
      <div className="section-wrap pt-14 pb-5 flex items-end justify-between gap-6">
        <div>
          <h2 className="eyebrow text-ash mb-4">Select Investments</h2>
          <span className="gold-rule block" />
        </div>
        <div className="flex items-center gap-2">
          <ArrowButton dir="prev" onClick={() => nudge(-1)} />
          <ArrowButton dir="next" onClick={() => nudge(1)}  />
        </div>
      </div>

      <div
        ref={viewportRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        aria-label="Investments strip. Drag, or use the left and right arrow keys, to browse."
        className="portfolio-viewport relative pb-12 select-none touch-pan-y cursor-grab outline-none
                   focus-visible:ring-2 focus-visible:ring-navy/30 focus-visible:ring-inset
                   [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)]"
      >
        <div ref={trackRef} className="flex w-max will-change-transform">
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul
              key={copy}
              ref={copy === 0 ? setRef : undefined}
              className="flex"
              aria-hidden={copy === 0 ? undefined : true}
            >
              {COMPANIES.map((c) => (
                <CompanyTile key={`${copy}-${c.name}`} company={c} hidden={copy !== 0} />
              ))}
            </ul>
          ))}
        </div>

        <p className="mt-5 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-ash/70 pointer-events-none">
          Drag to explore
        </p>
      </div>
    </section>
  )
}
