import { useEffect, useRef } from 'react'

// A sampled, twisted ribbon with a second strand in counterphase.
export default function Signal() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current!,
      ctx = el.getContext('2d')
    if (!ctx) return
    function draw() {
      const w = el.clientWidth,
        h = el.clientHeight,
        d = Math.min(window.devicePixelRatio, 2)
      if (!w || !h || !ctx) return
      el.width = w * d
      el.height = h * d
      ctx.scale(d, d)
      ctx.globalCompositeOperation = 'lighter'
      const { sin, cos } = Math
      for (let k = 0; k < 2; k++) {
        for (let j = 0; j < 53; j++) {
          const v = j / 52
          ctx.beginPath()
          for (let i = 0; i <= 182; i++) {
            const u = i / 182,
              t = u * 6.65 - 1.75 + v * 1.34 + k * 2.88
            const rad = 0.18 + 0.17 * v
            const z = cos(t) * rad
            const x = (u * 1.3 - 0.14 + 0.09 * z + 0.09 * sin(t * 1.5)) * w
            const y = (0.54 + sin(t) * rad + 0.12 * cos(u * 7.4 + v * 2.5) + 0.29 * (0.5 - u)) * h
            const r = (0.74 + z * 1.62) * (j % 13 === 0 ? 1.54 : 1) * Math.min(w / 450, 1.3)
            ctx.moveTo(x + r, y)
            ctx.arc(x, y, r, 0, Math.PI * 2)
          }
          ctx.fillStyle =
            k === 1 ? (v > 0.86 ? '#c6ff86b8' : '#11cfef98') : v > 0.7 ? '#e093ffb0' : '#836affc2'
          ctx.fill()
        }
      }
      for (let i = 1; i <= 260; i++) {
        ctx.fillStyle = i % 8 ? '#ddffff82' : '#d3ff83'
        ctx.fillRect(
          (0.5 + 0.5 * cos(i * 123)) * w,
          (0.5 + 0.5 * sin(i * 73.7)) * h,
          i % 3 ? 1 : 2,
          i % 3 ? 1 : 2,
        )
      }
    }
    const resize = new ResizeObserver(draw)
    resize.observe(el)
    return () => resize.disconnect()
  }, [])
  return <canvas ref={ref} className="signal" aria-hidden="true" />
}
