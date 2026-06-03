import { useCallback } from 'react';
import { useApolloClient, useLazyQuery } from '@apollo/client';
import { ContentType, type Content, type Subproject, type Map } from '@/API';
import type {
  ExistsSubprojectMapIdsJsonResponse,
  GeminiApiResponse,
  GetContentResponse,
  GetContentUrlResponse,
  GetGeoidHeightResponse,
  GetElevationResponse,
  GetMapResponse,
  GetMarkerUrlResponse,
  GetProjectParamByKeyJson,
  GetSubprojectResponse,
  GetVideoUrlResponse,
  GoogleMapDirectionApiResponse,
  GoogleMapSearchApiResponse,
  IdExists,
  ListMapContentsByIdsJsonResponse,
  ProjectParam,
  WriteTimestreamResponse,
} from '@/graphql/api';
import { WRITE_TIME_STREAM } from '@/graphql/mutations';
import {
  EXISTS_SUBPROJECT_MAP_IDS,
  GET_SUBPROJECT,
  GET_MAP,
  LIST_MAPCONTENTS_BY_IDS,
  GET_CONTENT_URL,
  GET_VIDEO_URL,
  GET_PROJECT_PARAM_BY_KEY,
  GET_MARKER_URL,
  GET_CONTENT,
  GOOGLE_MAP_SEARCH_API,
  GOOGLE_MAP_DIRECTION_API,
  GEMINI_API,
  GET_GEOID_HEIGHT,
  GET_ELEVATION,
} from '@/graphql/query';
import type {
  ArMapContent,
  ChatParams,
  MapContentDataJson,
} from '@/typesWebapp';
import { ArMapContentFromContentDataJson } from '@/utils/convertWebapp';

type LazyApiType = {
  IsExistsSubprojectMapIds: (
    subprojectId: string,
    mapId: string,
  ) => Promise<boolean>;
  getSubprojectData: (
    subprojectId: string,
  ) => Promise<Subproject | null | undefined>;
  getMapData: (mapId: string) => Promise<Map | null | undefined>;
  listMapContents: (
    subprojectId: string,
    mapId: string,
  ) => Promise<ArMapContent[] | null | undefined>;
  getContentUrlByOidc: (content: ArMapContent | Content) => Promise<string>;
  getUsageNotificationInterval: () => Promise<string | null | undefined>;
  getEighthWallAppKey: () => Promise<string | null | undefined>;
  getMapMarkerUrl: (map: Map) => Promise<string | undefined>;
  getContentData: (contentId: string) => Promise<Content | null | undefined>;
  getGoogleMapSpotUrl: (spotId: string) => Promise<string | undefined>;
  getGoogleMapRouteUrl: (
    origin: string,
    destination: string,
  ) => Promise<string | undefined>;
  getGoogleGeminiReply: (
    message: string,
    history: string,
    chatParams?: ChatParams,
  ) => Promise<string | undefined>;
  getGeoidHeight: (
    latitude: number,
    longitude: number,
  ) => Promise<number | null | undefined>;
  getElevation: (
    latitude: number,
    longitude: number,
  ) => Promise<number | null | undefined>;
  writeTimeStreamData: (records: string) => Promise<number | null | undefined>;
};

