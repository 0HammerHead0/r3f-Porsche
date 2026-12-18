import { useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import Experience from './Experience.jsx'
import * as THREE from 'three'
import { getProject } from '@theatre/core'
import { SheetProvider } from '@theatre/r3f'
import statefinal from './state-final.json'
import './style.css'
const demoSheet = getProject('Demo Project', { state: statefinal }).sheet('Demo Sheet')

function pixelRatio() {
  return Math.min(window.devicePixelRatio, 1.5, Math.sqrt(2100000 / (innerWidth * innerHeight)))
}

function PorscheLinks() {
  return (
    <>
      <a href="https://www.porsche.com/usa/models/911/configure/">BUILD &amp; PRICE</a>
      <a href="https://finder.porsche.com/us/en-US/search/911?model=911">CURRENT OFFERS</a>
    </>
  )
}

function App() {
  const [dpr, setDpr] = useState(pixelRatio)
  useEffect(() => {
    const resize = () => setDpr(pixelRatio())
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  return (
    <>
      <div className="loading" role="status">
        Loading Porsche 911 GT3 RS…
      </div>
      <header className="header">
        <a href="https://www.porsche.com/" target="_blank" rel="noreferrer">
          <img src="/porsche.svg" width="200" height="12" alt="Porsche" />
        </a>
        <nav aria-label="Porsche">
          <PorscheLinks />
          {/* eslint-disable-next-line react/no-unknown-property -- native HTML popover attribute */}
          <button aria-label="Menu" popovertarget="porsche-menu">
            <svg width="50" height="10" viewBox="0 0 176 37" fill="currentColor" aria-hidden="true">
              <rect width="176" height="10" rx="5" />
              <rect y="27" width="176" height="10" rx="5" />
            </svg>
          </button>
          {/* eslint-disable-next-line react/no-unknown-property -- native HTML popover attribute */}
          <div id="porsche-menu" popover="auto">
            <PorscheLinks />
            <a href="https://www.porsche.com/usa/models/911/911-gt3-rs/911-gt3-rs/">911 GT3 RS</a>
            <a href="/credits.txt" target="_blank" rel="noreferrer">CREDITS</a>
          </div>
        </nav>
      </header>
      <div className="circleScroll">
        <button className="knob" aria-label="Drag upward or press Enter to start the tour" />
        <div className="circle"></div>
      </div>
      <div className="closing">
        <div>
          SCULPTED FOR <i>SPEED</i>,<br />
          BORN TO <strong>DOMINATE</strong>.
        </div>
        <p>
          Porsche models are crafted for
          <br />
          precision, performance, and elegance.
        </p>
      </div>
      <footer className="footer">
        <a className="credits" href="/credits.txt" target="_blank" rel="noreferrer">
          CREDITS
        </a>
        <span className="hint">DRAG UP TO EXPLORE ↑</span>
        <a className="readMore" href="https://www.porsche.com/usa/models/911/911-gt3-rs/911-gt3-rs/">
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
          <Experience />
        </SheetProvider>
      </Canvas>
    </>
  )
}

export default App
