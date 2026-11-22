import type { AxiosRequestConfig } from 'axios';
import { httpClient } from '@/core/utils/http-client';

export type RequestConfig<TData = unknown> = {
  url?: string;
  method: 'GET' | 'PUT' | 'PATCH' | 'POST' | 'DELETE' | 'OPTIONS' | 'HEAD' | 'QUERY';
  path?: Record<string, string | number | boolean>;
  query?: Record<string, unknown>;
  body?: TData | FormData;
  params?: object;
  data?: TData | FormData;
  headers?: Record<string, string>;
  cookies?: Record<string, string>;
  responseType?: 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream';
  signal?: AbortSignal;
  throwOnError?: boolean;
  security?: Array<Record<string, unknown>>;
};

export type ClientCallConfig<TData = unknown> = RequestConfig<TData> & {
  contentType?: string | { request?: string; response?: string };
};

export type ResponseConfig<TData = unknown> = {
  data: TData;
  status: number;
  statusText: string;
};

export type ResponseErrorConfig<TError = unknown> = TError;

export type Options<
  TOptions extends {
    body?: unknown;
    path?: unknown;
    query?: unknown;
    headers?: unknown;
    cookies?: unknown;
  } = Record<string, unknown>,
  ThrowOnError extends boolean = true,
> = TOptions & {
  client?: typeof client;
  signal?: AbortSignal;
  throwOnError?: ThrowOnError;
  headers?: Record<string, string>;
};

type SuccessStatus = 200 | 201 | 202 | 203 | 204 | 206 | '200' | '201' | '202' | '203' | '204' | '206';

type ExtractSuccessData<TResponses> = {
  [K in keyof TResponses]: K extends SuccessStatus ? TResponses[K] : never;
}[keyof TResponses];

export type RequestResult<TResponses, ThrowOnError extends boolean = true> =
  ThrowOnError extends true
    ? { data: ExtractSuccessData<TResponses>; status: number; statusText: string }
    : {
        data?: ExtractSuccessData<TResponses>;
        error?: unknown;
        status: number;
        statusText: string;
      };

function interpolateUrl(url: string, path?: Record<string, string | number | boolean>): string {
  if (!path) return url;
  return url.replace(/\{([^}]+)\}/g, (_, key: string) => {
    const value = path[key];
    return value === undefined ? `{${key}}` : encodeURIComponent(String(value));
  });
}

export const client = async <TResponses, ThrowOnError extends boolean = true>(
  config: ClientCallConfig,
): Promise<RequestResult<TResponses, ThrowOnError>> => {
  const resolvedUrl = config.url ? interpolateUrl(config.url, config.path) : undefined;
  const contentTypeHeader =
    typeof config.contentType === 'string'
      ? config.contentType
      : config.contentType?.request;

  const axiosConfig: AxiosRequestConfig = {
    url: resolvedUrl,
    method: config.method,
    params: config.query ?? config.params,
    data: config.body ?? config.data,
    responseType: config.responseType,
    signal: config.signal,
    headers: {
      ...(contentTypeHeader ? { 'Content-Type': contentTypeHeader } : {}),
      ...config.headers,
    },
  };

  const response = await httpClient.request<ExtractSuccessData<TResponses>>(axiosConfig);

  return {
    data: response.data,
    status: response.status,
    statusText: response.statusText,
  } as RequestResult<TResponses, ThrowOnError>;
};

export default client;
