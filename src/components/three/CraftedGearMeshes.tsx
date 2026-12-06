import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { GearItem } from '../../types';
import {
  getGoggleLensTexture,
  getGoggleStrapTexture,
} from '../../three/gearTextures';
import {
  getGoggleLensGeometry,
  getHelmetShellGeometry,
  getPoleShaftGeometry,
} from '../../three/gearGeometries';

function materialPropsFromFinish(finish?: string): {
  roughness: number;
  metalness: number;
  clearcoat: number;
} {
  switch (finish) {
    case 'glossy':
      return { roughness: 0.16, metalness: 0.18, clearcoat: 0.92 };
    case 'metallic':
      return { roughness: 0.24, metalness: 0.78, clearcoat: 0.55 };
    case 'satin':
      return { roughness: 0.36, metalness: 0.12, clearcoat: 0.35 };
    case 'goretex_shell':
      return { roughness: 0.58, metalness: 0.05, clearcoat: 0.08 };
    default:
      return { roughness: 0.72, metalness: 0.04, clearcoat: 0.05 };
  }
}

/**
 * High-craft Snowboard Binding mesh supporting Classic 2-Strap, Step On, Rear-Entry, and Carbon Highback.
 */
export const CraftedSnowboardBindingMesh: React.FC<{
  item?: GearItem;
  position: [number, number, number];
  rotationY: number;
  scale?: number;
}> = ({ item, position, rotationY, scale = 1 }) => {
  const silhouette = item?.visual.silhouette ?? 'classic_strap';
  const primary = item?.visual.primaryColor ?? '#1a1b1e';
  const secondary = item?.visual.secondaryColor ?? '#475569';
  const accent = item?.visual.accentColor ?? '#f59e0b';
  const isStepOn = silhouette === 'step_on' || Boolean(item?.id.includes('stepon'));
  const isRearEntry = silhouette === 'rear_entry';
  const isCarbon = silhouette === 'carbon_highback';

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Sculpted Baseplate & EVA Footbed */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.136, 0.016, 0.236]} />
        <meshStandardMaterial color={primary} roughness={0.38} metalness={isCarbon ? 0.55 : 0.22} />
      </mesh>
      <mesh position={[0, 0.022, 0.006]}>
        <boxGeometry args={[0.118, 0.008, 0.21]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>
      {/* Center 4x2 Mounting Disc */}
      <mesh position={[0, 0.027, 0]}>
        <cylinderGeometry args={[0.042, 0.042, 0.004, 18]} />
        <meshStandardMaterial color={accent} roughness={0.35} metalness={0.5} />
      </mesh>

      {/* Curved Aluminum Heelcup Loop */}
      <mesh position={[0, 0.038, -0.052]} rotation={[Math.PI / 2, 0, Math.PI]} castShadow>
        <torusGeometry args={[0.068, 0.009, 10, 20, Math.PI]} />
        <meshStandardMaterial color={secondary} roughness={0.25} metalness={0.78} />
      </mesh>

      {/* Contoured Asymmetric Highback */}
      <group position={[0, 0.115, -0.108]} rotation={[-0.18, 0, 0]}>
        {isStepOn || isCarbon ? (
          <>
            {/* Dual Skeleton Struts + Top Spine Cup (Kickback Hammock Style) */}
            {[-0.044, 0.044].map((hx, idx) => (
              <mesh key={idx} position={[hx, -0.01, 0]} castShadow>
                <boxGeometry args={[0.026, 0.175, 0.014]} />
                <meshStandardMaterial color={primary} roughness={0.28} metalness={isCarbon ? 0.65 : 0.25} />
              </mesh>
            ))}
            <mesh position={[0, 0.068, 0.004]} castShadow>
              <boxGeometry args={[0.122, 0.036, 0.016]} />
              <meshStandardMaterial color={primary} roughness={0.28} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.012, 0.010]}>
              <boxGeometry args={[0.072, 0.095, 0.008]} />
              <meshStandardMaterial color={accent} roughness={0.55} />
            </mesh>
          </>
        ) : (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.124, 0.182, 0.016]} />
              <meshStandardMaterial color={primary} roughness={0.34} metalness={0.24} />
            </mesh>
            <mesh position={[0, 0.038, 0.010]}>
              <boxGeometry args={[0.092, 0.072, 0.006]} />
              <meshStandardMaterial color={secondary} roughness={0.78} />
            </mesh>
          </>
        )}
        {/* Forward-Lean Adjuster Block on Rear of Highback */}
        <mesh position={[0, -0.048, -0.012]}>
          <boxGeometry args={[0.034, 0.042, 0.012]} />
          <meshStandardMaterial color={accent} roughness={0.3} metalness={0.65} />
        </mesh>
      </group>

      {isStepOn ? (
        <>
          {/* Step On Rear Heel-Cleat Lock Lever & Side Toe Latches */}
          <mesh position={[0, 0.056, -0.125]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.042, 0.036, 0.018]} />
            <meshStandardMaterial color={accent} metalness={0.72} roughness={0.22} />
          </mesh>
          {[-0.070, 0.070].map((lx, idx) => (
            <mesh key={idx} position={[lx, 0.042, 0.062]} castShadow>
              <boxGeometry args={[0.014, 0.028, 0.042]} />
              <meshStandardMaterial color={accent} metalness={0.75} roughness={0.22} />
            </mesh>
          ))}
        </>
      ) : isRearEntry ? (
        <>
          {/* Rear-Entry Twin Stainless Steel Stay Cables + Fusion Bridged Pad */}
          {[-0.068, 0.068].map((cx, idx) => (
            <mesh key={idx} position={[cx, 0.072, -0.042]} rotation={[0.92, 0, 0]}>
              <cylinderGeometry args={[0.0035, 0.0035, 0.16, 8]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
            </mesh>
          ))}
          <mesh position={[0, 0.068, 0.036]} rotation={[Math.PI * 0.42, 0, 0]} castShadow>
            <torusGeometry args={[0.068, 0.024, 10, 18, Math.PI]} />
            <meshStandardMaterial color={secondary} roughness={0.55} />
          </mesh>
        </>
      ) : (
        <>
          {/* Arched 3D Hammock Ankle Strap + Metallic Aluminum Ratchet Buckle */}
          <group position={[0, 0.062, -0.006]} rotation={[0.35, 0, 0]}>
            <mesh castShadow>
              <torusGeometry args={[0.068, 0.018, 10, 18, Math.PI]} />
              <meshStandardMaterial color={secondary} roughness={0.48} />
            </mesh>
            <mesh position={[0.066, 0.036, 0.008]} rotation={[0, 0, -0.6]}>
              <boxGeometry args={[0.018, 0.034, 0.026]} />
              <meshStandardMaterial color={accent} metalness={0.85} roughness={0.18} />
            </mesh>
          </group>
          {/* Contoured Toe Cap Strap */}
          <mesh position={[0, 0.032, 0.088]} rotation={[0.25, 0, 0]} castShadow>
            <torusGeometry args={[0.064, 0.012, 8, 16, Math.PI]} />
            <meshStandardMaterial color={primary} roughness={0.52} />
          </mesh>
          <mesh position={[0.062, 0.048, 0.088]}>
            <boxGeometry args={[0.014, 0.022, 0.020]} />
            <meshStandardMaterial color={accent} metalness={0.8} roughness={0.22} />
          </mesh>
        </>
      )}
    </group>
  );
};

