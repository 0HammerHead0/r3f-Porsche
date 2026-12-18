import PropTypes from 'prop-types'
import { finishPorsche, finishMustang } from './paint'

export const porsche = {
  name: 'Porsche 911 GT3 RS',
  year: 2023,
  model: '/models/gt3-rs.glb',
  lightmaps: ['/textures/ground.webp', '/textures/walls.webp'],
  finish: finishPorsche,
  offset: 0.0205,
  font: '911',
  titleScale: 1,
  titles: ['UNLEASH the', 'THRILL', 'PORSCHE\n911', 'GT3 RS'],
  home: 'https://www.porsche.com/',
  build: 'https://www.porsche.com/usa/models/911/configure/',
  offers: 'https://finder.porsche.com/us/en-US/search/911?model=911',
  details: 'https://www.porsche.com/usa/models/911/911-gt3-rs/911-gt3-rs/',
}
const mustang = {
  name: 'Ford Mustang GT',
  year: 2005,
  model: '/models/mustang.glb',
  lightmaps: ['/textures/mustang-ground.webp', '/textures/mustang-walls.webp'],
  finish: finishMustang,
  offset: -0.006,
  font: 'TrinosStencil',
  titleScale: 0.72,
  titles: ['FEEL the', 'ROAR', 'FORD\nMUSTANG', 'GT'],
  home: 'https://www.ford.com/',
  build: 'https://www.ford.com/build-price/mustang/',
  offers: 'https://www.ford.com/cars/mustang/incentives-and-offers/',
  details: 'https://www.ford.com/cars/mustang/',
}

export const vehicles = [porsche, mustang]
export const vehicleProps = { vehicle: PropTypes.oneOf(vehicles).isRequired }
