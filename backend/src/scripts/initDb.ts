import { pool } from '../db';
import bcrypt from 'bcrypt';

const schema = `
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DROP TABLE IF EXISTS order_reservations, customer_orders, transfers, work_orders, inventory_transactions, inventory, customers, items, categories, locations, users CASCADE;
CREATE TABLE users(id SERIAL PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('ADMIN','OPERATIONS','SALES')),created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE locations(id SERIAL PRIMARY KEY,name TEXT UNIQUE NOT NULL,code TEXT UNIQUE NOT NULL);
CREATE TABLE categories(id SERIAL PRIMARY KEY,name TEXT UNIQUE NOT NULL);
CREATE TABLE items(id SERIAL PRIMARY KEY,name TEXT NOT NULL,sku TEXT UNIQUE NOT NULL,category_id INT REFERENCES categories(id));
CREATE TABLE inventory(id SERIAL PRIMARY KEY,item_id INT NOT NULL REFERENCES items(id),location_id INT NOT NULL REFERENCES locations(id),batch TEXT NOT NULL,physical_quantity INT NOT NULL DEFAULT 0 CHECK(physical_quantity>=0),reserved_quantity INT NOT NULL DEFAULT 0 CHECK(reserved_quantity>=0 AND reserved_quantity<=physical_quantity),UNIQUE(item_id,location_id,batch));
CREATE TABLE inventory_transactions(id SERIAL PRIMARY KEY,inventory_id INT REFERENCES inventory(id),transaction_type TEXT NOT NULL,quantity INT NOT NULL,reference_type TEXT,reference_id TEXT UNIQUE,created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE work_orders(id SERIAL PRIMARY KEY,work_order_code TEXT UNIQUE NOT NULL DEFAULT ('WO-'||substr(gen_random_uuid()::text,1,8)),location_id INT NOT NULL REFERENCES locations(id),item_id INT NOT NULL REFERENCES items(id),required_quantity INT NOT NULL CHECK(required_quantity>0),assigned_user_id INT REFERENCES users(id),status TEXT NOT NULL CHECK(status IN ('ASSIGNED','IN_PROGRESS','COMPLETED')),created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE transfers(id SERIAL PRIMARY KEY,transfer_code TEXT UNIQUE NOT NULL DEFAULT ('TR-'||substr(gen_random_uuid()::text,1,8)),source_location_id INT NOT NULL REFERENCES locations(id),destination_location_id INT NOT NULL REFERENCES locations(id),item_id INT NOT NULL REFERENCES items(id),quantity INT NOT NULL CHECK(quantity>0),status TEXT NOT NULL CHECK(status IN ('REQUESTED','DISPATCHED','RECEIVED')),dispatched_at TIMESTAMP,received_at TIMESTAMP,created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE customers(id SERIAL PRIMARY KEY,name TEXT NOT NULL,email TEXT UNIQUE);
CREATE TABLE customer_orders(id SERIAL PRIMARY KEY,order_code TEXT UNIQUE NOT NULL DEFAULT ('ORD-'||substr(gen_random_uuid()::text,1,8)),customer_id INT REFERENCES customers(id),location_id INT REFERENCES locations(id),item_id INT REFERENCES items(id),quantity INT NOT NULL CHECK(quantity>0),status TEXT NOT NULL CHECK(status IN ('RESERVED','CANCELLED','FULFILLED')),created_at TIMESTAMP DEFAULT NOW());
CREATE TABLE order_reservations(id SERIAL PRIMARY KEY,order_id INT NOT NULL REFERENCES customer_orders(id),inventory_id INT NOT NULL REFERENCES inventory(id),quantity INT NOT NULL CHECK(quantity>0));
`;

async function main(){
  await pool.query(schema);
  const hash=await bcrypt.hash('Password@123',10);
  await pool.query(`INSERT INTO users(name,email,password_hash,role) VALUES
    ('Admin User','admin@flowops.local',$1,'ADMIN'),
    ('Operations User','operations@flowops.local',$1,'OPERATIONS'),
    ('Sales User','sales@flowops.local',$1,'SALES')`,[hash]);
  await pool.query(`INSERT INTO locations(name,code) VALUES ('Vadodara Warehouse','VAD'),('Ahmedabad Warehouse','AMD'),('Surat Warehouse','SRT')`);
  await pool.query(`INSERT INTO categories(name) VALUES ('Electronics'),('Components'),('Accessories')`);
  await pool.query(`INSERT INTO items(name,sku,category_id) VALUES ('Industrial Sensor','SEN-100',2),('Control Panel','CP-200',1),('Power Adapter','PA-300',3)`);
  await pool.query(`INSERT INTO inventory(item_id,location_id,batch,physical_quantity,reserved_quantity) VALUES
    (1,1,'BATCH-001',100,10),(1,2,'BATCH-001',80,0),(2,1,'BATCH-010',25,5),(3,3,'BATCH-021',150,20)`);
  await pool.query(`INSERT INTO customers(name,email) VALUES ('Apex Manufacturing','ops@apex.example'),('BlueStone Industries','purchase@bluestone.example')`);
  console.log('Database initialized successfully');
  await pool.end();
}
main().catch(async e=>{console.error(e);await pool.end();process.exit(1);});
