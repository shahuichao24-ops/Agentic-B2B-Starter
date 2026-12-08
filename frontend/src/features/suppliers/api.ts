import { apiClient, type ApiResponse, type PaginatedData } from '@/lib/api'
import type {
  Supplier,
  SupplierCreatePayload,
  SupplierListParams,
  SupplierReviewPayload,
} from './types'

export async function listSuppliers(
  params: SupplierListParams
): Promise<PaginatedData<Supplier>> {
  const { data } = await apiClient.get<ApiResponse<PaginatedData<Supplier>>>(
    '/suppliers',
    { params }
  )
  return data.data
}

export async function createSupplier(
  payload: SupplierCreatePayload
): Promise<Supplier> {
  const { data } = await apiClient.post<ApiResponse<Supplier>>(
    '/suppliers',
    payload
  )
  return data.data
}

export async function reviewSupplier(
  id: number,
  payload: SupplierReviewPayload
): Promise<Supplier> {
  const { data } = await apiClient.post<ApiResponse<Supplier>>(
    `/suppliers/${id}/review`,
    payload
  )
  return data.data
}

export async function deleteSupplier(id: number): Promise<boolean> {
  const { data } = await apiClient.delete<ApiResponse<boolean>>(
    `/suppliers/${id}`
  )
  return data.data
}

export async function restoreSupplier(id: number): Promise<Supplier> {
  const { data } = await apiClient.post<ApiResponse<Supplier>>(
    `/suppliers/${id}/restore`
  )
  return data.data
}
