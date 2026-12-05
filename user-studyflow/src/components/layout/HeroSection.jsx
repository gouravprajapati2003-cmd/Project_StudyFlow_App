import { useRef } from 'react'
import { motion } from 'framer-motion'
import { Canvas, useFrame } from '@react-three/fiber'
import { ContactShadows, Environment } from '@react-three/drei'
import {
  ArrowRight,
  Play,
  Sparkles,
  BookOpen,
  Clock3,
  Target
} from 'lucide-react'

// ========================================
// 3D STUDY WORKSPACE
// PEACH + CORAL + TEAL THEME
// ========================================

const StudyWorkspace = () => {
  const sceneRef = useRef()
  const elapsedTime = useRef(0)

  // Use R3F delta instead of state.clock.elapsedTime
  useFrame((_, delta) => {
    elapsedTime.current += delta

    if (sceneRef.current) {
      sceneRef.current.rotation.y = Math.sin(elapsedTime.current * 0.25) * 0.035
    }
  })

  return (
    <group ref={sceneRef}>
      {/* DESK TOP */}
      <mesh position={[0, -1.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 0.18, 2.5]} />
        <meshStandardMaterial color='#F3C8B8' roughness={0.48} />
      </mesh>

      {/* DESK FRONT EDGE */}
      <mesh position={[0, -1.24, 1.23]}>
        <boxGeometry args={[5.2, 0.08, 0.08]} />
        <meshStandardMaterial color='#E97860' />
      </mesh>

      {/* DESK LEGS */}
      {[-2.15, 2.15].map(x => (
        <mesh key={x} position={[x, -2.05, 0]}>
          <boxGeometry args={[0.14, 1.65, 0.14]} />
          <meshStandardMaterial color='#C78F7E' />
        </mesh>
      ))}

      {/* MONITOR BODY */}
      <group position={[-0.25, -0.05, -0.65]}>
        <mesh castShadow>
          <boxGeometry args={[2.35, 1.65, 0.13]} />
          <meshStandardMaterial
            color='#51413F'
            metalness={0.35}
            roughness={0.3}
          />
        </mesh>

        {/* SCREEN */}
        <mesh position={[0, 0, 0.075]}>
          <boxGeometry args={[2.18, 1.47, 0.015]} />
          <meshStandardMaterial
            color='#FFF8F4'
            emissive='#F3C8B8'
            emissiveIntensity={0.12}
          />
        </mesh>

        {/* SCREEN UI HEADER */}
        <mesh position={[0, 0.57, 0.09]}>
          <boxGeometry args={[1.95, 0.12, 0.01]} />
          <meshBasicMaterial color='#E97860' />
        </mesh>

        {/* SCREEN UI SIDEBAR */}
        <mesh position={[-0.78, -0.08, 0.09]}>
          <boxGeometry args={[0.34, 0.95, 0.01]} />
          <meshBasicMaterial color='#FBE2D8' />
        </mesh>

        {/* SCREEN UI CARDS */}
        {[-0.25, 0.35].map(x => (
          <mesh key={x} position={[x, 0.2, 0.09]}>
            <boxGeometry args={[0.65, 0.42, 0.01]} />
            <meshBasicMaterial color='#F3C8B8' />
          </mesh>
        ))}

        {/* SCREEN UI PROGRESS BAR */}
        <mesh position={[0.28, -0.38, 0.09]}>
          <boxGeometry args={[1.1, 0.09, 0.01]} />
          <meshBasicMaterial color='#168F83' />
        </mesh>

        {/* MONITOR STAND */}
        <mesh position={[0, -0.94, -0.03]}>
          <boxGeometry args={[0.22, 0.55, 0.18]} />
          <meshStandardMaterial color='#B77B6B' />
        </mesh>

        <mesh position={[0, -1.19, 0.02]}>
          <boxGeometry args={[0.85, 0.09, 0.5]} />
          <meshStandardMaterial color='#B77B6B' />
        </mesh>
      </group>

      {/* KEYBOARD */}
      <group position={[-0.15, -1.02, 0.75]} rotation={[-0.08, 0, 0]}>
        <mesh>
          <boxGeometry args={[1.65, 0.08, 0.55]} />
          <meshStandardMaterial color='#FFFAF7' roughness={0.4} />
        </mesh>

        {Array.from({ length: 3 }).map((_, row) =>
          Array.from({ length: 10 }).map((_, col) => (
            <mesh
              key={`${row}-${col}`}
              position={[-0.72 + col * 0.16, 0.047, -0.19 + row * 0.16]}
            >
              <boxGeometry args={[0.12, 0.025, 0.11]} />
              <meshStandardMaterial color='#E8B8A8' />
            </mesh>
          ))
        )}
      </group>

      {/* MOUSE */}
      <mesh position={[1.05, -1.02, 0.72]} rotation={[0, -0.2, 0]}>
        <capsuleGeometry args={[0.13, 0.17, 6, 12]} />
        <meshStandardMaterial color='#FFFAF7' />
      </mesh>

      {/* BOOK STACK */}
      <group position={[-1.95, -0.96, 0.48]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.9, 0.16, 0.72]} />
          <meshStandardMaterial color='#168F83' />
        </mesh>

        <mesh position={[0.04, 0.16, 0]} rotation={[0, 0.04, 0]}>
          <boxGeometry args={[0.92, 0.15, 0.72]} />
          <meshStandardMaterial color='#E97860' />
        </mesh>

        <mesh position={[-0.02, 0.31, 0]} rotation={[0, -0.04, 0]}>
          <boxGeometry args={[0.88, 0.14, 0.72]} />
          <meshStandardMaterial color='#F4C7A8' />
        </mesh>
      </group>

      {/* OPEN NOTEBOOK */}
      <group position={[1.85, -1.04, 0.45]} rotation={[0, -0.12, 0]}>
        <mesh>
          <boxGeometry args={[0.85, 0.045, 0.65]} />
          <meshStandardMaterial color='#FFFDF7' />
        </mesh>

        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.025, 0.015, 0.58]} />
          <meshStandardMaterial color='#D9A99A' />
        </mesh>

        {Array.from({ length: 4 }).map((_, i) => (
          <mesh key={i} position={[0, 0.04, -0.2 + i * 0.12]}>
            <boxGeometry args={[0.7, 0.008, 0.008]} />
            <meshBasicMaterial color='#E8B8A8' />
          </mesh>
        ))}
      </group>

      {/* PEN */}
      <mesh position={[2.15, -0.94, 0.85]} rotation={[0, 0, -0.3]}>
        <cylinderGeometry args={[0.025, 0.025, 0.55, 12]} />
        <meshStandardMaterial color='#E97860' metalness={0.5} />
      </mesh>

      {/* TABLE LAMP */}
      <group position={[2.15, -0.5, -0.55]}>
        <mesh position={[0, -0.53, 0]}>
          <cylinderGeometry args={[0.3, 0.35, 0.12, 32]} />
          <meshStandardMaterial color='#168F83' />
        </mesh>

        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.85, 16]} />
          <meshStandardMaterial color='#E97860' />
        </mesh>

        <mesh position={[0, 0.42, 0]}>
          <coneGeometry args={[0.38, 0.48, 32, 1, true]} />
          <meshStandardMaterial
            color='#F4C7A8'
            side={2}
            emissive='#F4C7A8'
            emissiveIntensity={0.15}
          />
        </mesh>

        <pointLight position={[0, 0.2, 0.25]} intensity={1.2} color='#FFE1C9' />
      </group>

      {/* PLANT POT */}
      <group position={[-2.05, -0.48, -0.55]}>
        <mesh position={[0, -0.38, 0]}>
          <cylinderGeometry args={[0.22, 0.16, 0.45, 24]} />
          <meshStandardMaterial color='#E9A18C' />
        </mesh>

        {/* PLANT STEMS */}
        {[0, 1, 2].map(i => (
          <mesh
            key={i}
            position={[(i - 1) * 0.1, 0.08 + i * 0.04, 0]}
            rotation={[0, 0, (i - 1) * 0.25]}
          >
            <cylinderGeometry args={[0.018, 0.025, 0.65, 10]} />
            <meshStandardMaterial color='#168F83' />
          </mesh>
        ))}

        {/* LEAVES */}
        {[-1, 0, 1].map(i => (
          <mesh
            key={i}
            position={[i * 0.15, 0.42, 0]}
            rotation={[0, 0, i * 0.5]}
          >
            <sphereGeometry args={[0.17, 16, 16]} />
            <meshStandardMaterial color='#42B99B' />
          </mesh>
        ))}
      </group>

      {/* CHAIR BACK */}
      <mesh position={[0, -0.1, -1.8]}>
        <boxGeometry args={[1.65, 1.9, 0.18]} />
        <meshStandardMaterial color='#D99582' roughness={0.5} />
      </mesh>

      {/* CHAIR SEAT */}
      <mesh position={[0, -1.1, -1.35]}>
        <boxGeometry args={[1.75, 0.2, 1]} />
        <meshStandardMaterial color='#F0B9A7' roughness={0.5} />
      </mesh>

      {/* CHAIR SUPPORT */}
      <mesh position={[0, -1.65, -1.35]}>
        <cylinderGeometry args={[0.07, 0.07, 0.9, 16]} />
        <meshStandardMaterial color='#A87D70' metalness={0.5} />
      </mesh>

      <mesh position={[0, -2.08, -1.35]}>
        <cylinderGeometry args={[0.5, 0.5, 0.08, 24]} />
        <meshStandardMaterial color='#A87D70' />
      </mesh>
    </group>
  )
}

