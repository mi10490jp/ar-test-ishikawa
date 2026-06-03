interface CameraIntrinsics {
  fx: number;
  fy: number;
  ox: number;
  oy: number;
}

export interface CamParams {
  videoWidth: number;
  videoHeight: number;
  pixelBuffer: Uint8Array;
  cameraIntrinsics: CameraIntrinsics;
}
export interface GlTextureRenderer {
  /**
   * Creates a pipeline module that draws the camera feed to the canvas.
   * @returns
   */
  pipelineModule: () => PipelineModule;
}

export interface XRScene {
  videoWidth?: number;
  videoHeight?: number;
  pixelBuffer?: Uint8Array;
  cameraIntrinsics?: { fx: number; fy: number; ox: number; oy: number };
}

export interface Threejs {
  xrScene: () => XRScene;
  pipelineModule: () => void;
}

export interface OnStartParams {
  canvas?: HTMLCanvasElement;
  GLctx?: WebGLRenderingContext;
  canvasWidth?: number;
  canvasHeight?: number;
}
export interface ProcessCpuResult {
  processCpuResult: any;
  reality: any;
  facecontroller: any;
  immersal: any;
}

export interface Camerapixelarray {
  rows: number;
  cols: number;
  rowBytes: number;
  pixels: Uint8Array;
  srcTex: any;
}

export interface ProcessGpuResult {
  processGpuResult: any;
  reality: any;
  gltexturerenderer: any;
  camerapixelarray: Camerapixelarray;
}

export interface FrameStartResult {
  textureWidth: number;
  textureHeight: number;
}
export interface OnUpdateParams {
  processCpuResult: ProcessCpuResult;
  processGpuResult: ProcessGpuResult;
  frameStartResult: FrameStartResult;
}

export interface PipelineModule {
  name: string;
  onStart?: (parameter: OnStartParams) => void;
  onUpdate?: (parameter: OnUpdateParams) => void;
  onRender?: () => void;
}

export interface XrControllerConfigure {
  /**
   * If true, turn off SLAM tracking for efficiency.
   * This needs to be done BEFORE XR8.run() is called.
   */
  disableWorldTracking?: boolean;

  /**
   * If true, lighting will be provided by
   * XR8.XrController.pipelineModule() as processCpuResult.reality.lighting
   */
  enableLighting?: boolean;

  /**
   * If true, worldPoints will be provided by
   * XR8.XrController.pipelineModule() as processCpuResult.reality.worldPoints.
   */
  enableWorldPoints?: boolean;

  /**
   * List of names of the image target to detect.
   * Can be modified at runtime.
   * Note: All currently active image targets will be replaced with the ones specified in this list.
   */
  imageTargets?: string[];

  // TODO
}

export interface UpdateCameraProjectionMatrixParameters {
  origin: { x: number; y: number; z: number };
  facing: { w: number; x: number; y: number; z: number };
}

export interface XrController {
  /**
   * Configures the processing performed
   * by XrController (some settings may have performance implications).
   * @param config
   * @returns
   */
  configure: (config: ConfigureParameters) => boolean;

  recenter: () => void;

  /**
   * Reset the scene's display geometry and the camera's starting position
   * in the scene. The display geometry is needed to properly overlay
   * the position of objects in the virtual scene on top of their corresponding
   * position in the camera image. The starting position specifies where
   * the camera will be placed and facing at the start of a session.
   * @param parameter
   * @returns
   */
  updateCameraProjectionMatrix: (
    parameter: UpdateCameraProjectionMatrixParameters,
  ) => void;

  /**
   * Creates a camera pipeline module that, when installed,
   * receives callbacks on when the camera has started,
   * camera proessing events, and other state changes.
   * These are used to calculate the camera's position.
   * @returns
   */
  pipelineModule: () => PipelineModule;
}

export interface CanvasScreenshotConfigure {
  maxDimension?: number;
  jpgCompression?: number;
}

export interface CanvasScreenshot {
  /**
   * Configures the expected result of canvas screenshots.
   * @param config
   * @returns
   */
  configure: (config: CanvasScreenshotConfigure) => void;

  /**
   * Creates a camera pipeline module that, when installed,
   * receives callbacks on when the camera has started
   * and when the canvas size has changed.
   * @returns
   */
  pipelineModule: () => void;

  /**
   * Returns a Promise that when resolved,
   * provides a buffer containing the JPEG compressed image.
   * When rejected, an error message is provided.
   * @returns
   */
  takeScreenshot: () => Promise<string>;
}
export interface CameraPixelArray {
  /**
   * @returns
   */
  pipelineModule: (options: {
    luminance?: boolean;
    maxDimension?: number;
    width?: number;
    height?: number;
  }) => PipelineModule;
}

export interface RunParameters {
  /**
   * The HTML Canvas that the camera feed will be drawn to.
   */
  canvas: HTMLCanvasElement;

  /**
   * If true, use WebGL2 if available, otherwise fallback to WebGL1.
   * If false, always use WebGL1.
   */
  webgl2?: boolean;

  /**
   * If true, XR should use it's own run loop.
   * If false, you will provide your own run loop and be responsible
   * for calling runPreRender and [runPostRender](https://www.8thwall.com/docs/api/xr8/runpostrender/)
   * yourself [Advanced Users only]
   */
  ownRunLoop?: boolean;

  /**
   * Desired camera to use. Supported values for direction
   * are XR8.XrConfig.camera().BACK or XR8.XrConfig.camera().FRONT
   */
  cameraConfig?: any; // TODO

  // TODO...
}
export type Run = (config: RunParameters) => void;
export type Stop = () => void;

export interface XR8 {
  addCameraPipelineModule: (parameter: any) => void;
  addCameraPipelineModules: (parameter: any) => void;
  GlTextureRenderer: GlTextureRenderer;
  Threejs: Threejs;
  XrController: XrController;
  CanvasScreenshot: CanvasScreenshot;
  CameraPixelArray: CameraPixelArray;

  run: Run;
  stop: Stop;
}
export interface AlmostThere {
  /**
   * @returns
   */
  pipelineModule: () => void;
}

export interface Loading {
  /**
   * @param parameter
   * @returns
   */
  pipelineModule: () => void;
  showLoading: (parameter: { onxrloaded: () => void }) => void;
}

export interface RuntimeError {
  /**
   * @returns
   */
  pipelineModule: () => void;
}

export interface FullWindowCanvas {
  /**
   * @returns
   */
  pipelineModule: () => void;
}

export interface XRExtras {
  AlmostThere: AlmostThere;
  Loading: Loading;
  RuntimeError: RuntimeError;
  FullWindowCanvas: FullWindowCanvas;
}

declare global {
  interface Window {
    XR8?: XR8;
    XRExtras?: XRExtras;
    THREE?: Three;
  }
  const XR8: XR8;
  const XRExtras: XRExtras;
}
