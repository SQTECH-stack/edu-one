from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app import models, schemas
from app.dependencies import require_role, get_client_ip, log_operation

router = APIRouter(prefix="/cluster", tags=["集群节点"])

@router.get("/nodes", response_model=List[schemas.ClusterNodeOut])
def list_nodes(db: Session = Depends(get_db)):
    return db.query(models.ClusterNode).order_by(models.ClusterNode.name).all()

@router.post("/nodes", response_model=schemas.ClusterNodeOut)
def create_node(req: schemas.ClusterNodeCreate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    n = models.ClusterNode(**req.model_dump())
    db.add(n)
    db.commit()
    db.refresh(n)
    log_operation(db, current_user.id, current_user.name, "节点创建", n.name, f"创建集群节点: {n.name}", get_client_ip(request))
    return n

@router.put("/nodes/{nid}", response_model=schemas.ClusterNodeOut)
def update_node(nid: str, req: schemas.ClusterNodeUpdate, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    n = db.query(models.ClusterNode).filter(models.ClusterNode.id == nid).first()
    if not n:
        raise HTTPException(status_code=404, detail="节点不存在")
    for k, v in req.model_dump(exclude_unset=True).items():
        setattr(n, k, v)
    n.last_heartbeat = datetime.utcnow()
    db.commit()
    db.refresh(n)
    return n

@router.delete("/nodes/{nid}")
def delete_node(nid: str, request: Request, db: Session = Depends(get_db), current_user: models.User = Depends(require_role('admin'))):
    n = db.query(models.ClusterNode).filter(models.ClusterNode.id == nid).first()
    if not n:
        raise HTTPException(status_code=404, detail="节点不存在")
    db.delete(n)
    db.commit()
    log_operation(db, current_user.id, current_user.name, "节点删除", n.name, f"删除集群节点: {n.name}", get_client_ip(request))
    return {"success": True}
