import type {
  MeshBasicMaterial,
  PlaneGeometry,
  Texture,
  Mesh,
  Group,
  AnimationClip,
} from 'three';
import type { ContentType, MapType } from '@/API';

export enum UserAge {
  Teens = 'Teens',
  Twenties = 'Twenties',
  Thirties = 'Thirties',
  Forties = 'Forties',
  Fifties = 'Fifties',
  Sixties = 'Sixties',
}

export enum UserGender {
  Male = 'Male',
  Female = 'Female',
}

export type SelectItem = {
  id: string;
  name: string;
};

export enum UserEvent {
  Approach = 'Approach',
  Leave = 'Leave',
  Face = 'Face',
  Avert = 'Avert',
  Tap = 'Tap',
  Login = 'Login',
}

export type UserConfig = {
  gender: UserGender;
  ageGroup: UserAge;
};

export type LoginUser = {
  userId: string;
  gender: UserGender;
  age: UserAge;
};

export enum ContentAction {
  Show = 'Show',
  Hide = 'Hide',
  Play = 'Play',
  Switch = 'Switch',
  LaunchBrowser = 'LaunchBrowser',
  ChatWithBot = 'ChatWithBot',
  SearchSpots = 'SearchSpots',
  SearchRoutes = 'SearchRoutes',
}

export enum ChatState {
  Processing = 'Processing',
  Suspended = 'Suspended',
}

export type ActionFunc =
  | ((object: ThreeObject) => Promise<void>)
  | ((object: ThreeObject) => void);

export type DistanceActionFunc =
  | ((object: ThreeObject, distance: number) => Promise<void>)
  | ((object: ThreeObject, distance: number) => void);

export type Action = {
  actionFunc: ActionFunc;
  eventAction?: ContentEventAction;
  actionIndex: string;
};

export type DistanceAction = {
  actionFunc: DistanceActionFunc;
  eventAction?: ContentEventAction;
  actionIndex: string;
};

export type ContentBehavior = {
  userLoginActions?: Action[];
  userApproachActions?: DistanceAction[];
  userLeaveActions?: DistanceAction[];
  userTapActions?: Action[];
  userFaceActions?: Action[];
  userAvertActions?: Action[];
};

export type ArMapContent = {
  id: string;
  name: string;
  fileName?: string;
  tags: string[];
  s3Key?: string | null;
  visible: boolean;
  isSwitchTarget: boolean;
  permitted: boolean;
  type?: ContentType;
  description?: string | null;
  transform: Transform;
  coordinates?: GeoCoordinate;
  parameters?: ContentParameters;
  actions?: Record<string, ContentEventAction> | null;
  mute?: boolean;
  willPlay?: boolean;
  fileId?: string;
  thumbnailS3Key?: string | null;
  viewStartTime?: number; // ミリ秒a
  new?: boolean;
  switchContents?: Record<string, ArMapContent>;
};

export interface ModelObject {
  group: Group;
  animations: AnimationClip[];
}

export interface ImageObject {
  mesh: Mesh;
  geometry: PlaneGeometry;
  material: MeshBasicMaterial;
  texture?: Texture;
}

export interface AudioObject {
  mesh: Mesh;
  geometry: PlaneGeometry;
  material: MeshBasicMaterial;
  buffer?: AudioBuffer;
  texture?: Texture;
}

export interface ObjectBase {
  content: ArMapContent;
  buffer?: AudioBuffer;
  behavior?: ContentBehavior;
  cameraDistance?: number;
  isInCameraView?: boolean; // カメラの視界内にあるかどうか
}

export type ThreeObject =
  | (ObjectBase & ModelObject)
  | (ObjectBase & ImageObject)
  | (ObjectBase & AudioObject);

export type Coordinate = {
  x: number;
  y: number;
  z: number;
};

export type GeoCoordinate = {
  latitude: number;
  longitude: number;
  altitude: number;
  geoidHeight?: number | null;
  elevation?: number | null;
};

export type Transform = {
  position: Coordinate;
  rotation: Coordinate;
  scale: Coordinate;
};

export type ContentParameters = {
  animation?: string | null;
  audibleRange?: number;
  soundVolume?: number;
  autoplay?: boolean;
  lookAtCamera?: boolean;
  hasLeg?: boolean;
};

export type ContentEventAction = {
  userEvent: UserEvent;
  eventParam?: string;
  contentAction: ContentAction;
  actionParam?: string;
};

export type MapContentDataJson = {
  id: string;
  name: string;
  visible: boolean;
  is_switch_target: boolean;
  permitted: boolean;
  subproject_id: string;
  map_id: string;
  content_id: string;
  created_at: string;
  updated_at: string;
  tags: Array<string | null>;
  transform: Transform;
  coordinates?: GeoCoordinate | null;
  parameters?: ContentParameters | null;
  actions?: Record<string, ContentEventAction> | null;
  content_name: string;
  content_type: ContentType;
  content_s3_key?: string | null;
  content_thumbnail_s3_key?: string | null;
  content_share: boolean;
  content_project_id: string;
};

export type Origin = {
  latitude: number;
  longitude: number;
  geoidHeight?: number | null;
  elevation?: number | null;
};

export type ArMap = {
  id: string;
  name: string;
  type: MapType;
  modelS3Key: string | null;
  bytesS3Key: string | null;
  metadataS3Key: string | null;
  imageS3Key: string | null;
  imageWidth?: number | null;
  origin: Origin | null;
};

export type TrackingStatus = 'None' | 'Limited' | 'Tracking'; // 追跡なし、追跡が制限されている、正常に追跡中

export type LocationServiceStatus =
  | 'Stopped'
  | 'Initializing'
  | 'Running'
  | 'Failed';

export type OutdoorTargetNotifier = {
  locationServiceStatus: LocationServiceStatus;
  // VpsAvailability: boolean; // VPS利用可否  AR.js のでは取得不可
  // earthTrackingStatus: boolean; // VPSトラッキングステータス  AR.js のでは取得不可
  // latLonAccuracy: number ; // 緯度経度推定精度
  // altitudeAccuracy: number; // 高度推定精度
  // headingAccuracy: number; // 方位推定精度
};

export type IndoorTargetNotifier = {
  localizationSuccess: boolean; // 位置推定成功、位置推定失敗
  localizationAttemptCount: number;
  localizationSuccessCount: number;
};

export type PlaneTargetNotifier = {
  trackingStatus: TrackingStatus;
};

export type ImageTargetNotifier = {
  trackingStatus: TrackingStatus;
};

export type EventActionNotifier = {
  contentId: string;
  actionIndex: string;
  eventAction: ContentEventAction;
};

export interface ChatParams {
  useGrounding?: boolean;
  systemPrompt?: string;
}

export interface ThreeContentsOptions {
  loginUser?: LoginUser;
  hasWireframe?: boolean;
  disableAction?: boolean;
  isCastShadow?: boolean;
  scale?: number;
}

export interface ThreeContentsOptionFunctions {
  setContentTransform?: (transform: Transform) => void;
  onControlMouseDown?: (transform: Transform | null) => void;
  onControlMouseUp?: (transform: Transform | null) => void;
  openBrowser?: (url: string) => void;
  openChat?: (contentId: string, chatParams?: ChatParams) => void;
  setVisibleContent?: (content: ArMapContent) => void;
  setEventActionNotifier?: (
    contentId: string,
    actionIndex: string,
    eventAction: ContentEventAction,
  ) => void;
}
