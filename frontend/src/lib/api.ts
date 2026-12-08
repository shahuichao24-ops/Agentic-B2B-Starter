import axios, { type AxiosError } from 'axios'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export type DemoRole = 'admin' | 'reviewer' | 'operator'

let currentTenantId = 'default'
let currentUserRole: DemoRole = 'admin'

export function setDemoContext(tenantId: string, role: DemoRole) {
  currentTenantId = tenantId
  currentUserRole = role
}

export function getDemoContext() {
  return { tenantId: currentTenantId, role: currentUserRole }
}

export const apiClient = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
})

apiClient.interceptors.request.use((config) => {
  config.headers.set('X-Tenant-Id', currentTenantId)
  config.headers.set('X-User-Role', currentUserRole)
  return config
})

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data as ApiResponse<unknown>
    if (payload && typeof payload.code === 'number' && payload.code !== 200) {
      return Promise.reject(new Error(payload.message || '请求处理失败'))
    }
    return response
  },
  (error: AxiosError<ApiResponse<unknown>>) => {
    const msg =
      error.response?.data?.message || error.message || '网络请求异常'
    return Promise.reject(new Error(msg))
  }
)
