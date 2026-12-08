from typing import Optional
from sqlmodel import Session, select, func
from sqlalchemy import update
from app.core.tenant import get_current_tenant
from app.models.supplier import Supplier, SupplierCreate, SupplierUpdate, SupplierReview, SupplierStatus
from app.schemas.common import PaginationParams, PaginatedData
from app.models.base import utc_now

class SupplierService:
    @staticmethod
    def list_suppliers(
        session: Session,
        pagination: PaginationParams,
        status: Optional[SupplierStatus] = None,
        keyword: Optional[str] = None
    ) -> PaginatedData[Supplier]:
        """获取服务商分页列表"""
        query = select(Supplier).where(Supplier.is_deleted == False)

        if status:
            query = query.where(Supplier.status == status)
        if keyword:
            query = query.where(
                (Supplier.name.contains(keyword)) | 
                (Supplier.credit_code.contains(keyword)) |
                (Supplier.contact_person.contains(keyword))
            )

        # 统计总数
        count_query = select(func.count()).select_from(query.subquery())
        total = session.exec(count_query).one()

        # 分页排序（默认按创建时间倒序）
        offset = (pagination.page - 1) * pagination.page_size
        paged_query = query.order_by(Supplier.created_at.desc()).offset(offset).limit(pagination.page_size)
        items = list(session.exec(paged_query).all())

        return PaginatedData.create(
            items=items,
            total=total,
            page=pagination.page,
            page_size=pagination.page_size
        )

    @staticmethod
    def get_by_id(session: Session, supplier_id: int) -> Optional[Supplier]:
        """根据 ID 获取未删除的服务商"""
        query = select(Supplier).where(Supplier.id == supplier_id, Supplier.is_deleted == False)
        return session.exec(query).first()

    @staticmethod
    def check_duplicate_or_archived(session: Session, credit_code: str) -> Optional[dict]:
        """
        Core 表级直查统一社会信用代码是否已存在或已归档：
        通过 session.connection() 执行底层 Core 表级查询，彻底穿透 ORM Hook 过滤，直接核验物理表。
        """
        table = Supplier.__table__
        curr_tenant = get_current_tenant()
        stmt = (
            select(table.c.id, table.c.name, table.c.credit_code, table.c.is_deleted, table.c.tenant_id)
            .where(table.c.credit_code == credit_code, table.c.tenant_id == curr_tenant)
        )
        row = session.connection().execute(stmt).mappings().first()
        return dict(row) if row else None

    @staticmethod
    def get_by_credit_code(session: Session, credit_code: str) -> Optional[Supplier]:
        """根据信用代码查询当前租户下的服务商（遵循 ORM Hook 默认过滤）"""
        query = select(Supplier).where(Supplier.credit_code == credit_code)
        return session.exec(query).first()

    @staticmethod
    def create(session: Session, data: SupplierCreate) -> Supplier:
        """创建服务商"""
        supplier = Supplier.model_validate(data)
        supplier.tenant_id = get_current_tenant()
        supplier.status = SupplierStatus.PENDING
        session.add(supplier)
        session.commit()
        session.refresh(supplier)
        return supplier

    @staticmethod
    def review(session: Session, supplier: Supplier, review_data: SupplierReview) -> Supplier:
        """审核服务商准入状态流转"""
        supplier.status = review_data.status
        supplier.review_notes = review_data.review_notes
        supplier.updated_at = utc_now()
        session.add(supplier)
        session.commit()
        session.refresh(supplier)
        return supplier

    @staticmethod
    def soft_delete(session: Session, supplier: Supplier) -> bool:
        """软删除服务商"""
        supplier.is_deleted = True
        supplier.updated_at = utc_now()
        session.add(supplier)
        session.commit()
        return True

    @staticmethod
    def restore_by_id(session: Session, supplier_id: int) -> Optional[Supplier]:
        """
        Core 表级直查并恢复已被软删除的服务商：
        1. Core 表级直查核验：确保在当前租户下存在且已软删除；
        2. Core 表级 update 物理置回 is_deleted = False；
        3. 恢复后使用标准 ORM 查询装载并返回模型对象。
        """
        table = Supplier.__table__
        curr_tenant = get_current_tenant()
        stmt = (
            select(table.c.id, table.c.is_deleted)
            .where(table.c.id == supplier_id, table.c.tenant_id == curr_tenant)
        )
        row = session.connection().execute(stmt).mappings().first()
        if not row or not row["is_deleted"]:
            return None

        upd = (
            update(table)
            .where(table.c.id == supplier_id, table.c.tenant_id == curr_tenant)
            .values(is_deleted=False, updated_at=utc_now())
        )
        session.connection().execute(upd)
        session.commit()
        return session.exec(select(Supplier).where(Supplier.id == supplier_id)).first()

    @staticmethod
    def restore(session: Session, supplier: Supplier) -> Supplier:
        """从回收站恢复服务商（实例方式）"""
        return SupplierService.restore_by_id(session, supplier.id) or supplier
