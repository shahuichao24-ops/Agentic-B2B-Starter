import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { ThemeSwitch } from '@/components/theme-switch'
import { DataPagination } from '@/components/common/data-pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getDemoContext, setDemoContext, type DemoRole } from '@/lib/api'
import { listSuppliers } from './api'
import {
  SupplierCreateDialog,
  SupplierDeleteConfirm,
  SupplierDetailDialog,
  SupplierReviewDialog,
} from './components/supplier-dialogs'
import { STATUS_META, type Supplier, type SupplierStatus } from './types'

export function Suppliers() {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [statusFilter, setStatusFilter] = useState<SupplierStatus | 'all'>('all')
  const [keyword, setKeyword] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [demoRole, setDemoRole] = useState<DemoRole>(
    () => getDemoContext().role
  )

  const [createOpen, setCreateOpen] = useState(false)
  const [detailTarget, setDetailTarget] = useState<Supplier | null>(null)
  const [reviewTarget, setReviewTarget] = useState<Supplier | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['suppliers', page, pageSize, statusFilter, keyword, demoRole],
    queryFn: () =>
      listSuppliers({
        page,
        page_size: pageSize,
        status: statusFilter === 'all' ? undefined : statusFilter,
        keyword: keyword || undefined,
      }),
  })

  const refreshList = () => {
    queryClient.invalidateQueries({ queryKey: ['suppliers'] })
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setKeyword(searchInput.trim())
  }

  const handleRoleChange = (role: DemoRole) => {
    setDemoContext(getDemoContext().tenantId, role)
    setDemoRole(role)
  }

  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <>
      <Header fixed>
        <div className='me-auto flex items-center gap-2 text-sm'>
          <span className='text-muted-foreground'>业务管理</span>
          <span className='text-muted-foreground/50'>/</span>
          <span className='font-semibold text-foreground'>服务商准入</span>
        </div>
        <ThemeSwitch />
        <ProfileDropdown />
      </Header>

      <Main className='flex flex-1 flex-col gap-4'>
        <Card className='overflow-hidden rounded-xl border shadow-sm'>
          {/* 顶部紧凑 Toolbar（h-8 控件流） */}
          <div className='flex flex-wrap items-center justify-between gap-3 border-b p-4'>
            <form
              onSubmit={handleSearchSubmit}
              className='flex flex-wrap items-center gap-2'
            >
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder='搜索名称 / 信用代码 / 联系人'
                className='h-8 w-56 text-xs'
              />
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val as SupplierStatus | 'all')
                  setPage(1)
                }}
              >
                <SelectTrigger className='h-8 w-28 text-xs'>
                  <SelectValue placeholder='全部状态' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='all' className='text-xs'>
                    全部状态
                  </SelectItem>
                  <SelectItem value='pending' className='text-xs'>
                    待审核
                  </SelectItem>
                  <SelectItem value='approved' className='text-xs'>
                    已通过
                  </SelectItem>
                  <SelectItem value='revision' className='text-xs'>
                    需补正
                  </SelectItem>
                  <SelectItem value='rejected' className='text-xs'>
                    已驳回
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button type='submit' variant='outline' size='sm' className='h-8'>
                查询
              </Button>
              {(keyword || statusFilter !== 'all') && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  className='h-8 text-xs text-muted-foreground'
                  onClick={() => {
                    setSearchInput('')
                    setKeyword('')
                    setStatusFilter('all')
                    setPage(1)
                  }}
                >
                  重置
                </Button>
              )}
            </form>

            <div className='flex items-center gap-2'>
              <Select
                value={demoRole}
                onValueChange={(val) => handleRoleChange(val as DemoRole)}
              >
                <SelectTrigger className='h-8 w-32 text-xs'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='admin' className='text-xs'>
                    角色：管理员
                  </SelectItem>
                  <SelectItem value='reviewer' className='text-xs'>
                    角色：审核员
                  </SelectItem>
                  <SelectItem value='operator' className='text-xs'>
                    角色：经办人
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button
                size='sm'
                className='h-8'
                onClick={() => setCreateOpen(true)}
              >
                新增服务商
              </Button>
            </div>
          </div>

          {/* 视口防截断列表 */}
          <div className='overflow-x-auto'>
            <Table className='min-w-[860px]'>
              <TableHeader>
                <TableRow className='bg-muted/30 hover:bg-muted/30'>
                  <TableHead className='pl-6 text-left'>企业名称</TableHead>
                  <TableHead className='text-center'>
                    统一社会信用代码
                  </TableHead>
                  <TableHead className='text-center'>联系人</TableHead>
                  <TableHead className='text-center'>联系电话</TableHead>
                  <TableHead className='text-center'>准入状态</TableHead>
                  <TableHead className='text-center'>录入时间</TableHead>
                  <TableHead className='pr-6 text-center'>操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className='h-32 text-center text-sm text-muted-foreground'
                    >
                      正在加载服务商数据...
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className='h-32 text-center text-sm text-destructive'
                    >
                      {error instanceof Error
                        ? error.message
                        : '后端接口连接失败，请确认 FastAPI 服务已启动'}
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className='h-32 text-center text-sm text-muted-foreground'
                    >
                      暂无符合条件的服务商记录
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item) => {
                    const statusMeta = STATUS_META[item.status]
                    return (
                      <TableRow key={item.id}>
                        <TableCell className='pl-6 font-medium text-foreground'>
                          {item.name}
                        </TableCell>
                        <TableCell className='text-center font-mono text-xs text-muted-foreground'>
                          {item.credit_code}
                        </TableCell>
                        <TableCell className='text-center'>
                          {item.contact_person}
                        </TableCell>
                        <TableCell className='text-center text-muted-foreground'>
                          {item.contact_phone}
                        </TableCell>
                        <TableCell className='text-center'>
                          <Badge
                            variant='outline'
                            className={statusMeta.className}
                          >
                            {statusMeta.label}
                          </Badge>
                        </TableCell>
                        <TableCell className='text-center text-xs text-muted-foreground'>
                          {new Date(item.created_at).toLocaleDateString('zh-CN')}
                        </TableCell>
                        <TableCell className='pr-6 text-center'>
                          <div className='flex items-center justify-center gap-1'>
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-7 px-2 text-xs text-foreground'
                              onClick={() => setDetailTarget(item)}
                            >
                              详情
                            </Button>
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-7 px-2 text-xs text-primary'
                              onClick={() => setReviewTarget(item)}
                            >
                              审核
                            </Button>
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-7 px-2 text-xs text-destructive hover:text-destructive'
                              onClick={() => setDeleteTarget(item)}
                            >
                              删除
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          </div>

          <DataPagination
            currentPage={page}
            pageSize={pageSize}
            totalItems={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </Card>
      </Main>

      <SupplierCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={refreshList}
      />
      <SupplierDetailDialog
        supplier={detailTarget}
        onOpenChange={(open) => !open && setDetailTarget(null)}
      />
      <SupplierReviewDialog
        supplier={reviewTarget}
        onOpenChange={(open) => !open && setReviewTarget(null)}
        onSuccess={refreshList}
      />
      <SupplierDeleteConfirm
        supplier={deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onSuccess={refreshList}
      />
    </>
  )
}
