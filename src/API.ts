export enum ContentType {
  MODEL = 'MODEL',
  VIDEO = 'VIDEO',
  AUDIO = 'AUDIO',
  IMAGE = 'IMAGE',
}

export enum MapType {
  PLANE = 'PLANE',
  IMAGE = 'IMAGE',
  GEOSPATIAL = 'GEOSPATIAL',
  IMMERSAL = 'IMMERSAL',
}

export type Content = {
  __typename: 'Content';
  id: string;
  name: string;
  s3Key?: string | null;
  share?: boolean | null;
  projectId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  type: ContentType;
  thumbnailS3Key?: string | null;
};

export type Subproject = {
  __typename: 'Subproject';
  id: string;
  name: string;
  projectId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type Map = {
  __typename: 'Map';
  id: string;
  name: string;
  modelS3Key?: string | null;
  bytesS3Key?: string | null;
  metadataS3Key?: string | null;
  projectId: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  type: MapType;
  origin?: string | null;
  cameraTransform?: string | null;
  fset3S3Key?: string | null;
  fsetS3Key?: string | null;
  imageS3Key?: string | null;
  immersalMapId?: number | null;
  immersalToken?: string | null;
  isetS3Key?: string | null;
  imageWidth?: number | null;
};
