import type { JSX } from 'react';
import { MathUtils } from 'three';
import type { Coords } from '@/hooks/useArjsLocation';

type XYZ = {
  x: number;
  y: number;
  z: number;
};

type Props = {
  position: XYZ;
  rotation: XYZ;
  width?: number;
  height?: number;
  orientation?: string;
  coords?: Coords;
};

export function WebappDebugMessage({
  position,
  rotation,
  width,
  height,
  orientation,
  coords,
}: Props): JSX.Element {
  return (
    <>
      <div
        style={{
          position: 'fixed',
          zIndex: 10,
          top: '3.5rem',
          margin: '1rem',
        }}
      >
        {coords != null && (
          <>
            <p>accuracy: {coords.accuracy}</p>
            <p>
              coords: ({coords.latitude.toFixed(2)},{' '}
              {coords.longitude.toFixed(2)}, {coords.altitude?.toFixed(2)})
            </p>
          </>
        )}
        <p>
          position: ({position.x.toFixed(2)}, {position.y.toFixed(2)},{' '}
          {position.z.toFixed(2)})
        </p>
        <p>
          rotation: ({MathUtils.radToDeg(rotation.x).toFixed(2)},{' '}
          {MathUtils.radToDeg(rotation.y).toFixed(2)},{' '}
          {MathUtils.radToDeg(rotation.z).toFixed(2)})
        </p>
        {width != null && <p>width: {width}</p>}
        {height != null && <p>height: {height}</p>}
        {orientation != null && <p>orientation: {orientation}</p>}
      </div>
    </>
  );
}
