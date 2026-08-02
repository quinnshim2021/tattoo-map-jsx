import React, { Suspense, useState, useRef, useEffect } from 'react';
import { Canvas, useLoader, useThree } from '@react-three/fiber';
import { Center, Decal, useTexture } from '@react-three/drei';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import * as THREE from 'three';

const AVAILABLE_PNG_STICKERS = [
  { id: 'tiger', name: 'Tiger', url: '/assets/tiger.png' },
  { id: 'snake', name: 'Snake', url: '/assets/snake.png' }
];

function Tattoo({ id, position, orientation, scale, rotation, isActive, textureUrl, onSelect }) {
  // FIX: Force a fallback string path instead of letting an undefined variable through
  const safeUrl = textureUrl || '/assets/tiger.png';
  const texture = useTexture(safeUrl);
  
  return (
    <Decal 
      position={position} 
      orientation={orientation} 
      rotation={[0, 0, rotation]} 
      scale={[scale, scale, scale]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
    >
      <meshBasicMaterial
        map={texture}
        transparent
        polygonOffset
        polygonOffsetFactor={-15} 
        color={isActive ? '#00ffd5' : '#ffffff'} 
      />
    </Decal>
  );
}


function Scene({ 
  modelRotation, setModelRotation, 
  tattoos, setTattoos, 
  selectedTattooId, setSelectedTattooId,
  activeStickerUrl
}) {
  const obj = useLoader(OBJLoader, '/assets/subject.obj');
  const meshRef = useRef();
  const { camera } = useThree();

  useEffect(() => {
    const handleKeyDown = (event) => {
      const step = 0.08;
      const zoomStep = 0.2;
      const moveStep = 0.03;

      // 1. Shift + Arrow Keys for Camera Zooming
      if (event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        if (event.key === 'ArrowUp') {
          camera.position.z = Math.max(1.5, camera.position.z - zoomStep);
        } else if (event.key === 'ArrowDown') {
          camera.position.z = Math.min(12.0, camera.position.z + zoomStep);
        }
        return;
      }

      // 2. Hotkeys for active sticker manipulation
      if (selectedTattooId !== null) {
        const key = event.key.toLowerCase();

        // SHIFT COMBINATIONS (Scale and Rotate)
        if (event.shiftKey) {
          if (key === 'q') {
            setTattoos(prev => prev.map(t => t.id === selectedTattooId ? { ...t, rotation: t.rotation - 0.1 } : t));
            return;
          }
          if (key === 'e') {
            setTattoos(prev => prev.map(t => t.id === selectedTattooId ? { ...t, rotation: t.rotation + 0.1 } : t));
            return;
          }
          if (key === 'w') {
            setTattoos(prev => prev.map(t => t.id === selectedTattooId ? { ...t, scale: Math.min(2.0, t.scale + 0.05) } : t));
            return;
          }
          if (key === 's') {
            setTattoos(prev => prev.map(t => t.id === selectedTattooId ? { ...t, scale: Math.max(0.1, t.scale - 0.05) } : t));
            return;
          }
        } 
        // STANDARD KEYPRESSES (Move sticker across skin surface)
        else {
          if (key === 'q' || key === 'e' || key === 'w' || key === 's') {
            setTattoos(prev => prev.map(t => {
              if (t.id !== selectedTattooId) return t;

              const currentPos = new THREE.Vector3(...t.position);
              const normal = new THREE.Vector3(...t.orientation).normalize();

              let upVector = new THREE.Vector3(0, 1, 0);
              if (Math.abs(normal.dot(upVector)) > 0.99) {
                upVector.set(0, 0, 1);
              }
              const rightVector = new THREE.Vector3().crossVectors(upVector, normal).normalize();
              upVector.crossVectors(normal, rightVector).normalize();

              if (key === 'q') currentPos.addScaledVector(rightVector, -moveStep);
              if (key === 'e') currentPos.addScaledVector(rightVector, moveStep);
              if (key === 'w') currentPos.addScaledVector(upVector, moveStep);
              if (key === 's') currentPos.addScaledVector(upVector, -moveStep);

              return { ...t, position: [currentPos.x, currentPos.y, currentPos.z] };
            }));
            return;
          }
        }
      }

      // 3. Arrow Keys for rotating model
            // 3. Normal Arrow Keys for rotating model
            if (!event.shiftKey) {
              if (event.key === 'ArrowLeft') {
                setModelRotation((p) => [p[0], p[1] - step, p[2]]);
              } else if (event.key === 'ArrowRight') {
                setModelRotation((p) => [p[0], p[1] + step, p[2]]);
              } else if (event.key === 'ArrowUp') {
                setModelRotation((p) => [p[0] - step, p[1], p[2]]);
              } else if (event.key === 'ArrowDown') {
                setModelRotation((p) => [p[0] + step, p[1], p[2]]);
              }
            }
      
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedTattooId, setModelRotation, setTattoos, camera]);

  let targetMesh = null;
  obj.traverse((child) => {
    if (child.isMesh && !targetMesh) targetMesh = child;
  });

  if (!targetMesh) return null;

  const handleMeshClick = (event) => {
    event.stopPropagation(); 
    window.focus();

    if (event.point && event.face && meshRef.current) {
      const localPoint = meshRef.current.worldToLocal(event.point.clone());
      const normal = event.face.normal.clone();

      const existingTattoo = tattoos.find(t => t.textureUrl === activeStickerUrl);

      if (existingTattoo) {
        setTattoos(prev => prev.map(t => t.id === existingTattoo.id ? {
          ...t,
          position: [localPoint.x, localPoint.y, localPoint.z],
          orientation: [normal.x, normal.y, normal.z]
        } : t));
        setSelectedTattooId(existingTattoo.id);
      } else {
        const newTattoo = {
          id: Date.now(),
          position: [localPoint.x, localPoint.y, localPoint.z],
          orientation: [normal.x, normal.y, normal.z],
          scale: 0.4,
          rotation: 0,
          textureUrl: activeStickerUrl 
        };
        setTattoos((prev) => [...prev, newTattoo]);
        setSelectedTattooId(newTattoo.id);
      }
    }
  };

  return (
    <group rotation={modelRotation}>
      <Center>
        <mesh
          ref={meshRef}
          geometry={targetMesh.geometry}
          material={targetMesh.material}
          onClick={handleMeshClick}
        >
          {tattoos.map((tattoo) => (
            <Tattoo 
              key={tattoo.id}
              id={tattoo.id}
              position={tattoo.position}
              orientation={tattoo.orientation}
              scale={tattoo.scale}
              rotation={tattoo.rotation}
              textureUrl={tattoo.textureUrl}
              isActive={tattoo.id === selectedTattooId}
              onSelect={setSelectedTattooId}
            />
          ))}
        </mesh>
      </Center>
    </group>
  );
}
export default function PolycamCanvasView() {
  const [modelRotation, setModelRotation] = useState([0, 0, 0]);
  const [tattoos, setTattoos] = useState([]);
  const [selectedTattooId, setSelectedTattooId] = useState(null);
  const [currentSelectedStickerUrl, setCurrentSelectedStickerUrl] = useState(AVAILABLE_PNG_STICKERS[0].url);


  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'cetner', width: '100%', height: '100%', background: '#111' }}>
      
      {/* UI Menu Overlay */}
      <div style={{ position: 'absolute', top: 20, left: 20, zIndex: 10, color: 'white', background: 'rgba(0,0,0,0.85)', padding: '20px', borderRadius: 12, fontFamily: 'sans-serif', width: '280px', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}>
        <h3 style={{ margin: '0 0 12px 0', color: '#00ffd5', borderBottom: '1px solid #333', paddingBottom: '6px' }}>Sticker Studio v9</h3>
        
        <label style={{ display: 'block', fontSize: '11px', color: '#aaa', marginBottom: '4px' }}>SELECT ACTIVE STICKER:</label>
        <select 
          value={currentSelectedStickerUrl}
          onChange={(e) => {
            const nextUrl = e.target.value;
            setCurrentSelectedStickerUrl(nextUrl);
            const matchingTattoo = tattoos.find(t => t.textureUrl === nextUrl);
            if (matchingTattoo) {
              setSelectedTattooId(matchingTattoo.id);
            } else {
              setSelectedTattooId(null);
            }
          }}
          style={{ width: '100%', padding: '8px', background: '#222', color: 'white', border: '1px solid #444', borderRadius: 6, marginBottom: '16px', cursor: 'pointer' }}
        >
          {AVAILABLE_PNG_STICKERS.map(sticker => (
            <option key={sticker.id} value={sticker.url}>{sticker.name}</option>
          ))}
        </select>

        {selectedTattooId && (
          <div style={{ background: '#1a1a1a', padding: '10px', borderRadius: 6, marginBottom: '15px', border: '1px solid #2a2a2a' }}>
            <span style={{ fontSize: '10px', color: '#00ffd5', display: 'block', fontWeight: 'bold', marginBottom: '6px' }}>ACTIVE STICKER HOTKEYS:</span>
            <p style={{ margin: '3px 0', fontSize: '12px' }}>⌨️ <b>W / S:</b> Move Sticker Up / Down</p>
            <p style={{ margin: '3px 0', fontSize: '12px' }}>⌨️ <b>Q / E:</b> Move Sticker Left / Right</p>
            <p style={{ margin: '3px 0', fontSize: '12px', color: '#ffb300' }}>⌨️ <b>Shift + W / S:</b> Scale Size Up / Down</p>
            <p style={{ margin: '3px 0', fontSize: '12px', color: '#ffb300' }}>⌨️ <b>Shift + Q / E:</b> Rotate Angle L / R</p>
          </div>
        )}

        <button 
          onClick={() => {
            setTattoos([]);
            setSelectedTattooId(null);
          }}
          style={{ width: '100%', padding: '8px', background: '#d32f2f', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
        >
          Clear All Tattoos
        </button>

        <div style={{ marginTop: '15px', borderTop: '1px solid #333', paddingTop: '10px', fontSize: '11px', color: '#999' }}>
          <p style={{ margin: '3px 0' }}>🎯 <b>Click Cow Skin:</b> Place / Move Selected Tattoo</p>
          <p style={{ margin: '3px 0' }}>⬅️ ➡️ ⬆️ ⬇️ <b>Arrows:</b> Rotate Main Asset</p>
          <p style={{ margin: '3px 0' }}>⌨️ <b>Shift + ⬆️/⬇️:</b> Adjust Zoom Distance</p>
        </div>
      </div>

      <Canvas camera={{ position: [0,0,3], fov: 50 }}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[5, 5, 5]} intensity={1} />
        <directionalLight position={[-5, 5, -5]} intensity={0.4} />
        
        <Suspense fallback={null}>
          <Scene 
            modelRotation={modelRotation} 
            setModelRotation={setModelRotation}
            tattoos={tattoos}
            setTattoos={setTattoos}
            selectedTattooId={selectedTattooId}
            setSelectedTattooId={setSelectedTattooId}
            activeStickerUrl={currentSelectedStickerUrl}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