/**
 * Multi-part Alpine Ski Binding (Rail Plate, Toe Piece with AFD Wings, Rear Release Turret & Brake Prongs).
 */
export const CraftedSkiBindingMesh: React.FC<{
  accentColor?: string;
  position?: [number, number, number];
}> = ({ accentColor = '#ef4444', position = [0, 0.024, -0.02] }) => {
  return (
    <group position={position}>
      {/* Low-profile Integration Rail */}
      <mesh position={[0, 0.004, 0]} castShadow>
        <boxGeometry args={[0.066, 0.010, 0.36]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.55} />
      </mesh>
      {/* Front Toe Housing + AFD Wing Arms */}
      <group position={[0, 0.020, -0.14]}>
        <mesh castShadow>
          <boxGeometry args={[0.068, 0.028, 0.072]} />
          <meshStandardMaterial color="#18181b" roughness={0.3} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.016, -0.012]}>
          <boxGeometry args={[0.046, 0.008, 0.044]} />
          <meshStandardMaterial color={accentColor} roughness={0.25} metalness={0.65} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.038, -0.004, 0.018]} rotation={[0, side * 0.35, 0]}>
            <boxGeometry args={[0.014, 0.018, 0.036]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
          </mesh>
        ))}
      </group>
      {/* Rear Step-In Heel Turret + Dual Folded Ski Brakes */}
      <group position={[0, 0.024, 0.135]}>
        <mesh castShadow>
          <boxGeometry args={[0.062, 0.034, 0.088]} />
          <meshStandardMaterial color="#18181b" roughness={0.28} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.018, 0.048]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.040, 0.012, 0.048]} />
          <meshStandardMaterial color={accentColor} roughness={0.3} metalness={0.55} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.046, -0.008, 0.01]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.0032, 0.0032, 0.085, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.18} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/**
 * Multi-part Crafted Ski Helmet (5 Silhouettes: Brim Park, Aero Vent, Visor Shield, FIS Race, Backcountry Light).
 * Modeled canonically with front at +Z; flipped automatically when facingSign === -1.
 */