export function useLazyOidcApi(): LazyApiType {
  const client = useApolloClient();
  const [existsSubprojectMapIds] =
    useLazyQuery<ExistsSubprojectMapIdsJsonResponse>(EXISTS_SUBPROJECT_MAP_IDS);
  const [getSubproject] = useLazyQuery<GetSubprojectResponse>(GET_SUBPROJECT);
  const [getMap] = useLazyQuery<GetMapResponse>(GET_MAP);
  const [listMapContentsByIds] = useLazyQuery<ListMapContentsByIdsJsonResponse>(
    LIST_MAPCONTENTS_BY_IDS,
  );
  const [getContentUrl] = useLazyQuery<GetContentUrlResponse>(GET_CONTENT_URL);
  const [getMarkerUrl] = useLazyQuery<GetMarkerUrlResponse>(GET_MARKER_URL);
  const [getVideoUrl] = useLazyQuery<GetVideoUrlResponse>(GET_VIDEO_URL);
  const [getProjectParamByKey] = useLazyQuery<GetProjectParamByKeyJson>(
    GET_PROJECT_PARAM_BY_KEY,
  );
  const [getContent] = useLazyQuery<GetContentResponse>(GET_CONTENT);
  const [googleMapSearchApi] = useLazyQuery<GoogleMapSearchApiResponse>(
    GOOGLE_MAP_SEARCH_API,
  );
  const [googleMapDirectionApi] = useLazyQuery<GoogleMapDirectionApiResponse>(
    GOOGLE_MAP_DIRECTION_API,
  );
  const [geminiApi] = useLazyQuery<GeminiApiResponse>(GEMINI_API);
  const [getGeoidHeightQuery] =
    useLazyQuery<GetGeoidHeightResponse>(GET_GEOID_HEIGHT);
  const [getElevationQuery] = useLazyQuery<GetElevationResponse>(GET_ELEVATION);

  /* 案件とマップの存在チェック */
  const IsExistsSubprojectMapIds = useCallback(
    async (subprojectId: string, mapId: string): Promise<boolean> => {
      const result = await existsSubprojectMapIds({
        variables: { subprojectId, mapId },
      });
      if (result.data?.existsSubprojectMapIdsJson == null) return false;

      const subprojectMapIdsExists = JSON.parse(
        result.data.existsSubprojectMapIdsJson,
      ) as IdExists[];

      return subprojectMapIdsExists[0].id_exists;
    },
    [existsSubprojectMapIds],
  );

  /* 案件の取得 */
  const getSubprojectData = useCallback(
    async (subprojectId: string) => {
      const result = await getSubproject({
        variables: { id: subprojectId },
      });

      return result.data?.getSubproject;
    },
    [getSubproject],
  );

  /* マップの取得 */
  const getMapData = useCallback(
    async (mapId: string) => {
      const result = await getMap({
        variables: { id: mapId },
      });

      return result.data?.getMap;
    },
    [getMap],
  );

  /* マップコンテンツ一覧を取得 */
  const listMapContents = useCallback(
    async (
      subprojectId: string,
      mapId: string,
    ): Promise<ArMapContent[] | null | undefined> => {
      const result = await listMapContentsByIds({
        variables: { subprojectId, mapId },
      });
      if (result.data?.listMapContentsByIdsJson == null) {
        return result.data?.listMapContentsByIdsJson;
      }

      const listMapContentsJson = JSON.parse(
        result.data.listMapContentsByIdsJson,
      ) as MapContentDataJson[];

      // 型変換
      const arMapContents = listMapContentsJson.map((content) =>
        ArMapContentFromContentDataJson(content),
      );

      return arMapContents;
    },

    [listMapContentsByIds],
  );

  /* マーカーの URL を取得 */
  const getMapMarkerUrl = useCallback(
    async (map: Map) => {
      const result = await getMarkerUrl({
        variables: { key: map.isetS3Key },
      });

      return result.data?.getMarkerUrl;
    },
    [getMarkerUrl],
  );

  /* ビデオ以外のコンテンツファイルの URL を取得 */
  const getOtherContentUrl = useCallback(
    async (key: string) => {
      const result = await getContentUrl({
        variables: { key },
      });

      return result.data?.getContentUrl;
    },
    [getContentUrl],
  );

  /* ビデオファイルの URL を取得 */
  const getVideoContentUrl = useCallback(
    async (key: string) => {
      const result = await getVideoUrl({
        variables: { key },
      });

      return result.data?.getVideoUrl;
    },
    [getVideoUrl],
  );

  /* コンテンツファイルの URL を取得 */
  const getContentUrlByOidc = useCallback(
    async (content: ArMapContent | Content): Promise<string> => {
      if (content.s3Key == null || content.type == null)
        throw new Error(`Invalid Content (${content.id})`);

      let url: string | undefined | null = undefined;

      if (content.type === ContentType.VIDEO) {
        // Video は取得方法が異なる
        url = await getVideoContentUrl(content.s3Key);
      } else {
        url = await getOtherContentUrl(content.s3Key);
      }

      if (url == null) {
        throw new Error(`Cannot Get URL for Content (${content.id})`);
      }

      return url;
    },
    [getOtherContentUrl, getVideoContentUrl],
  );

  /* 利用データ通知間隔[秒]の取得 */
  const getUsageNotificationInterval = useCallback(async () => {
    const result = await getProjectParamByKey({
      variables: { key: 'UsageNotificationInterval' },
    });

    if (result.data?.getProjectParamByKeyJson == null) {
      return result.data?.getProjectParamByKeyJson;
    }
    const usageNotificationInterval = JSON.parse(
      result.data.getProjectParamByKeyJson,
    ) as ProjectParam[];

    return usageNotificationInterval[0].value;
  }, [getProjectParamByKey]);

  /* 8thWallAppKeyの取得 */
  const getEighthWallAppKey = useCallback(async () => {
    const result = await getProjectParamByKey({
      variables: { key: 'EighthWallAppKey' },
    });

    if (result.data?.getProjectParamByKeyJson == null) {
      return result.data?.getProjectParamByKeyJson;
    }
    const eighthWallAppKey = JSON.parse(
      result.data.getProjectParamByKeyJson,
    ) as ProjectParam[];

    return eighthWallAppKey[0].value;
  }, [getProjectParamByKey]);

  /* コンテンツの取得 */
  const getContentData = useCallback(
    async (contentId: string) => {
      const result = await getContent({
        variables: { id: contentId },
      });

      return result.data?.getContent;
    },
    [getContent],
  );

  /* GoogleMapSpotのURLを取得 */
  const getGoogleMapSpotUrl = useCallback(
    async (query: string) => {
      const result = await googleMapSearchApi({
        variables: { query },
      });

      return result.data?.googleMapSearchApi;
    },
    [googleMapSearchApi],
  );

  /* GoogleMapDirection の URLを取得 */
  const getGoogleMapRouteUrl = useCallback(
    async (origin: string, destination: string) => {
      const result = await googleMapDirectionApi({
        variables: { origin, destination },
      });

      return result.data?.googleMapDirectionApi;
    },
    [googleMapDirectionApi],
  );

  /* GoogleGemini の返答を取得 */
  const getGoogleGeminiReply = useCallback(
    async (message: string, history: string, chatParams?: ChatParams) => {
      const result = await geminiApi({
        variables: {
          message,
          history,
          systemInstruction: chatParams?.systemPrompt,
          useGrounding: chatParams?.useGrounding,
          model: 'gemini-2.0-flash',
        },
      });

      return result.data?.geminiApi;
    },
    [geminiApi],
  );

  /* Geoid 高を取得 */
  const getGeoidHeight = useCallback(
    async (latitude: number, longitude: number) => {
      const result = await getGeoidHeightQuery({
        variables: { latitude, longitude },
      });

      return result.data?.getGeoidHeight;
    },
    [getGeoidHeightQuery],
  );

  /* 標高を取得 */
  const getElevation = useCallback(
    async (latitude: number, longitude: number) => {
      const result = await getElevationQuery({
        variables: { latitude, longitude },
      });

      return result.data?.getElevation;
    },
    [getElevationQuery],
  );

  /* 通知を書き込み */
  const writeTimeStreamData = useCallback(
    async (records: string) => {
      const result = await client.mutate<WriteTimestreamResponse>({
        mutation: WRITE_TIME_STREAM,
        variables: { records },
      });

      return result.data?.writeTimestream;
    },
    [client],
  );

  return {
    IsExistsSubprojectMapIds,
    getSubprojectData,
    getMapData,
    listMapContents,
    getContentUrlByOidc,
    getUsageNotificationInterval,
    getEighthWallAppKey,
    getMapMarkerUrl,
    getContentData,
    getGoogleMapSpotUrl,
    getGoogleMapRouteUrl,
    getGoogleGeminiReply,
    getGeoidHeight,
    getElevation,
    writeTimeStreamData,
  };
}
