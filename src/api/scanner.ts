import { apiPost } from './core/http'

import type { RunScannerParams, RunScannerResult } from '../types/domain'

export async function runScanner(params?: RunScannerParams) {
  return apiPost<RunScannerResult>('/api/scanner/run', undefined, {
    params,
  })
}