export const CraftedHelmetMesh: React.FC<{
  item?: GearItem;
  scale?: number;
  facingSign?: 1 | -1;
}> = ({ item, scale = 1, facingSign = -1 }) => {
  const silhouette = item?.visual.silhouette ?? 'aero_vent';
  const primary = item?.visual.primaryColor ?? '#f8fafc';
  const secondary = item?.visual.secondaryColor ?? '#1e293b';
  const accent = item?.visual.accentColor ?? '#f59e0b';
  const finishProps = materialPropsFromFinish(item?.visual.finish);

  const shellGeo = useMemo(() => getHelmetShellGeometry(silhouette), [silhouette]);
  const isBrim = silhouette === 'brim_park';
  const isAero = silhouette === 'aero_vent';
  const isVisor = silhouette === 'visor_shield';
  const isFis = silhouette === 'fis_race';
  const isBackcountry = silhouette === 'backcountry_light';

  return (
    <group
      rotation={[0, facingSign === -1 ? Math.PI : 0, 0]}
      scale={[scale, scale, scale]}
    >
      {/* Sculpted Primary Outer Shell */}
      <mesh geometry={shellGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={primary}
          roughness={finishProps.roughness}
          metalness={finishProps.metalness}
          clearcoat={finishProps.clearcoat}
          clearcoatRoughness={0.12}
        />
      </mesh>

      {/* Contrast Micro-Gasket Lower Rim Ring aligned flush to elliptical shell lip */}
      <mesh position={[0, -0.010, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.99, 1.07, 1.0]}>
        <torusGeometry args={[0.1475, 0.005, 8, 36]} />
        <meshStandardMaterial color={secondary} roughness={0.65} />
      </mesh>

      {/* Flush Curved Dome Accent Spine hugging shell curvature */}
      <mesh
        position={[0, 0.002, 0]}
        rotation={[0, Math.PI / 2, Math.PI * 0.22]}
        scale={[1.07, 0.935, 1.0]}
      >
        <torusGeometry args={[0.148, isAero ? 0.006 : 0.0075, 8, 24, Math.PI * 0.56]} />
        <meshStandardMaterial color={accent} roughness={0.34} metalness={0.35} />
      </mesh>

      {isAero && (
        <>
          {/* Flush Longitudinal Air-Vent Louvers + Slider Handle */}
          {[-0.036, 0.036].map((vx, i) => (
            <mesh key={i} position={[vx, 0.126, 0.016]} rotation={[0.14, 0, 0]}>
              <boxGeometry args={[0.013, 0.006, 0.095]} />
              <meshStandardMaterial color="#0f172a" roughness={0.82} />
            </mesh>
          ))}
          <mesh position={[0, 0.138, 0.028]}>
            <boxGeometry args={[0.028, 0.007, 0.022]} />
            <meshStandardMaterial color={accent} metalness={0.75} roughness={0.22} />
          </mesh>
        </>
      )}

      {isBrim && (
        /* Sculpted Curved Crescent Sun Visor Brim flush at front +Z brow lip */
        <mesh
          position={[0, -0.006, 0.006]}
          rotation={[0.10, 0, 0]}
          scale={[0.99, 1.0, 1.07]}
          castShadow
        >
          <cylinderGeometry args={[0.146, 0.172, 0.012, 20, 1, true, -0.58, 1.16]} />
          <meshStandardMaterial color={secondary} roughness={0.45} metalness={0.15} side={THREE.DoubleSide} />
        </mesh>
      )}

      {isVisor && (
        /* Articulated Panoramic Flip-Down Tinted Visor + Alloy Hinge Pivots */
        <>
          {[-0.142, 0.142].map((hx, idx) => (
            <mesh key={idx} position={[hx, -0.012, 0.012]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.014, 0.014, 0.012, 12]} />
              <meshStandardMaterial color={accent} metalness={0.85} roughness={0.2} />
            </mesh>
          ))}
          <mesh position={[0, -0.022, 0.106]} scale={[1.48, 1.18, 1.38]}>
            <primitive object={getGoggleLensGeometry('spherical')} attach="geometry" />
            <meshPhysicalMaterial
              color={accent}
              roughness={0.08}
              metalness={0.82}
              clearcoat={1}
              iridescence={0.65}
              iridescenceIOR={1.45}
            />
          </mesh>
        </>
      )}

      {isFis && (
        /* Hardened Full-Ear Slalom Armor + Temple Chin-Guard Mounts */
        <>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.146, -0.038, 0.015]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.009, 0.009, 0.014, 10]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.15} />
            </mesh>
          ))}
        </>
      )}

      {isBackcountry && (
        /* Ultralight Touring Headlamp Keeper Clips */
        <>
          {[-0.082, 0.082].map((cx, i) => (
            <mesh key={i} position={[cx, 0.048, 0.132]} rotation={[-0.35, 0, 0]}>
              <boxGeometry args={[0.012, 0.022, 0.012]} />
              <meshStandardMaterial color={accent} roughness={0.4} />
            </mesh>
          ))}
        </>
      )}

      {/* Contoured Padded Ear Pads */}
      {!isFis &&
        [-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.136, -0.056, -0.012]}
            scale={[0.38, 0.96, 0.78]}
            castShadow
          >
            <sphereGeometry args={[0.044, 14, 12]} />
            <meshStandardMaterial color="#181a1f" roughness={0.86} />
          </mesh>
        ))}

      {/* Rear Goggle Strap Keepers & BOA Fit Micro-Dial at -Z */}
      <mesh position={[0, -0.015, -0.156]}>
        <boxGeometry args={[0.024, 0.044, 0.014]} />
        <meshStandardMaterial color={accent} roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, -0.068, -0.145]} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.014, 14]} />
        <meshStandardMaterial color={accent} metalness={0.75} roughness={0.22} />
      </mesh>
    </group>
  );
};

