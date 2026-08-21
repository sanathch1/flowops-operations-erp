import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth, allowRoles } from '../middleware/auth';

export const workOrderRouter = Router();

workOrderRouter.get('/', requireAuth, async (_req,res,next)=>{
  try {
    const r = await pool.query(`
      SELECT wo.*, l.name location_name, it.name item_name, u.name assigned_user_name,
      GREATEST(wo.required_quantity - COALESCE(i.physical_quantity-i.reserved_quantity,0),0) shortage_quantity
      FROM work_orders wo
      JOIN locations l ON l.id=wo.location_id
      JOIN items it ON it.id=wo.item_id
      LEFT JOIN users u ON u.id=wo.assigned_user_id
      LEFT JOIN inventory i ON i.location_id=wo.location_id AND i.item_id=wo.item_id
      ORDER BY wo.created_at DESC`);
    res.json(r.rows);
  } catch(e){next(e);}
});

workOrderRouter.post('/', requireAuth, allowRoles('ADMIN'), async (req,res,next)=>{
  try {
    const body=z.object({locationId:z.number().int().positive(),itemId:z.number().int().positive(),requiredQuantity:z.number().int().positive(),assignedUserId:z.number().int().positive()}).parse(req.body);
    const r=await pool.query(`INSERT INTO work_orders(location_id,item_id,required_quantity,assigned_user_id,status)
      VALUES($1,$2,$3,$4,'ASSIGNED') RETURNING *`,[body.locationId,body.itemId,body.requiredQuantity,body.assignedUserId]);
    res.status(201).json(r.rows[0]);
  } catch(e){next(e);}
});

workOrderRouter.patch('/:id/status', requireAuth, allowRoles('ADMIN','OPERATIONS'), async(req,res,next)=>{
  try {
    const status=z.enum(['ASSIGNED','IN_PROGRESS','COMPLETED']).parse(req.body.status);
    const r=await pool.query('UPDATE work_orders SET status=$1 WHERE id=$2 RETURNING *',[status,req.params.id]);
    if(!r.rowCount) return res.status(404).json({message:'Work order not found'});
    res.json(r.rows[0]);
  } catch(e){next(e);}
});
