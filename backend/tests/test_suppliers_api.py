import time
from fastapi.testclient import TestClient
from app.main import app
from app.core.database import init_db

init_db()
client = TestClient(app)


def _unique_code() -> str:
    suffix = str(int(time.time() * 1000000))[-9:]
    return f"91330108{suffix}T"


def test_unified_error_envelope_for_404_and_rbac():
    """验证 404 路由与 RBAC 403 拒绝均被统一包装为 ApiResponse 外壳"""
    resp_404 = client.get("/api/v1/nonexistent-endpoint")
    assert resp_404.status_code == 404
    body_404 = resp_404.json()
    assert body_404["code"] == 404
    assert "message" in body_404
    assert body_404["data"] is None

    # 不带角色头 -> fail-closed 默认 operator -> 审核接口应 403
    resp_no_role = client.post(
        "/api/v1/suppliers/1/review",
        json={"status": "approved", "review_notes": "ok"},
    )
    assert resp_no_role.status_code == 403
    body_no_role = resp_no_role.json()
    assert body_no_role["code"] == 403
    assert "operator" in body_no_role["message"]

    # 伪造未知角色 -> 403
    resp_bad_role = client.delete(
        "/api/v1/suppliers/1",
        headers={"X-User-Role": "superadmin"},
    )
    assert resp_bad_role.status_code == 403
    assert resp_bad_role.json()["code"] == 403


def test_list_pagination_filter_and_review_flow():
    """验证分页、状态筛选、关键词检索与审核流转"""
    tenant = f"tenant-flow-{int(time.time() * 1000)}"
    code = _unique_code()
    headers = {"X-Tenant-Id": tenant, "X-User-Role": "admin"}

    # 创建
    create_resp = client.post(
        "/api/v1/suppliers",
        json={
            "name": "杭州合规测试科技有限公司",
            "credit_code": code,
            "contact_person": "陈工",
            "contact_phone": "13900001111",
        },
        headers=headers,
    )
    assert create_resp.status_code == 200
    created = create_resp.json()["data"]
    assert created["status"] == "pending"

    # 重复创建拦截
    dup_resp = client.post(
        "/api/v1/suppliers",
        json={
            "name": "杭州合规测试科技有限公司",
            "credit_code": code,
            "contact_person": "陈工",
            "contact_phone": "13900001111",
        },
        headers=headers,
    )
    assert dup_resp.status_code == 400
    assert dup_resp.json()["code"] == 400

    # 审核通过
    review_resp = client.post(
        f"/api/v1/suppliers/{created['id']}/review",
        json={"status": "approved", "review_notes": "资质核验通过"},
        headers={"X-Tenant-Id": tenant, "X-User-Role": "reviewer"},
    )
    assert review_resp.status_code == 200
    assert review_resp.json()["data"]["status"] == "approved"

    # 分页与关键词过滤
    list_resp = client.get(
        "/api/v1/suppliers?page=1&page_size=10&status=approved&keyword=合规测试",
        headers=headers,
    )
    assert list_resp.status_code == 200
    data = list_resp.json()["data"]
    assert data["total"] == 1
    assert data["items"][0]["credit_code"] == code
