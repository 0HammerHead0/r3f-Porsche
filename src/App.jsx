import { Suspense, useState, useEffect } from 'react'
import { Canvas, useLoader } from '@react-three/fiber'
import Experience from './Experience.jsx'
import * as THREE from 'three'
import { getProject } from '@theatre/core'
import { SheetProvider } from '@theatre/r3f'
import statefinal from './state-final.json'
import { useGLTF } from '@react-three/drei'
import { porsche, vehicles, vehicleProps } from './vehicles'
import './style.css'
const demoSheet = getProject('Demo Project', { state: statefinal }).sheet('Demo Sheet')

function pixelRatio() {
  return Math.min(window.devicePixelRatio, 1.5, Math.sqrt(2100000 / (innerWidth * innerHeight)))
}

function loadVehicle(vehicle) {
  useGLTF.preload(vehicle.model, '/draco/', false)
  useLoader.preload(THREE.TextureLoader, vehicle.lightmaps)
}
loadVehicle(porsche)

function VehicleLinks({ vehicle }) {
  return (
    <>
      <a href={vehicle.build}>BUILD &amp; PRICE</a>
      <a href={vehicle.offers}>CURRENT OFFERS</a>
    </>
  )
}

VehicleLinks.propTypes = vehicleProps

function App() {
  const [vehicle, setVehicle] = useState(porsche)
  useEffect(() => {
    document.title = vehicle.year + ' ' + vehicle.name
  }, [vehicle])

  function selectVehicle(event, next) {
    event.currentTarget.closest('[popover]').hidePopover()
    if (next === vehicle) return
    loadVehicle(next)
    setVehicle(next)
  }

  const [dpr, setDpr] = useState(pixelRatio)
  useEffect(() => {
    const resize = () => setDpr(pixelRatio())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return (
    <>
      <div className="loading" role="status">
        Loading {vehicle.name}…
      </div>
      <header className="header">
        <a href={vehicle.home} target="_blank" rel="noreferrer">
          {vehicle === porsche ? (
            <img src="/porsche.svg" width="200" height="12" alt="Porsche" />
          ) : (
            <span className="mustang-brand">MUSTANG GT</span>
          )}
        </a>
        <nav aria-label={vehicle.name}>
          <VehicleLinks vehicle={vehicle} />
          {/* eslint-disable-next-line react/no-unknown-property -- native HTML popover attribute */}
          <button aria-label="Menu" popovertarget="garage-menu" />
          {/* eslint-disable-next-line react/no-unknown-property -- native HTML popover attribute */}
          <div id="garage-menu" popover="auto">
            <div className="car-selector" role="group" aria-label="Select car">
              <span>SELECT CAR</span>
              {vehicles.map((car) => (
                <button
                  key={car.model}
                  aria-pressed={vehicle === car}
                  onClick={(event) => selectVehicle(event, car)}
                >
                  {car.name}
                  <small>{car.year}</small>
                </button>
              ))}
            </div>
            <div className="compact-links">
              <VehicleLinks vehicle={vehicle} />
            </div>
            <a href={vehicle.details}>MODEL DETAILS ↗</a>
            <a href="/credits.txt" target="_blank" rel="noreferrer">
              CREDITS
            </a>
          </div>
        </nav>
      </header>
      <div className="circleScroll">
        <button className="knob" aria-label="Drag upward or press Enter to start the tour" />
        <div className="circle"></div>
      </div>
      <div className="closing">
        {vehicle === porsche ? (
          <>
            <div>
              SCULPTED FOR <i>SPEED</i>,<br />
              BORN TO <strong>DOMINATE</strong>.
            </div>
            <p>
              Porsche models are crafted for
              <br />
              precision, performance, and elegance.
            </p>
          </>
        ) : (
          <>
            <div>
              BUILT FOR <i>TORQUE</i>,<br />
              BORN TO <strong>RUN</strong>.
            </div>
            <p>
              The 2005 Mustang GT pairs a<br />
              4.6-liter V8 with a fastback silhouette.
            </p>
          </>
        )}
      </div>
      <footer className="footer">
        <a className="credits" href="/credits.txt" target="_blank" rel="noreferrer">
          CREDITS
        </a>
        <span className="hint">DRAG UP TO EXPLORE ↑</span>
        <a className="readMore" href={vehicle.details}>
          READ MORE ↗
        </a>
        <button className="reset">RESET</button>
      </footer>
      <Canvas
        onCreated={(state) => {
          state.gl.toneMapping = THREE.ReinhardToneMapping
        }}
        frameloop="demand"
        dpr={dpr}
        gl={{ antialias: false }}
      >
        <SheetProvider sheet={demoSheet}>
          <Suspense key={vehicle.model} fallback={null}>
            <Experience vehicle={vehicle} />
          </Suspense>
        </SheetProvider>
      </Canvas>
    </>
  )
}

export default App
