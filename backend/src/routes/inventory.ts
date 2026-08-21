import { Router } from 'express';
import { pool } from '../db';
import { requireAuth, allowRoles } from '../middleware/auth';

export const inventoryRouter = Router();

inventoryRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT i.id, it.name AS item, c.name AS category, l.name AS location, i.batch,
             i.physical_quantity, i.reserved_quantity,
             (i.physical_quantity - i.reserved_quantity) AS available_quantity
      FROM inventory i
      JOIN items it ON it.id=i.item_id
      JOIN categories c ON c.id=it.category_id
      JOIN locations l ON l.id=i.location_id
      ORDER BY i.id`);
    res.json(result.rows);
  } catch (e) { next(e); }
});

inventoryRouter.post('/', requireAuth, allowRoles('ADMIN','OPERATIONS'), async (req, res, next) => {
  try {
    const { itemId, locationId, batch, quantity } = req.body;
    if (!Number.isInteger(quantity) || quantity <= 0) return res.status(400).json({ message:'Quantity must be a positive integer' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const inv = await client.query(`
        INSERT INTO inventory(item_id, location_id, batch, physical_quantity, reserved_quantity)
        VALUES($1,$2,$3,$4,0)
        ON CONFLICT(item_id, location_id, batch)
        DO UPDATE SET physical_quantity = inventory.physical_quantity + EXCLUDED.physical_quantity
        RETURNING id`, [itemId, locationId, batch, quantity]);
      await client.query(`INSERT INTO inventory_transactions(inventory_id, transaction_type, quantity, reference_type, reference_id)
                          VALUES($1,'ADJUSTMENT_IN',$2,'MANUAL', gen_random_uuid()::text)`, [inv.rows[0].id, quantity]);
      await client.query('COMMIT');
      res.status(201).json({ message:'Inventory added successfully' });
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  } catch (e) { next(e); }
});
