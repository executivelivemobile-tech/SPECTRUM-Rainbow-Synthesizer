import { Surface } from './surface.js'
const surface = Object.create(Surface.prototype)
onmessage = ({ data }) => {
  if (data.target) {
    surface.el = data.target
    surface.g = data.target.getContext('2d', { alpha: false })
    return
  }
  if (data.size) {
    const [w, h, d] = data.size
    surface.w = w
    surface.h = h
    surface.el.width = w * d
    surface.el.height = h * d
    surface.g.setTransform(d, 0, 0, d, 0, 0)
    return
  }
  Object.assign(surface, data.state)
  surface.draw(...data.args)
  postMessage(true)
}
