// Keep the chart and slider responsive while redrawing. At most one frame
// waits in the queue. A drag uses a smaller buffer until the pointer lifts.
export function illustration(canvas, left, right) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const worker = new Worker(new URL('./render.js', import.meta.url), { type: 'module' })
  let angle = 0.39,
    drag,
    state,
    busy = false,
    pending,
    highlight
  const clamp = (a) => Math.min(0.83, Math.max(-0.83, a))
  function draw(quick = false) {
    if (!state || !canvas.clientWidth) return
    if (busy) {
      pending = { quick }
      return
    }
    const width = quick
      ? 395
      : Math.min(1490, Math.ceil(canvas.clientWidth * Math.max(2, window.devicePixelRatio)))
    const height = Math.round((width * canvas.clientHeight) / canvas.clientWidth)
    busy = true
    worker.postMessage({ state, width, height, angle, quick })
  }
  worker.onmessage = ({ data: { pixels, width, height } }) => {
    busy = false
    canvas.width = width
    canvas.height = height
    ctx.putImageData(new ImageData(pixels, width, height), 0, 0)
    if (pending) {
      const { quick } = pending
      pending = null
      draw(quick)
    }
  }
  worker.onerror = () => {
    canvas.hidden = true
    canvas.parentElement.style.background = 'center / contain no-repeat #389eb8 url(./demo/quay.png)'
    left.parentElement.hidden = true
    document.getElementById('date').textContent = 'Illustration · day 30'
  }
  function change(by) {
    angle = clamp(angle + by)
    draw()
  }
  left.onclick = () => change(-0.22)
  right.onclick = () => change(0.22)
  canvas.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return
    e.preventDefault()
    change(e.key === 'Home' ? 0.39 - angle : e.key === 'ArrowLeft' ? -0.13 : 0.13)
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, angle }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    angle = clamp(drag.angle + ((e.clientX - drag.x) * 2.5) / canvas.clientWidth)
    draw(true)
  }
  canvas.onlostpointercapture = () => {
    drag = null
    draw()
  }
  new ResizeObserver(() => draw()).observe(canvas)
  return (newState, quick = false) => {
    state = newState
    clearTimeout(highlight)
    draw(quick)
    if (quick) highlight = setTimeout(() => draw(), 230)
  }
}
