import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  createSupplier,
  deleteSupplier,
  restoreSupplier,
  reviewSupplier,
} from '../api'
import { STATUS_META, type Supplier } from '../types'

interface CreateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function SupplierCreateDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateDialogProps) {
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState('')
  const [creditCode, setCreditCode] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [contactPhone, setContactPhone] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createSupplier({
        name: name.trim(),
        credit_code: creditCode.trim(),
        contact_person: contactPerson.trim(),
        contact_phone: contactPhone.trim(),
      })
      toast.success('服务商录入成功')
      setName('')
      setCreditCode('')
      setContactPerson('')
      setContactPhone('')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '录入失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[88vh] max-w-lg overflow-y-auto rounded-xl'>
        <DialogHeader>
          <DialogTitle>新增服务商</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='space-y-4 py-2'>
          <div className='space-y-1.5'>
            <Label htmlFor='supplier-name'>企业名称</Label>
            <Input
              id='supplier-name'
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder='请输入营业执照企业全称'
            />
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='supplier-code'>统一社会信用代码</Label>
            <Input
              id='supplier-code'
              required
              minLength={18}
              maxLength={18}
              value={creditCode}
              onChange={(e) => setCreditCode(e.target.value.toUpperCase())}
              placeholder='18位统一社会信用代码'
            />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div className='space-y-1.5'>
              <Label htmlFor='supplier-person'>联系人</Label>
              <Input
                id='supplier-person'
                required
                minLength={2}
                maxLength={30}
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder='联系人姓名'
              />
            </div>
            <div className='space-y-1.5'>
              <Label htmlFor='supplier-phone'>联系电话</Label>
              <Input
                id='supplier-phone'
                required
                minLength={11}
                maxLength={15}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder='手机号或座机'
              />
            </div>
          </div>
          <DialogFooter className='pt-2'>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              取消
            </Button>
            <Button type='submit' disabled={submitting}>
              {submitting ? '提交中...' : '确认录入'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface DetailDialogProps {
  supplier: Supplier | null
  onOpenChange: (open: boolean) => void
}

export function SupplierDetailDialog({
  supplier,
  onOpenChange,
}: DetailDialogProps) {
  if (!supplier) return null
  const meta = STATUS_META[supplier.status]

  return (
    <Dialog open={!!supplier} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[88vh] max-w-lg overflow-y-auto rounded-xl'>
        <DialogHeader>
          <DialogTitle>服务商档案详情</DialogTitle>
        </DialogHeader>
        <div className='space-y-4 py-2 text-sm'>
          <div className='flex items-center justify-between border-b pb-3'>
            <span className='font-medium text-foreground'>{supplier.name}</span>
            <Badge variant='outline' className={meta.className}>
              {meta.label}
            </Badge>
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <div>
              <div className='text-xs text-muted-foreground'>
                统一社会信用代码
              </div>
              <div className='mt-1 font-mono text-foreground'>
                {supplier.credit_code}
              </div>
            </div>
            <div>
              <div className='text-xs text-muted-foreground'>录入时间</div>
              <div className='mt-1 text-foreground'>
                {new Date(supplier.created_at).toLocaleString('zh-CN')}
              </div>
            </div>
            <div>
              <div className='text-xs text-muted-foreground'>联系人</div>
              <div className='mt-1 text-foreground'>
                {supplier.contact_person}
              </div>
            </div>
            <div>
              <div className='text-xs text-muted-foreground'>联系电话</div>
              <div className='mt-1 text-foreground'>
                {supplier.contact_phone}
              </div>
            </div>
          </div>
          <div>
            <div className='text-xs text-muted-foreground'>审核意见</div>
            <div className='mt-1 rounded-lg border bg-muted/30 p-3 text-foreground'>
              {supplier.review_notes || '暂无审核记录'}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface ReviewDialogProps {
  supplier: Supplier | null
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function SupplierReviewDialog({
  supplier,
  onOpenChange,
  onSuccess,
}: ReviewDialogProps) {
  const [status, setStatus] = useState<'approved' | 'revision' | 'rejected'>(
    'approved'
  )
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!supplier) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await reviewSupplier(supplier.id, {
        status,
        review_notes: notes.trim() || undefined,
      })
      toast.success('审核结果已更新')
      setNotes('')
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '审核失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={!!supplier} onOpenChange={onOpenChange}>
      <DialogContent className='max-h-[88vh] max-w-md overflow-y-auto rounded-xl'>
        <DialogHeader>
          <DialogTitle>准入审核 · {supplier.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className='space-y-4 py-2'>
          <div className='space-y-1.5'>
            <Label>审核结论</Label>
            <Select
              value={status}
              onValueChange={(val) =>
                setStatus(val as 'approved' | 'revision' | 'rejected')
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='approved'>准入通过</SelectItem>
                <SelectItem value='revision'>退回补正</SelectItem>
                <SelectItem value='rejected'>不予准入（驳回）</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-1.5'>
            <Label htmlFor='review-notes'>审核说明</Label>
            <Textarea
              id='review-notes'
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder='请输入资质核验意见或补正要求'
            />
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              取消
            </Button>
            <Button type='submit' disabled={submitting}>
              {submitting ? '提交中...' : '提交审核'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface DeleteConfirmProps {
  supplier: Supplier | null
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function SupplierDeleteConfirm({
  supplier,
  onOpenChange,
  onSuccess,
}: DeleteConfirmProps) {
  const [loading, setLoading] = useState(false)

  if (!supplier) return null

  const handleConfirm = async () => {
    setLoading(true)
    const target = supplier
    try {
      await deleteSupplier(target.id)
      onOpenChange(false)
      onSuccess()
      toast.success(`已将「${target.name}」移至回收站`, {
        action: {
          label: '撤销恢复',
          onClick: async () => {
            try {
              await restoreSupplier(target.id)
              toast.success(`已恢复「${target.name}」`)
              onSuccess()
            } catch (err) {
              toast.error(err instanceof Error ? err.message : '恢复失败')
            }
          },
        },
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : '删除失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ConfirmDialog
      open={!!supplier}
      onOpenChange={onOpenChange}
      title='确认移至回收站'
      content={`确认将服务商「${supplier.name}」软删除？删除后可通过回收站恢复，同一信用代码不可重复录入。`}
      confirmText='确认删除'
      loading={loading}
      onConfirm={handleConfirm}
    />
  )
}
