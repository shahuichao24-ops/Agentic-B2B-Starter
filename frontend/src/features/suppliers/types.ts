export type SupplierStatus = 'pending' | 'approved' | 'revision' | 'rejected'

export interface Supplier {
  id: number
  name: string
  credit_code: string
  contact_person: string
  contact_phone: string
  status: SupplierStatus
  review_notes: string | null
  created_at: string
  updated_at: string
}

export interface SupplierCreatePayload {
  name: string
  credit_code: string
  contact_person: string
  contact_phone: string
}

export interface SupplierReviewPayload {
  status: Exclude<SupplierStatus, 'pending'>
  review_notes?: string
}

export interface SupplierListParams {
  page: number
  page_size: number
  status?: SupplierStatus
  keyword?: string
}

export const STATUS_META: Record<
  SupplierStatus,
  { label: string; className: string }
> = {
  pending: {
    label: '待审核',
    className: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  },
  approved: {
    label: '已通过',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  revision: {
    label: '需补正',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  rejected: {
    label: '已驳回',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
}
