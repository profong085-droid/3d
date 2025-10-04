// File: App.jsx
import React, { useState, useRef, useEffect, Suspense } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { 
  OrbitControls, 
  Environment, 
  useGLTF, 
  useAnimations,
  useProgress,
  Html,
  PerspectiveCamera
} from '@react-three/drei';
import { gsap } from 'gsap';
import './App.css';

// =============================================
// 🎯 MODEL DATABASE - កែប្រែត្រង់នេះងាយជាងគេ
// =============================================

const MODEL_DATABASE = {
  model1: { 
    path: "/models/character.glb",
    title: "3D Character Model",
    description: "High-quality character model with PBR materials and realistic textures.",
    scale: 1,
    position: [0, 0, 0]
  },
  model2: { 
    path: "/models/architecture.glb", 
    title: "Architectural Design",
    description: "Modern architectural visualization with detailed interior and exterior.",
    scale: 0.8,
    position: [0, -1, 0]
  },
  model3: { 
    path: "/models/vehicle.glb",
    title: "Vehicle Design", 
    description: "Sports car model with reflective materials and detailed mechanics.",
    scale: 1.2,
    position: [0, 0, 0]
  }
};

// =============================================
// 🎯 HOTSPOT CONFIGURATION - កំណត់ចំណុចអន្តរកម្ម
// =============================================

const HOTSPOT_CONFIG = [
  {
    id: 1,
    position: [1, 2, 0],
    title: "Design Details",
    description: "Detailed design features and specifications"
  },
  {
    id: 2, 
    position: [-1, 1, 1],
    title: "Material Quality", 
    description: "High-quality materials and textures"
  },
  {
    id: 3,
    position: [0, 0.5, 1.5],
    title: "Technical Specs",
    description: "Polygon count: 15K | Textures: 4K"
  }
];

// =============================================
// 🎯 CUSTOM HOOKS - ហុកសំរាប់ការគ្រប់គ្រង State
// =============================================

const useModelLoader = () => {
  const [loadedModels, setLoadedModels] = useState(new Map());
  
  const preloadModel = async (modelPath) => {
    if (loadedModels.has(modelPath)) {
      return loadedModels.get(modelPath);
    }
    
    try {
      const model = await useGLTF.preload(modelPath);
      setLoadedModels(prev => new Map(prev.set(modelPath, model)));
      return model;
    } catch (error) {
      console.error('Failed to load model:', error);
      return null;
    }
  };

  return { preloadModel, loadedModels };
};

const useAnimation = () => {
  const animateCamera = (camera, targetPosition, duration = 1) => {
    gsap.to(camera.position, {
      x: targetPosition[0],
      y: targetPosition[1],
      z: targetPosition[2],
      duration,
      ease: "power2.inOut"
    });
  };

  const fadeInElement = (elementRef, duration = 0.8) => {
    if (!elementRef.current) return;
    
    gsap.fromTo(elementRef.current, 
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration, ease: "power2.out" }
    );
  };

  return { animateCamera, fadeInElement };
};

// =============================================
// 🎯 3D COMPONENTS - Components សំរាប់ 3D Scene
// =============================================

const ModelViewer = ({ modelPath, scale = 1, position = [0, 0, 0] }) => {
  const groupRef = useRef();
  const { scene, animations } = useGLTF(modelPath);
  const { actions } = useAnimations(animations, groupRef);

  useEffect(() => {
    if (!scene) return;

    scene.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        child.material.envMapIntensity = 0.8;
        child.frustumCulled = true;
      }
    });

    if (animations.length > 0 && actions[animations[0].name]) {
      actions[animations[0].name].play();
    }

    return () => {
      // Cleanup animations
      Object.values(actions).forEach(action => action.stop());
    };
  }, [scene, animations, actions]);

  return (
    <primitive 
      ref={groupRef} 
      object={scene} 
      scale={scale}
      position={position}
    />
  );
};

