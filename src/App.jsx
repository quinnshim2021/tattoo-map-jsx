import { useState } from 'react'
import './App.css'
import PolycamCanvasView from './PolycamCanvasView'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <PolycamCanvasView></PolycamCanvasView>
    </>
  )
}

export default App
