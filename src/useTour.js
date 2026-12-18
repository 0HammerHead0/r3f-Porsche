import { useLayoutEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { val, onChange } from '@theatre/core'
import { gsap } from 'gsap'

export function useTour(sheet) {
  const invalidate = useThree((state) => state.invalidate)
  useLayoutEffect(() => {
    const knob = document.querySelector('.knob')
    const circle = document.querySelector('.circle')
    const reset = document.querySelector('.reset')
    const { sequence } = sheet
    const stop = onChange(sequence.pointer.position, () => invalidate())
    const length = val(sequence.pointer.length)
    const dial = { fraction: 0 }
    let pointer, rect, tween
    const root = document.getElementById('root')

    function scrub() {
      const f = dial.fraction
      const angle = Math.PI * f
      const r = rect.width / 2
      knob.style.transform = 'translate(' + (Math.cos(angle) - 1) * r + 'px,' + -Math.sin(angle) * r + 'px)'
      knob.style.opacity = Math.min(1, Math.max(0, (0.35 - f) * 10))
      circle.style.opacity = Math.max(0, 0.6 * (1 - 4 * f))
      sequence.position = (f * length) / 8
    }

    function play() {
      pointer = undefined
      tween?.kill()
      root.classList.add('playing')
      // Match the authored 0.02 step at 60 Hz regardless of refresh rate.
      tween = gsap.to(sequence, {
        position: length,
        duration: (length - sequence.position) / 1.2,
        ease: 'none',
        onComplete: () => root.classList.replace('playing', 'finished'),
      })
    }

    function start(event) {
      if (!event.isPrimary || event.button !== 0) return
      tween?.kill()
      rect = circle.getBoundingClientRect()
      pointer = event.pointerId
      knob.setPointerCapture(pointer)
    }

    function move(event) {
      if (pointer !== event.pointerId) return
      const x = event.clientX - rect.left - rect.width / 2
      const y = rect.top + rect.height / 2 - event.clientY
      dial.fraction = Math.min(0.37, Math.max(0, Math.atan2(y, x) / Math.PI))
      scrub()
      if (dial.fraction > 0.36) play()
    }

    function release(event) {
      if (pointer !== event.pointerId) return
      pointer = undefined
      tween = gsap.to(dial, { fraction: 0, duration: 1, ease: 'power2.out', onUpdate: scrub })
    }

    function rewind() {
      tween?.kill()
      pointer = undefined
      root.classList.remove('playing', 'finished')
      dial.fraction = sequence.position = 0
      knob.style.transform = knob.style.opacity = circle.style.opacity = ''
    }

    function activate(event) {
      if (!event.repeat && ['Enter', ' '].includes(event.key)) play()
    }

    const events = new AbortController()
    const options = { signal: events.signal }
    knob.addEventListener('pointerdown', start, options)
    knob.addEventListener('pointermove', move, options)
    knob.addEventListener('lostpointercapture', release, options)
    knob.addEventListener('keydown', activate, options)
    reset.addEventListener('click', rewind, options)
    root.classList.add('ready')
    return () => {
      stop()
      events.abort()
      root.classList.remove('ready')
      rewind()
    }
  }, [sheet, invalidate])
}
