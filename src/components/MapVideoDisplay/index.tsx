import { forwardRef } from 'react';

export const MapVideoDisplay = forwardRef<HTMLVideoElement>((props, ref) => (
  <video
    {...props}
    ref={ref}
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
    }}
    muted
    loop
    playsInline
    crossOrigin="anonymous"
  ></video>
));
