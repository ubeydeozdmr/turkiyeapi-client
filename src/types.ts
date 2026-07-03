export type SortOrder = 'id' | '-id' | 'name' | '-name' | 'population' | '-population';

export type MunicipalityType = 'province_center' | 'district_center' | 'town';

export type NeighborhoodPostalCodeStatus = 'official' | 'derived' | 'estimated';

export type VillagePostalCodeStatus = 'official' | 'estimated';

export type PostalCodeStatus = NeighborhoodPostalCodeStatus | VillagePostalCodeStatus;

export interface LocalizedText {
  tr: string;
  en: string;
}

export interface Measurement<Unit extends string = string> {
  value: number;
  unit: Unit;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Province {
  id: number;
  name: string;
  slug: string;
  population: number;
  area: Measurement<'km2'>;
  altitude: Measurement<'m'>;
  phoneAreaCodes: number[];
  isCoastal: boolean;
  isMetropolitan: boolean;
  region: LocalizedText;
  coordinates: Coordinates;
  stats: {
    districtCount: number;
    municipalityCount: number;
    neighborhoodCount: number;
    villageCount: number;
  };
}

export interface District {
  id: number;
  name: string;
  slug: string;
  provinceId: number;
  population: number;
  area: Measurement<'km2'>;
  stats: {
    municipalityCount: number;
    neighborhoodCount: number;
    villageCount: number;
  };
}

export interface Municipality {
  id: number;
  name: string;
  slug: string;
  type: MunicipalityType;
  provinceId: number;
  districtId: number;
  population: number;
  stats: {
    neighborhoodCount: number;
  };
}

export interface Neighborhood {
  id: number;
  name: string;
  slug: string;
  provinceId: number;
  districtId: number;
  municipalityId: number;
  population: number;
  postalCode: string;
  postalCodeStatus: NeighborhoodPostalCodeStatus;
}

export interface Village {
  id: number;
  name: string;
  slug: string;
  provinceId: number;
  districtId: number;
  population: number;
  postalCode: string;
  postalCodeStatus: VillagePostalCodeStatus;
}

export interface ListMeta {
  count: number;
  total: number;
  limit: number;
  offset: number;
  datasetVersion: string;
  lastUpdated: string;
}

export interface ListResponse<T> {
  data: T[];
  meta: ListMeta;
}

export interface DataResponse<T> {
  data: T;
}

export interface Meta {
  apiVersion: string;
  datasetVersion: string;
  lastUpdated: string;
  sources: Array<{
    name: string;
    url: string;
    description: LocalizedText;
  }>;
  counts: {
    provinces: number;
    districts: number;
    municipalities: number;
    neighborhoods: number;
    villages: number;
  };
}

export interface HealthResponse {
  status: 'ok';
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    status: number;
  };
}

export type DatasetFile =
  | 'provinces.json'
  | 'districts.json'
  | 'municipalities.json'
  | 'neighborhoods.json'
  | 'villages.json';

export type DatasetVersion = '2025' | (string & {});

export type DatasetData<File extends DatasetFile> = File extends 'provinces.json'
  ? Province[]
  : File extends 'districts.json'
    ? District[]
    : File extends 'municipalities.json'
      ? Municipality[]
      : File extends 'neighborhoods.json'
        ? Neighborhood[]
        : File extends 'villages.json'
          ? Village[]
          : never;

export type FieldSelector<T> = string | ReadonlyArray<Extract<keyof T, string>>;

export type IncludeSelector = string | readonly string[];

export interface PaginationParams {
  limit?: number;
  offset?: number;
}

export interface FieldParams<T> {
  fields?: FieldSelector<T>;
}

export interface DetailParams<T> extends FieldParams<T> {
  include?: IncludeSelector;
}

export interface SearchParams<T> extends PaginationParams, FieldParams<T> {
  search?: string;
  sort?: SortOrder;
}

export interface PopulationRangeParams {
  minPopulation?: number;
  maxPopulation?: number;
}

export interface AreaRangeParams {
  minArea?: number;
  maxArea?: number;
}

export interface ProvinceListParams extends SearchParams<Province>, PopulationRangeParams, AreaRangeParams {
  minAltitude?: number;
  maxAltitude?: number;
  isCoastal?: boolean | 'true' | 'false';
  isMetropolitan?: boolean | 'true' | 'false';
}

export interface DistrictListParams extends SearchParams<District>, PopulationRangeParams, AreaRangeParams {
  provinceId?: number;
}

export interface MunicipalityListParams extends SearchParams<Municipality>, PopulationRangeParams {
  provinceId?: number;
  districtId?: number;
  type?: MunicipalityType;
}

export interface PostalCodeParams<Status extends string = PostalCodeStatus> {
  postalCode?: string;
  postalCodePrefix?: string;
  postalCodeStatus?: Status | readonly Status[] | string;
}

export interface NeighborhoodListParams
  extends SearchParams<Neighborhood>, PopulationRangeParams, PostalCodeParams<NeighborhoodPostalCodeStatus> {
  provinceId?: number;
  districtId?: number;
  municipalityId?: number;
}

export interface VillageListParams
  extends SearchParams<Village>, PopulationRangeParams, PostalCodeParams<VillagePostalCodeStatus> {
  provinceId?: number;
  districtId?: number;
}

export interface ChildListParams<T> extends PaginationParams, FieldParams<T> {}

export interface PostalCodeChildListParams<T, Status extends string = PostalCodeStatus>
  extends ChildListParams<T>, PostalCodeParams<Status> {}
