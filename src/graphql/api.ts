import type { Content, Subproject, Map } from '@/API';

export interface IdExists {
  id_exists: boolean;
}

export interface ProjectParam {
  value?: string | null;
}

export interface ExistsSubprojectMapIdsJsonResponse {
  existsSubprojectMapIdsJson: string;
}
export interface GetSubprojectResponse {
  getSubproject: Subproject;
}
export interface GetMapResponse {
  getMap: Map;
}
export interface ListMapContentsByIdsJsonResponse {
  listMapContentsByIdsJson: string;
}
export interface GetContentUrlResponse {
  getContentUrl: string;
}
export interface GetVideoUrlResponse {
  getVideoUrl: string;
}
export interface GetMarkerUrlResponse {
  getMarkerUrl: string;
}
export interface GetProjectParamByKeyJson {
  getProjectParamByKeyJson: string;
}
export interface GetContentResponse {
  getContent: Content;
}
export interface GoogleMapSearchApiResponse {
  googleMapSearchApi: string;
}
export interface GoogleMapDirectionApiResponse {
  googleMapDirectionApi: string;
}
export interface GeminiApiResponse {
  geminiApi: string;
}
export interface GetGeoidHeightResponse {
  getGeoidHeight: number;
}
export interface GetElevationResponse {
  getElevation: number;
}
export interface WriteTimestreamResponse {
  writeTimestream: number;
}
