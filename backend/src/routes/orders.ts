import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth, allowRoles } from '../middleware/auth';

export const orderRouter=Router();

orderRouter.get('/',requireAuth,async(_req,res,next)=>{
  try{
    const r=await pool.query(`SELECT o.*, c.name customer_name, l.name location_name, it.name item_name
      FROM customer_orders o JOIN customers c ON c.id=o.customer_id
      JOIN locations l ON l.id=o.location_id JOIN items it ON it.id=o.item_id
      ORDER BY o.created_at DESC`);
    res.json(r.rows);
  }catch(e){next(e);}
});

orderRouter.post('/',requireAuth,allowRoles('SALES','ADMIN'),async(req,res,next)=>{
  const client=await pool.connect();
  try{
    const b=z.object({customerId:z.number().int().positive(),locationId:z.number().int().positive(),itemId:z.number().int().positive(),quantity:z.number().int().positive()}).parse(req.body);
    await client.query('BEGIN');
    const inv=(await client.query(`SELECT * FROM inventory WHERE location_id=$1 AND item_id=$2 FOR UPDATE`,[b.locationId,b.itemId])).rows[0];
    if(!inv || Number(inv.physical_quantity)-Number(inv.reserved_quantity)<b.quantity){
      throw Object.assign(new Error('Cannot reserve more than available inventory'),{status:400});
    }
    await client.query('UPDATE inventory SET reserved_quantity=reserved_quantity+$1 WHERE id=$2',[b.quantity,inv.id]);
    const order=(await client.query(`INSERT INTO customer_orders(customer_id,location_id,item_id,quantity,status)
      VALUES($1,$2,$3,$4,'RESERVED') RETURNING *`,[b.customerId,b.locationId,b.itemId,b.quantity])).rows[0];
    await client.query('INSERT INTO order_reservations(order_id,inventory_id,quantity) VALUES($1,$2,$3)',[order.id,inv.id,b.quantity]);
    await client.query('COMMIT');
    res.status(201).json(order);
  }catch(e){await client.query('ROLLBACK');next(e);}finally{client.release();}
});
