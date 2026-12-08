import time
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import init_db

init_db()
client = TestClient(app)

def test_tenant_soft_delete_restore_and_isolation():
    """
    全流程验收测试：
    1. Hook 只留静态条件，不再用请求参数决定 WHERE 结构；
    2. restore 与'已归档'判断改走 Core 表级直查；
    3. 验收标准：
       - 删除 -> 恢复 200 且列表可见；
       - 删除后重建提示含'已归档'；
       - 随后用 X-Tenant-Id: tenant-b 查列表绝不能出现 tenant-a 的行。
    """
    code_num = str(int(time.time() * 1000))[-9:]
    credit_code_test = f"91330108{code_num}A"
    tenant_a = f"tenant-a-{code_num}"
    tenant_b = f"tenant-b-{code_num}"

    create_payload = {
        "name": f"租户A核心供应商_{code_num}",
        "credit_code": credit_code_test,
        "contact_person": "测试员A",
        "contact_phone": "13812345678"
    }
    headers_a = {"X-Tenant-Id": tenant_a, "X-User-Role": "admin"}
    headers_b = {"X-Tenant-Id": tenant_b, "X-User-Role": "admin"}

    # 1. 创建 tenant-a 服务商
    resp = client.post("/api/v1/suppliers", json=create_payload, headers=headers_a)
    assert resp.status_code == 200, f"创建失败: {resp.text}"
    supplier_id = resp.json()["data"]["id"]
    from app.core.database import Session, engine
    from app.models.supplier import Supplier
    from sqlalchemy import select as sa_select
    with Session(engine) as s:
        r = s.connection().execute(sa_select(Supplier.__table__).where(Supplier.__table__.c.id == supplier_id)).mappings().first()
        print("AFTER STEP 1, DB ROW:", dict(r))

    # 2. 查 tenant-a 列表，确认存在
    resp = client.get("/api/v1/suppliers", headers=headers_a)
    assert resp.status_code == 200
    list_a = resp.json()["data"]["items"]
    assert any(s["id"] == supplier_id for s in list_a), "新建服务商未在列表中"

    # 3. 软删除该服务商
    resp = client.delete(f"/api/v1/suppliers/{supplier_id}", headers=headers_a)
    assert resp.status_code == 200, f"删除失败: {resp.text}"

    # 验证删除后列表不可见
    resp = client.get("/api/v1/suppliers", headers=headers_a)
    list_a_after_del = resp.json()["data"]["items"]
    assert not any(s["id"] == supplier_id for s in list_a_after_del), "删除后服务商依然可见"

    # 4. 删除后重建尝试 -> 提示必须包含"已归档"
    resp = client.post("/api/v1/suppliers", json=create_payload, headers=headers_a)
    assert resp.status_code == 400, f"删除后重建应返回 400, 实际: {resp.status_code}"
    assert "已归档" in resp.json()["message"], f"提示信息未包含'已归档': {resp.json()}"

    # 5. 恢复该服务商 -> 恢复 200 且列表重新可见
    resp = client.post(f"/api/v1/suppliers/{supplier_id}/restore", headers=headers_a)
    assert resp.status_code == 200, f"恢复失败: {resp.text}"
    restored_data = resp.json()["data"]
    assert restored_data["id"] == supplier_id

    # 再次查列表，恢复可见
    resp = client.get("/api/v1/suppliers", headers=headers_a)
    list_a_after_restore = resp.json()["data"]["items"]
    assert any(s["id"] == supplier_id for s in list_a_after_restore), "恢复后未重新在列表中出现"

    # 6. 使用 X-Tenant-Id: tenant-b 查列表 -> 绝不能出现 tenant-a 的行
    resp = client.get("/api/v1/suppliers", headers=headers_b)
    assert resp.status_code == 200
    list_b = resp.json()["data"]["items"]
    tenant_a_leak = [s for s in list_b if s.get("id") == supplier_id]
    assert len(tenant_a_leak) == 0, f"严重漏洞！tenant-b 列表中出现了 tenant-a 的数据: {tenant_a_leak}"

    print("ALL ASSERTIONS PASSED! 100% 验收成功！")

if __name__ == "__main__":
    test_tenant_soft_delete_restore_and_isolation()