const CameraController = () => {
  const controlsRef = useRef();
  
  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={true}
      enableZoom={true}
      enableRotate={true}
      minDistance={1}
      maxDistance={20}
      dampingFactor={0.05}
      autoRotate={false}
      autoRotateSpeed={1}
      touches={{
        ONE: 'ROTATE',
        TWO: 'DOLLY_PAN'
      }}
    />
  );
};

const InteractiveHotspots = ({ hotspots = [] }) => {
  const [activeHotspot, setActiveHotspot] = useState(null);
  
  return (
    <group>
      {hotspots.map((hotspot) => (
        <Html
          key={hotspot.id}
          position={hotspot.position}
          wrapperClass="hotspot-wrapper"
          distanceFactor={10}
        >
          <div 
            className={`hotspot ${activeHotspot === hotspot.id ? 'active' : ''}`}
            onMouseEnter={() => setActiveHotspot(hotspot.id)}
            onMouseLeave={() => setActiveHotspot(null)}
            onClick={(e) => {
              e.stopPropagation();
              setActiveHotspot(activeHotspot === hotspot.id ? null : hotspot.id);
            }}
          >
            <div className="hotspot-marker">
              <span>+</span>
            </div>
            {activeHotspot === hotspot.id && (
              <div className="hotspot-tooltip">
                <h4>{hotspot.title}</h4>
                <p>{hotspot.description}</p>
              </div>
            )}
          </div>
        </Html>
      ))}
    </group>
  );
};

const ThreeScene = ({ 
  currentModel, 
  onLoadingProgress, 
  onLoadingComplete 
}) => {
  const sceneRef = useRef();
  const { progress } = useProgress();
  const { camera } = useThree();
  const { animateCamera } = useAnimation();

  useEffect(() => {
    onLoadingProgress(progress);
    if (progress === 100) {
      setTimeout(onLoadingComplete, 800);
    }
  }, [progress, onLoadingProgress, onLoadingComplete]);

  useFrame((state, delta) => {
    if (sceneRef.current) {
      // Subtle auto-rotation when no interaction
      sceneRef.current.rotation.y += delta * 0.1;
    }
  });

  return (
    <group ref={sceneRef}>
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 10, 5]}
        intensity={1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-far={50}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <pointLight position={[-10, -10, -10]} intensity={0.5} />
      
      <Environment 
        files="/models/environment.hdr"
        background
        blur={0.5}
      />
      
      <ModelViewer 
        modelPath={currentModel.path} 
        scale={currentModel.scale}
        position={currentModel.position}
      />
      
      <InteractiveHotspots hotspots={HOTSPOT_CONFIG} />
      <CameraController />
    </group>
  );
};

// =============================================
// 🎯 UI COMPONENTS - Components សំរាប់ User Interface
// =============================================

const LoadingScreen = ({ progress }) => {
  const loadingRef = useRef();
  const progressRef = useRef();
  const numberRef = useRef();
  const { fadeInElement } = useAnimation();

  useEffect(() => {
    if (progressRef.current) {
      gsap.to(progressRef.current, {
        width: `${progress}%`,
        duration: 0.5,
        ease: 'power2.out'
      });
    }

    if (numberRef.current) {
      gsap.to(numberRef.current, {
        innerText: Math.round(progress),
        duration: 0.5,
        snap: { innerText: 1 },
        ease: 'power2.out'
      });
    }

    fadeInElement(loadingRef);

    if (progress === 100) {
      gsap.to(loadingRef.current, {
        opacity: 0,
        duration: 0.8,
        delay: 0.5,
        onComplete: () => {
          if (loadingRef.current) {
            loadingRef.current.style.display = 'none';
          }
        }
      });
    }
  }, [progress, fadeInElement]);

  return (
    <div ref={loadingRef} className="loading-screen">
      <div className="loading-content">
        <h1>3D Portfolio</h1>
        <div className="progress-container">
          <div className="progress-bar">
            <div ref={progressRef} className="progress-fill"></div>
          </div>
          <div className="progress-text">
            <span ref={numberRef} className="progress-number">0</span>
            <span className="progress-percent">%</span>
          </div>
        </div>
        <p className="loading-text">Loading 3D Experience...</p>
      </div>
    </div>
  );
};

