import { http } from './core/http'

import type { RunScannerParams, RunScannerResult } from '../types/domain'

export async function runScanner(params?: RunScannerParams) {
  const { data } = await http.post<RunScannerResult>('/api/scanner/run', undefined, {
    params,
  })
  return data
}
