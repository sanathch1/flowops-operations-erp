import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { requireAuth, allowRoles } from '../middleware/auth';

export const transferRouter=Router();

transferRouter.get('/',requireAuth,async(_req,res,next)=>{
  try{
    const r=await pool.query(`SELECT t.*, s.name source_location, d.name destination_location, it.name item
      FROM transfers t JOIN locations s ON s.id=t.source_location_id
      JOIN locations d ON d.id=t.destination_location_id JOIN items it ON it.id=t.item_id
      ORDER BY t.created_at DESC`);
    res.json(r.rows);
  }catch(e){next(e);}
});

transferRouter.post('/',requireAuth,allowRoles('ADMIN','OPERATIONS'),async(req,res,next)=>{
  try{
    const b=z.object({sourceLocationId:z.number().int().positive(),destinationLocationId:z.number().int().positive(),itemId:z.number().int().positive(),quantity:z.number().int().positive()}).parse(req.body);
    if(b.sourceLocationId===b.destinationLocationId) return res.status(400).json({message:'Source and destination must be different'});
    const r=await pool.query(`INSERT INTO transfers(source_location_id,destination_location_id,item_id,quantity,status)
      VALUES($1,$2,$3,$4,'REQUESTED') RETURNING *`,[b.sourceLocationId,b.destinationLocationId,b.itemId,b.quantity]);
    res.status(201).json(r.rows[0]);
  }catch(e){next(e);}
});

transferRouter.post('/:id/dispatch',requireAuth,allowRoles('ADMIN','OPERATIONS'),async(req,res,next)=>{
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const t=(await client.query('SELECT * FROM transfers WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0];
    if(!t) return res.status(404).json({message:'Transfer not found'});
    if(t.status!=='REQUESTED') return res.status(400).json({message:'Only requested transfers can be dispatched'});
    const inv=(await client.query(`SELECT * FROM inventory WHERE location_id=$1 AND item_id=$2 FOR UPDATE`,[t.source_location_id,t.item_id])).rows[0];
    if(!inv || Number(inv.physical_quantity)-Number(inv.reserved_quantity)<Number(t.quantity)) {
      throw Object.assign(new Error('Insufficient available inventory at source location'),{status:400});
    }
    await client.query('UPDATE inventory SET physical_quantity=physical_quantity-$1 WHERE id=$2',[t.quantity,inv.id]);
    await client.query(`UPDATE transfers SET status='DISPATCHED', dispatched_at=NOW() WHERE id=$1`,[t.id]);
    await client.query('COMMIT');
    res.json({message:'Transfer dispatched. Destination inventory will increase only after receipt.'});
  }catch(e){await client.query('ROLLBACK');next(e);}finally{client.release();}
});

transferRouter.post('/:id/receive',requireAuth,allowRoles('ADMIN','OPERATIONS'),async(req,res,next)=>{
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const t=(await client.query('SELECT * FROM transfers WHERE id=$1 FOR UPDATE',[req.params.id])).rows[0];
    if(!t) return res.status(404).json({message:'Transfer not found'});
    if(t.status==='RECEIVED') return res.status(400).json({message:'Transfer has already been received'});
    if(t.status!=='DISPATCHED') return res.status(400).json({message:'Only dispatched transfers can be received'});
    await client.query(`INSERT INTO inventory(item_id,location_id,batch,physical_quantity,reserved_quantity)
      VALUES($1,$2,'TRANSFER-IN',$3,0)
      ON CONFLICT(item_id,location_id,batch) DO UPDATE SET physical_quantity=inventory.physical_quantity+EXCLUDED.physical_quantity`,
      [t.item_id,t.destination_location_id,t.quantity]);
    await client.query(`UPDATE transfers SET status='RECEIVED', received_at=NOW() WHERE id=$1`,[t.id]);
    await client.query('COMMIT');
    res.json({message:'Transfer received and destination inventory updated.'});
  }catch(e){await client.query('ROLLBACK');next(e);}finally{client.release();}
});
