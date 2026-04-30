from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_current_active_user, get_client_ip, log_operation

router = APIRouter(prefix="/vms", tags=["虚拟机"])

# --- 模板 ---
@router.get("/templates", response_model=List[schemas.VMTemplateOut])
def list_templates(db: Session = Depends(get_db)):
    return db.query(models.VMTemplate).all()

@router.post("/templates", response_model=schemas.VMTemplateOut)
def create_template(req: schemas.VMTemplateCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    t = models.VMTemplate(**req.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    log_operation(db, current_user.id, current_user.name, "VM模板创建", t.name, f"创建VM模板: {t.name}", get_client_ip(request))
    return t

@router.put("/templates/{tid}", response_model=schemas.VMTemplateOut)
def update_template(tid: str, req: schemas.VMTemplateUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    t = db.query(models.VMTemplate).filter(models.VMTemplate.id == tid).first()
    if not t:
        raise HTTPException(status_code=404, detail="模板不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return t

@router.delete("/templates/{tid}")
def delete_template(tid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    t = db.query(models.VMTemplate).filter(models.VMTemplate.id == tid).first()
    if not t:
        raise HTTPException(status_code=404, detail="模板不存在")
    db.delete(t)
    db.commit()
    return {"success": True}

# --- 实例 ---
@router.get("/instances", response_model=List[schemas.VMInstanceOut])
def list_instances(
    user_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_active_user)
):
    q = db.query(models.VMInstance)
    if current_user.role == 'student':
        q = q.filter(models.VMInstance.user_id == current_user.id)
    elif user_id:
        q = q.filter(models.VMInstance.user_id == user_id)
    if status:
        q = q.filter(models.VMInstance.status == status)
    return q.order_by(models.VMInstance.created_at.desc()).all()

@router.post("/instances", response_model=schemas.VMInstanceOut)
def create_instance(req: schemas.VMInstanceCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'student'))):
    if current_user.role == 'student':
        req.user_id = current_user.id
    inst = models.VMInstance(**req.model_dump())
    db.add(inst)
    db.commit()
    db.refresh(inst)
    log_operation(db, current_user.id, current_user.name, "VM创建", inst.name, f"创建VM实例: {inst.name}", get_client_ip(request))
    return inst

@router.put("/instances/{iid}", response_model=schemas.VMInstanceOut)
def update_instance(iid: str, req: schemas.VMInstanceUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'student'))):
    inst = db.query(models.VMInstance).filter(models.VMInstance.id == iid).first()
    if not inst:
        raise HTTPException(status_code=404, detail="实例不存在")
    if current_user.role == 'student' and inst.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(inst, k, v)
    db.commit()
    db.refresh(inst)
    log_operation(db, current_user.id, current_user.name, "VM更新", inst.name, f"更新VM: {inst.name}", get_client_ip(request))
    return inst

@router.post("/instances/{iid}/action")
def vm_action(iid: str, action: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'student'))):
    inst = db.query(models.VMInstance).filter(models.VMInstance.id == iid).first()
    if not inst:
        raise HTTPException(status_code=404, detail="实例不存在")
    if current_user.role == 'student' and inst.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    if action in ('start', 'running'):
        inst.status = 'running'
    elif action in ('stop', 'stopped'):
        inst.status = 'stopped'
    elif action == 'pause':
        inst.status = 'paused'
    elif action == 'reset':
        inst.status = 'running'
    db.commit()
    log_operation(db, current_user.id, current_user.name, f"VM{action}", inst.name, f"执行VM操作: {action}", get_client_ip(request))
    return {"success": True, "status": inst.status}

@router.delete("/instances/{iid}")
def delete_instance(iid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin', 'student'))):
    inst = db.query(models.VMInstance).filter(models.VMInstance.id == iid).first()
    if not inst:
        raise HTTPException(status_code=404, detail="实例不存在")
    if current_user.role == 'student' and inst.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="权限不足")
    db.delete(inst)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "VM删除", inst.name, f"删除VM: {inst.name}", get_client_ip(request))
    return {"success": True}
