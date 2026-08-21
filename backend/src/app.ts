import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth';
import { inventoryRouter } from './routes/inventory';
import { workOrderRouter } from './routes/workOrders';
import { transferRouter } from './routes/transfers';
import { orderRouter } from './routes/orders';

export const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'FlowOps API' }));
app.use('/api/auth', authRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/work-orders', workOrderRouter);
app.use('/api/transfers', transferRouter);
app.use('/api/orders', orderRouter);

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});
