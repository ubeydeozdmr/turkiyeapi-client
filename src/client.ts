import { request, type RequestOptions } from './http.js';
import type { QueryParams } from './query.js';
import type {
  ChildListParams,
  DataResponse,
  DatasetData,
  DatasetFile,
  DatasetVersion,
  DetailParams,
  District,
  DistrictListParams,
  HealthResponse,
  ListResponse,
  Meta,
  Municipality,
  MunicipalityListParams,
  Neighborhood,
  NeighborhoodListParams,
  NeighborhoodPostalCodeStatus,
  PostalCodeChildListParams,
  Province,
  ProvinceListParams,
  Village,
  VillageListParams,
  VillagePostalCodeStatus,
} from './types.js';

export interface TurkiyeAPIOptions {
  baseUrl?: string;
  fetch?: typeof fetch;
  headers?: HeadersInit;
  timeout?: number;
  signal?: AbortSignal;
}

export class TurkiyeAPI {
  readonly provinces: ProvincesResource;
  readonly districts: DistrictsResource;
  readonly municipalities: MunicipalitiesResource;
  readonly neighborhoods: NeighborhoodsResource;
  readonly villages: VillagesResource;
  readonly datasets: DatasetsResource;

  private readonly options: RequestOptions;

  constructor(options: TurkiyeAPIOptions = {}) {
    const fetchImplementation = options.fetch ?? globalThis.fetch;

    if (!fetchImplementation) {
      throw new TypeError('No fetch implementation is available. Pass `fetch` in TurkiyeAPI options.');
    }

    const requestOptions: RequestOptions = {
      baseUrl: options.baseUrl ?? 'https://api.turkiyeapi.dev',
      fetch: fetchImplementation,
      headers: options.headers ?? {},
    };

    if (options.timeout !== undefined) {
      requestOptions.timeout = options.timeout;
    }

    if (options.signal !== undefined) {
      requestOptions.signal = options.signal;
    }

    this.options = requestOptions;

    this.provinces = new ProvincesResource(this);
    this.districts = new DistrictsResource(this);
    this.municipalities = new MunicipalitiesResource(this);
    this.neighborhoods = new NeighborhoodsResource(this);
    this.villages = new VillagesResource(this);
    this.datasets = new DatasetsResource(this);
  }

  health(): Promise<HealthResponse> {
    return this.get('/health');
  }

  meta(): Promise<DataResponse<Meta>> {
    return this.get('/v2/meta');
  }

  openapi(): Promise<unknown> {
    return this.get('/v2/openapi.json');
  }

  get<T>(path: string, query?: QueryParams): Promise<T> {
    return request<T>(this.options, path, query);
  }
}

export function createTurkiyeAPIClient(options?: TurkiyeAPIOptions): TurkiyeAPI {
  return new TurkiyeAPI(options);
}

export class ProvincesResource {
  constructor(private readonly client: TurkiyeAPI) {}

  list(params?: ProvinceListParams): Promise<ListResponse<Province>> {
    return this.client.get('/v2/provinces', params as QueryParams);
  }

  get(id: number, params?: DetailParams<Province>): Promise<DataResponse<Province>> {
    return this.client.get(`/v2/provinces/${id}`, params as QueryParams);
  }

  districts(provinceId: number, params?: ChildListParams<District>): Promise<ListResponse<District>> {
    return this.client.get(`/v2/provinces/${provinceId}/districts`, params as QueryParams);
  }

  municipalities(provinceId: number, params?: ChildListParams<Municipality>): Promise<ListResponse<Municipality>> {
    return this.client.get(`/v2/provinces/${provinceId}/municipalities`, params as QueryParams);
  }

  neighborhoods(
    provinceId: number,
    params?: PostalCodeChildListParams<Neighborhood, NeighborhoodPostalCodeStatus>,
  ): Promise<ListResponse<Neighborhood>> {
    return this.client.get(`/v2/provinces/${provinceId}/neighborhoods`, params as QueryParams);
  }

  villages(
    provinceId: number,
    params?: PostalCodeChildListParams<Village, VillagePostalCodeStatus>,
  ): Promise<ListResponse<Village>> {
    return this.client.get(`/v2/provinces/${provinceId}/villages`, params as QueryParams);
  }
}

export class DistrictsResource {
  constructor(private readonly client: TurkiyeAPI) {}

  list(params?: DistrictListParams): Promise<ListResponse<District>> {
    return this.client.get('/v2/districts', params as QueryParams);
  }

  get(id: number, params?: DetailParams<District>): Promise<DataResponse<District>> {
    return this.client.get(`/v2/districts/${id}`, params as QueryParams);
  }

  municipalities(districtId: number, params?: ChildListParams<Municipality>): Promise<ListResponse<Municipality>> {
    return this.client.get(`/v2/districts/${districtId}/municipalities`, params as QueryParams);
  }

  neighborhoods(
    districtId: number,
    params?: PostalCodeChildListParams<Neighborhood, NeighborhoodPostalCodeStatus>,
  ): Promise<ListResponse<Neighborhood>> {
    return this.client.get(`/v2/districts/${districtId}/neighborhoods`, params as QueryParams);
  }

  villages(
    districtId: number,
    params?: PostalCodeChildListParams<Village, VillagePostalCodeStatus>,
  ): Promise<ListResponse<Village>> {
    return this.client.get(`/v2/districts/${districtId}/villages`, params as QueryParams);
  }
}

export class MunicipalitiesResource {
  constructor(private readonly client: TurkiyeAPI) {}

  list(params?: MunicipalityListParams): Promise<ListResponse<Municipality>> {
    return this.client.get('/v2/municipalities', params as QueryParams);
  }

  get(id: number, params?: DetailParams<Municipality>): Promise<DataResponse<Municipality>> {
    return this.client.get(`/v2/municipalities/${id}`, params as QueryParams);
  }

  neighborhoods(
    municipalityId: number,
    params?: PostalCodeChildListParams<Neighborhood, NeighborhoodPostalCodeStatus>,
  ): Promise<ListResponse<Neighborhood>> {
    return this.client.get(`/v2/municipalities/${municipalityId}/neighborhoods`, params as QueryParams);
  }
}

export class NeighborhoodsResource {
  constructor(private readonly client: TurkiyeAPI) {}

  list(params?: NeighborhoodListParams): Promise<ListResponse<Neighborhood>> {
    return this.client.get('/v2/neighborhoods', params as QueryParams);
  }

  get(id: number, params?: DetailParams<Neighborhood>): Promise<DataResponse<Neighborhood>> {
    return this.client.get(`/v2/neighborhoods/${id}`, params as QueryParams);
  }
}

export class VillagesResource {
  constructor(private readonly client: TurkiyeAPI) {}

  list(params?: VillageListParams): Promise<ListResponse<Village>> {
    return this.client.get('/v2/villages', params as QueryParams);
  }

  get(id: number, params?: DetailParams<Village>): Promise<DataResponse<Village>> {
    return this.client.get(`/v2/villages/${id}`, params as QueryParams);
  }
}

export class DatasetsResource {
  constructor(private readonly client: TurkiyeAPI) {}

  latest<File extends DatasetFile>(file: File): Promise<DatasetData<File>> {
    return this.client.get(`/v2/datasets/${file}`);
  }

  version<File extends DatasetFile>(version: DatasetVersion, file: File): Promise<DatasetData<File>> {
    return this.client.get(`/v2/datasets/${version}/${file}`);
  }
}
