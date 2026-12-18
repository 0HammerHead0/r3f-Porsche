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
        <a className="brand" href="https://www.porsche.com/usa/models/911/911-gt3-rs/911-gt3-rs/">
          PORSCHE <b>911</b>
        </a>
        <span>2023 &nbsp; / &nbsp; GT3 RS</span>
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
