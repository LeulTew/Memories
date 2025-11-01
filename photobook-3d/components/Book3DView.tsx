'use client'

import { useRef, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Environment, Text } from '@react-three/drei'
import * as THREE from 'three'
import { motion, AnimatePresence } from 'framer-motion'

interface Book3DViewProps {
  onOpen: () => void
  theme: 'light' | 'dark'
}

function Book3DModel({ 
  onOpen, 
  theme, 
  isAnimating, 
  onAnimationComplete 
}: { 
  onOpen: () => void
  theme: 'light' | 'dark'
  isAnimating: boolean
  onAnimationComplete: () => void
}) {
  const bookRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const { camera } = useThree()
  const animationProgress = useRef(0)
  const initialCameraPosition = useRef(new THREE.Vector3(5, 2, 8))
  const targetCameraPosition = useRef(new THREE.Vector3(0, 0, 5))
  const hasAnimated = useRef(false)

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto'
  }, [hovered])

  useEffect(() => {
    if (isAnimating) {
      animationProgress.current = 0
      hasAnimated.current = false
      initialCameraPosition.current.copy(camera.position)
    }
  }, [isAnimating, camera])

  // Animation and floating
  useFrame((state, delta) => {
    if (bookRef.current) {
      if (isAnimating && !hasAnimated.current) {
        // Camera zoom animation
        animationProgress.current += delta * 1.5 // Animation speed
        
        if (animationProgress.current < 1) {
          // Smooth easing for camera movement
          const t = animationProgress.current
          const eased = 1 - Math.pow(1 - t, 3) // Cubic ease-out
          
          camera.position.lerpVectors(
            initialCameraPosition.current,
            targetCameraPosition.current,
            eased
          )
          camera.lookAt(0, 0, 0)
          
          // Rotate book to face camera during zoom
          bookRef.current.rotation.y = THREE.MathUtils.lerp(
            Math.PI * 0.15,
            0,
            eased
          )
        } else if (!hasAnimated.current) {
          hasAnimated.current = true
          // Animation complete, trigger transition to page view
          setTimeout(() => {
            onAnimationComplete()
          }, 200)
        }
      } else if (!isAnimating && !hovered) {
        // Gentle floating animation when not animating
        bookRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.1 + Math.PI * 0.15
        bookRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.05
      }
    }
  })

  // Book dimensions
  const bookWidth = 3
  const bookHeight = 4
  const bookDepth = 0.5

  // Colors based on theme
  const coverColor = theme === 'dark' ? '#8B4513' : '#D2691E'
  const spineColor = theme === 'dark' ? '#654321' : '#8B4513'
  const pageColor = '#F5F5F5'

  const handleClick = () => {
    if (!isAnimating) {
      onOpen()
    }
  }

  return (
    <group
      ref={bookRef}
      onClick={handleClick}
      onPointerOver={() => !isAnimating && setHovered(true)}
      onPointerOut={() => setHovered(false)}
      scale={hovered && !isAnimating ? 1.05 : 1}
      rotation={[0, Math.PI * 0.15, 0]}
    >
      {/* Front Cover */}
      <mesh position={[bookDepth / 2, 0, 0]}>
        <boxGeometry args={[0.1, bookHeight, bookWidth]} />
        <primitive object={new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.6, metalness: 0.1 })} />
      </mesh>

      {/* Back Cover */}
      <mesh position={[-bookDepth / 2, 0, 0]}>
        <boxGeometry args={[0.1, bookHeight, bookWidth]} />
        <primitive object={new THREE.MeshStandardMaterial({ color: coverColor, roughness: 0.6, metalness: 0.1 })} />
      </mesh>

      {/* Spine */}
      <mesh position={[0, 0, -bookWidth / 2]}>
        <boxGeometry args={[bookDepth, bookHeight, 0.1]} />
        <primitive object={new THREE.MeshStandardMaterial({ color: spineColor, roughness: 0.7, metalness: 0.1 })} />
      </mesh>

      {/* Pages (showing from side) */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[bookDepth * 0.9, bookHeight * 0.95, bookWidth * 0.95]} />
        <primitive object={new THREE.MeshStandardMaterial({ color: pageColor, roughness: 0.8, metalness: 0.05 })} />
      </mesh>

      {/* Title on back cover (facing viewer) */}
      <Text
        position={[-bookDepth / 2 - 0.06, 0.8, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.5}
        fontWeight={700}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
      >
        Memories
      </Text>

      {/* Subtitle on back cover (facing viewer) */}
      <Text
        position={[-bookDepth / 2 - 0.06, 0.2, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.2}
        fontWeight={400}
        color="#FFFFFF"
        anchorX="center"
        anchorY="middle"
      >
        A Photo Journey
      </Text>

      {/* Decorative line on back cover */}
      <mesh position={[-bookDepth / 2 - 0.05, -0.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.2, 0.015]} />
        <primitive object={new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.6 })} />
      </mesh>

      {/* Ambient light for book */}
      <pointLight position={[2, 2, 2]} intensity={0.5} />
    </group>
  )
}

export default function Book3DView({ onOpen, theme }: Book3DViewProps) {
  const [isReady, setIsReady] = useState(false)
  const [isAnimating, setIsAnimating] = useState(false)

  useEffect(() => {
    // Delay to ensure proper initialization
    const timer = setTimeout(() => setIsReady(true), 300)
    return () => clearTimeout(timer)
  }, [])

  const handleBookClick = () => {
    setIsAnimating(true)
  }

  const handleAnimationComplete = () => {
    onOpen()
  }

  return (
    <div className="relative h-full w-full">
      <AnimatePresence>
        {!isReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 flex items-center justify-center"
            style={{ background: 'var(--bg-gradient-depth)' }}
          >
            <div className="text-center">
              <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-[var(--accent-warm)] border-t-transparent mx-auto" />
              <p style={{ color: 'var(--text-secondary)' }}>
                Preparing your 3D memory book...
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera zoom status overlay */}
      {isAnimating && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 z-5 pointer-events-none flex items-center justify-center"
        >
          <p
            className="text-lg font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Opening your memory book...
          </p>
        </motion.div>
      )}

      <Canvas
        camera={{ position: [5, 2, 8], fov: 45 }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <directionalLight position={[-10, -10, -5]} intensity={0.3} />
        
        <Suspense fallback={null}>
          <Book3DModel 
            onOpen={handleBookClick} 
            theme={theme} 
            isAnimating={isAnimating}
            onAnimationComplete={handleAnimationComplete}
          />
        </Suspense>
        
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 2}
          autoRotate={false}
          enabled={!isAnimating}
        />
        
        <Environment preset="sunset" />
      </Canvas>

      {/* Instructions */}
      {!isAnimating && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 text-center"
        >
          <p
            className="text-lg font-medium"
            style={{ color: 'var(--text-primary)' }}
          >
            Click the book to open and view your memories
          </p>
          <p
            className="mt-2 text-sm"
            style={{ color: 'var(--text-secondary)' }}
          >
            Drag to rotate
          </p>
        </motion.div>
      )}
    </div>
  )
}