/**
 * Multi-part Crafted Ski Goggles (Spherical / Cylindrical / Toric / Retro Framed + Iridescent Mirror + Woven Strap).
 * Modeled canonically with front lens at +Z; flipped via facingSign === -1.
 */
export const CraftedGogglesMesh: React.FC<{
  item?: GearItem;
  inHelmet?: boolean;
  onEyes?: boolean;
  strapRadius?: number;
  lensScale?: number;
  facingSign?: 1 | -1;
}> = ({
  item,
  inHelmet = false,
  onEyes = true,
  strapRadius = 0.118,
  lensScale = 1,
  facingSign = -1,
}) => {
  const shape = item?.visual.lensSpec?.lensShape ?? 'spherical';
  const silhouette = item?.visual.silhouette ?? 'frameless_spherical';
  const isRetro = silhouette === 'retro_framed';

  const frameColor = item?.visual.primaryColor ?? '#181a1d';
  const accentColor = item?.visual.accentColor ?? item?.visual.secondaryColor ?? '#f97316';
  const mirrorColor = item?.visual.lensSpec?.mirrorColor ?? '#ff5722';

  const lensGeo = useMemo(() => getGoggleLensGeometry(shape), [shape]);
  const lensTex = useMemo(() => (item ? getGoggleLensTexture(item) : undefined), [item]);
  const strapTex = useMemo(() => (item ? getGoggleStrapTexture(item) : undefined), [item]);

  const effectiveStrapR = strapRadius * (inHelmet ? 1.06 : 1.0);
  const lensZ = effectiveStrapR * 0.94;

  return (
    <group rotation={[0, facingSign === -1 ? Math.PI : 0, 0]}>
      <group rotation={[onEyes ? 0.04 : -0.46, 0, 0]}>
        {/* Woven Jacquard Elastic Strap wrapping around head/helmet */}
        <mesh rotation={[0, -Math.PI * 0.5, 0]}>
          <cylinderGeometry args={[effectiveStrapR, effectiveStrapR, 0.038 * lensScale, 32, 1, true]} />
          <meshStandardMaterial
            map={strapTex}
            color={strapTex ? '#ffffff' : frameColor}
            roughness={0.86}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Dual Temple Metallic Strap Buckle Clips */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (effectiveStrapR + 0.002), 0, -0.02]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <boxGeometry args={[0.042 * lensScale, 0.008 * lensScale, 0.018 * lensScale]} />
            <meshStandardMaterial color={accentColor} metalness={0.82} roughness={0.24} />
          </mesh>
        ))}

        {/* Sculpted TPU Chassis + Plush Vent Foam Frame */}
        <group position={[0, 0, lensZ]} scale={[lensScale, lensScale, lensScale]}>
          <mesh
            geometry={lensGeo}
            position={[0, 0, -0.006]}
            scale={[isRetro ? 1.09 : 1.04, isRetro ? 1.12 : 1.05, 0.96]}
            castShadow
          >
            <meshStandardMaterial color={frameColor} roughness={0.55} metalness={0.12} side={THREE.DoubleSide} />
          </mesh>

          {/* Clearcoat Fresnel Iridescent Mirror Lens */}
          <mesh geometry={lensGeo} position={[0, 0, 0.003]} castShadow>
            <meshPhysicalMaterial
              map={lensTex}
              color={lensTex ? '#ffffff' : mirrorColor}
              emissive={mirrorColor}
              emissiveIntensity={0.08}
              roughness={0.07}
              metalness={0.88}
              clearcoat={1.0}
              clearcoatRoughness={0.04}
              iridescence={0.68}
              iridescenceIOR={1.45}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/**
 * Multi-part Crafted Ski Pole (Contoured Pistol Grip, Wrist Loop, Straight or GS S-Curved Shaft, Lock Clamp & Basket).
 */
