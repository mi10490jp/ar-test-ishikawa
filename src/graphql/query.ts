import { gql } from '@apollo/client';

export const LIST_MAPCONTENTS_BY_IDS = gql`
  query MyQuery($subprojectId: String!, $mapId: String!) {
    listMapContentsByIdsJson(subprojectId: $subprojectId, mapId: $mapId)
  }
`;

export const GET_MARKER_URL = gql`
  query MyQuery($key: String!) {
    getMarkerUrl(key: $key)
  }
`;

export const GET_CONTENT_URL = gql`
  query MyQuery($key: String!) {
    getContentUrl(key: $key)
  }
`;

export const GET_VIDEO_URL = gql`
  query MyQuery($key: String!) {
    getVideoUrl(key: $key)
  }
`;

export const EXISTS_SUBPROJECT_MAP_IDS = gql`
  query MyQuery($subprojectId: String!, $mapId: String!) {
    existsSubprojectMapIdsJson(subprojectId: $subprojectId, mapId: $mapId)
  }
`;

export const GET_SUBPROJECT = gql`
  query MyQuery($id: String!) {
    getSubproject(id: $id) {
      id
      name
      projectId
      createdAt
      updatedAt
    }
  }
`;

export const GET_MAP = gql`
  query MyQuery($id: String!) {
    getMap(id: $id) {
      id
      name
      bytesS3Key
      cameraTransform
      createdAt
      fset3S3Key
      fsetS3Key
      imageS3Key
      imageWidth
      immersalMapId
      immersalToken
      isetS3Key
      metadataS3Key
      modelS3Key
      origin
      projectId
      type
      updatedAt
    }
  }
`;

export const GET_PROJECT_PARAM_BY_KEY = gql`
  query MyQuery($key: String!) {
    getProjectParamByKeyJson(key: $key)
  }
`;

export const GET_CONTENT = gql`
  query MyQuery($id: String!) {
    getContent(id: $id) {
      id
      name
      s3Key
      share
      projectId
      createdAt
      updatedAt
      type
      thumbnailS3Key
    }
  }
`;

export const GOOGLE_MAP_SEARCH_API = gql`
  query MyQuery($query: String!) {
    googleMapSearchApi(query: $query)
  }
`;

export const GOOGLE_MAP_DIRECTION_API = gql`
  query MyQuery($origin: String!, $destination: String!) {
    googleMapDirectionApi(origin: $origin, destination: $destination)
  }
`;

export const GEMINI_API = gql`
  query MyQuery(
    $message: String!
    $history: String
    $systemInstruction: String
    $useGrounding: Boolean
    $model: String
  ) {
    geminiApi(
      message: $message
      history: $history
      systemInstruction: $systemInstruction
      useGrounding: $useGrounding
      model: $model
    )
  }
`;

export const GET_GEOID_HEIGHT = gql`
  query GetGeoidHeight($latitude: Float!, $longitude: Float!) {
    getGeoidHeight(latitude: $latitude, longitude: $longitude)
  }
`;

export const GET_ELEVATION = gql`
  query GetElevation($latitude: Float!, $longitude: Float!) {
    getElevation(latitude: $latitude, longitude: $longitude)
  }
`;