const PortfolioHeader = ({ models, currentModel, onModelChange }) => {
  const headerRef = useRef();
  const { fadeInElement } = useAnimation();

  useEffect(() => {
    fadeInElement(headerRef);
  }, [fadeInElement]);

  return (
    <header ref={headerRef} className="portfolio-header">
      <div className="logo">
        <h2>3D Portfolio</h2>
      </div>
      
      <nav className="navigation">
        {Object.keys(models).map((modelKey) => (
          <button
            key={modelKey}
            className={`nav-button ${
              currentModel === modelKey ? 'active' : ''
            }`}
            onClick={() => onModelChange(modelKey)}
          >
            {models[modelKey].title}
          </button>
        ))}
      </nav>

      <div className="header-info">
        <span>Drag to rotate • Scroll to zoom</span>
      </div>
    </header>
  );
};

const ModelInfoPanel = ({ currentModel }) => {
  const panelRef = useRef();
  const { fadeInElement } = useAnimation();

  useEffect(() => {
    fadeInElement(panelRef);
  }, [currentModel, fadeInElement]);

  if (!currentModel) return null;

  return (
    <div ref={panelRef} className="info-panel">
      <h3>{currentModel.title}</h3>
      <p>{currentModel.description}</p>
      <div className="model-stats">
        <span>Polygons: 15K</span>
        <span>Textures: 4K</span>
        <span>Format: GLB</span>
      </div>
    </div>
  );
};

const ControlPanel = ({ onResetView, onToggleAutoRotate }) => {
  const [autoRotate, setAutoRotate] = useState(false);

  const handleAutoRotate = () => {
    setAutoRotate(!autoRotate);
    onToggleAutoRotate(!autoRotate);
  };

  return (
    <div className="control-panel">
      <button className="control-btn" onClick={onResetView} title="Reset View">
        <span>⟳</span>
      </button>
      <button 
        className={`control-btn ${autoRotate ? 'active' : ''}`} 
        onClick={handleAutoRotate}
        title="Auto Rotate"
      >
        <span>↻</span>
      </button>
    </div>
  );
};

// =============================================
// 🎯 MAIN APP COMPONENT - Component ចម្បង
// =============================================

const App = () => {
  const [currentModelKey, setCurrentModelKey] = useState('model1');
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const controlsRef = useRef();

  const currentModel = MODEL_DATABASE[currentModelKey];

  const handleResetView = () => {
    // This would typically reset the camera controls
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const handleToggleAutoRotate = (enabled) => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = enabled;
    }
  };

  return (
    <div className="app-container">
      {isLoading && (
        <LoadingScreen progress={loadingProgress} />
      )}
      
      <PortfolioHeader 
        models={MODEL_DATABASE}
        currentModel={currentModelKey}
        onModelChange={setCurrentModelKey}
      />
      
      <div className="canvas-container">
        <Canvas
          shadows
          camera={{ position: [5, 5, 5], fov: 50 }}
          gl={{ 
            antialias: true,
            alpha: true,
            powerPreference: "high-performance"
          }}
          dpr={[1, 2]}
        >
          <Suspense fallback={null}>
            <ThreeScene 
              currentModel={currentModel}
              onLoadingProgress={setLoadingProgress}
              onLoadingComplete={() => setIsLoading(false)}
            />
          </Suspense>
        </Canvas>
      </div>
      
      <ModelInfoPanel currentModel={currentModel} />
      
      <ControlPanel 
        onResetView={handleResetView}
        onToggleAutoRotate={handleToggleAutoRotate}
      />
      
      <div className="mobile-hint">
        <span>👆 Touch and drag to rotate • Pinch to zoom</span>
      </div>
    </div>
  );
};

export default App;