export const CraftedSkiPoleMesh: React.FC<{ item?: GearItem; length?: number }> = ({
  item,
  length = 1.08,
}) => {
  const silhouette = item?.visual.silhouette ?? 'alpine_straight';
  const primary = item?.visual.primaryColor ?? '#18181b';
  const secondary = item?.visual.secondaryColor ?? '#334155';
  const accent = item?.visual.accentColor ?? '#f59e0b';
  const isCurvedGs = silhouette === 'race_gs_curved';
  const isTouring = silhouette === 'telescopic_touring';
  const isCarbon = silhouette === 'carbon_ultralight';

  const shaftGeo = useMemo(() => getPoleShaftGeometry(length, isCurvedGs), [length, isCurvedGs]);

  return (
    <group>
      {/* Ergonomic Pistol Grip & Release Cap */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <cylinderGeometry args={[0.017, 0.014, 0.135, 12]} />
        <meshStandardMaterial color={secondary} roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.072, 0.006]}>
        <boxGeometry args={[0.028, 0.022, 0.034]} />
        <meshStandardMaterial color={accent} roughness={0.42} metalness={0.35} />
      </mesh>
      {/* Woven Wrist Strap Loop */}
      <mesh position={[0, 0.032, 0.022]} rotation={[0.4, 0, 0]}>
        <torusGeometry args={[0.028, 0.0045, 6, 16, Math.PI * 1.4]} />
        <meshStandardMaterial color={primary} roughness={0.82} />
      </mesh>

      {/* Straight Tapered or Giant Slalom S-Curved Aerodynamic Shaft */}
      <mesh geometry={shaftGeo} castShadow>
        <meshStandardMaterial
          color={primary}
          metalness={isCarbon ? 0.35 : 0.72}
          roughness={isCarbon ? 0.42 : 0.24}
        />
      </mesh>

      {/* Extended Foam Grip for Backcountry Touring OR FlickLock External Metal Clamp */}
      {isTouring && (
        <>
          <mesh position={[0, -0.15, 0]}>
            <cylinderGeometry args={[0.013, 0.012, 0.16, 10]} />
            <meshStandardMaterial color="#1f2937" roughness={0.88} />
          </mesh>
          <mesh position={[0, -length * 0.48, 0]}>
            <cylinderGeometry args={[0.0125, 0.0125, 0.028, 12]} />
            <meshStandardMaterial color={accent} metalness={0.85} roughness={0.2} />
          </mesh>
        </>
      )}

      {/* Lower Graphic Accent Sleeve */}
      <mesh position={[0, -length * 0.74, 0]}>
        <cylinderGeometry args={[0.0092, 0.0085, 0.11, 10]} />
        <meshStandardMaterial color={accent} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Snow Basket (Wide Powder Wheel / Racing Cone / Piste Basket) */}
      <mesh position={[0, -length + 0.058, 0]} castShadow>
        <cylinderGeometry
          args={[
            isTouring ? 0.056 : isCurvedGs ? 0.028 : 0.042,
            isTouring ? 0.060 : isCurvedGs ? 0.036 : 0.046,
            isCurvedGs ? 0.018 : 0.010,
            16,
          ]}
        />
        <meshStandardMaterial color={secondary} roughness={0.55} />
      </mesh>

      {/* Carbide Ice Tip Ferrule */}
      <mesh position={[0, -length + 0.015, 0]}>
        <coneGeometry args={[0.0065, 0.045, 8]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
      </mesh>
    </group>
  );
};