// ========================================
// HERO SECTION
// ========================================

const HeroSection = () => {
  return (
    <section className='hero-section' id='home'>
      <div className='hero-background-glow'></div>

      <div className='container hero-container'>
        <div className='row align-items-center'>
          {/* LEFT CONTENT */}
          <motion.div
            className='col-lg-6 hero-content'
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <div className='hero-badge'>
              <Sparkles size={17} />
              Your Personal Learning Companion
            </div>

            <h1 className='hero-title'>
              Study Smarter.
              <br />
              <span className='gradient-text'>Achieve More.</span>
            </h1>

            <p className='hero-description'>
              Organize your study routine, manage your timetable, track your
              progress and achieve your academic goals with one smart platform.
            </p>

            <div className='hero-actions'>
              <a href='/register' className='hero-primary-btn'>
                Start Learning Free
                <ArrowRight size={19} />
              </a>

              <a href='#features' className='hero-demo-btn'>
                <span>
                  <Play size={17} fill='currentColor' />
                </span>
                Explore Features
              </a>
            </div>

            <div className='hero-highlights'>
              <div>
                <BookOpen size={20} />
                <span>Smart Study</span>
              </div>

              <div>
                <Clock3 size={20} />
                <span>Time Management</span>
              </div>

              <div>
                <Target size={20} />
                <span>Goal Tracking</span>
              </div>
            </div>
          </motion.div>

          {/* RIGHT 3D WORKSPACE */}
          <motion.div
            className='col-lg-6 hero-visual'
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1 }}
          >
            <div className='workspace-glow'></div>

            <Canvas
              camera={{
                position: [0, 2.2, 8],
                fov: 36
              }}
              dpr={[1, 1.5]}
              shadows='percentage'
              gl={{
                antialias: true,
                alpha: true
              }}
              style={{
                width: '100%',
                height: '590px'
              }}
            >
              <ambientLight intensity={1.4} />

              <directionalLight
                position={[4, 7, 5]}
                intensity={2.4}
                castShadow
                color='#FFF1E9'
              />

              <pointLight position={[-3, 3, 2]} color='#FFAD91' intensity={2} />

              <pointLight
                position={[3, 2, -2]}
                color='#69DDC9'
                intensity={1.5}
              />

              <StudyWorkspace />

              <ContactShadows
                position={[0, -2.15, 0]}
                opacity={0.3}
                scale={9}
                blur={2.5}
              />

              <Environment preset='city' />
            </Canvas>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

export default HeroSection

