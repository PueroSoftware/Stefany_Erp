export interface RespuestaPaginada<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export function extraerResultados<T>(data: RespuestaPaginada<T> | T[]): T[] {
  return Array.isArray(data) ? data : (data?.results ?? []);
}