import { quay } from './quay.js'
import { paint } from './project.js'

let last, scene
self.onmessage = ({ data: { state, width, height, angle, quick } }) => {
  const id = JSON.stringify(state)
  if (id !== last) {
    scene = quay(state)
    last = id
  }
  const pixels = paint(scene, width, height, angle, quick)
  self.postMessage({ pixels, width, height }, [pixels.buffer])
}
