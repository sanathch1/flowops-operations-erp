import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import './styles.css';

const api = axios.create({
  baseURL: 'http://localhost:4000/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flowops_token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

type User = {
  name: string;
  email: string;
  role: string;
};

type ModalType =
  | 'inventory'
  | 'workOrder'
  | 'transfer'
  | 'order'
  | null;

function App() {
  const [user, setUser] = useState<User | null>(
    JSON.parse(localStorage.getItem('flowops_user') || 'null')
  );

  const [page, setPage] = useState('Inventory');
  const [data, setData] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState<ModalType>(null);

  const [login, setLogin] = useState({
    email: 'admin@flowops.local',
    password: 'Password@123'
  });

  const [inventoryForm, setInventoryForm] = useState({
    itemId: '',
    locationId: '',
    batch: '',
    quantity: ''
  });

  const [workOrderForm, setWorkOrderForm] = useState({
    locationId: '',
    itemId: '',
    requiredQuantity: '',
    assignedUserId: ''
  });

  const [transferForm, setTransferForm] = useState({
    sourceLocationId: '',
    destinationLocationId: '',
    itemId: '',
    quantity: ''
  });

  const [orderForm, setOrderForm] = useState({
    customerId: '',
    locationId: '',
    itemId: '',
    quantity: ''
  });

  const endpoints: Record<string, string> = {
    Inventory: '/inventory',
    'Work Orders': '/work-orders',
    'Internal Transfers': '/transfers',
    'Customer Orders': '/orders'
  };

  const load = async (selectedPage = page) => {
    try {
      setMessage('');

      const response = await api.get(endpoints[selectedPage]);

      setData(response.data);
    } catch (error: any) {
      setMessage(
        error.response?.data?.message || 'Unable to load data'
      );
    }
  };

  useEffect(() => {
    if (user) {
      load();
    }
  }, [page, user]);

  const closeModal = () => {
    setModal(null);
  };

  const showSuccess = async (text: string) => {
    setMessage(text);
    closeModal();
    await load();
  };

  const handleLogin = async () => {
    try {
      setMessage('');

      const response = await api.post('/auth/login', login);

      localStorage.setItem(
        'flowops_token',
        response.data.token
      );

      localStorage.setItem(
        'flowops_user',
        JSON.stringify(response.data.user)
      );

      setUser(response.data.user);
    } catch (error: any) {
      setMessage(
        error.response?.data?.message || 'Login failed'
      );
    }
  };

  const submitInventory = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    try {
      await api.post('/inventory', {
        itemId: Number(inventoryForm.itemId),
        locationId: Number(inventoryForm.locationId),
        batch: inventoryForm.batch,
        quantity: Number(inventoryForm.quantity)
      });

      setInventoryForm({
        itemId: '',
        locationId: '',
        batch: '',
        quantity: ''
      });

      await showSuccess('Inventory added successfully.');
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to add inventory'
      );
    }
  };

  const submitWorkOrder = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    try {
      await api.post('/work-orders', {
        locationId: Number(workOrderForm.locationId),
        itemId: Number(workOrderForm.itemId),
        requiredQuantity: Number(
          workOrderForm.requiredQuantity
        ),
        assignedUserId: Number(
          workOrderForm.assignedUserId
        )
      });

      setWorkOrderForm({
        locationId: '',
        itemId: '',
        requiredQuantity: '',
        assignedUserId: ''
      });

      await showSuccess('Work order created successfully.');
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to create work order'
      );
    }
  };

  const updateWorkOrderStatus = async (
    id: number,
    status: string
  ) => {
    try {
      await api.patch(
        `/work-orders/${id}/status`,
        { status }
      );

      await showSuccess(
        `Work order updated to ${status}.`
      );
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to update work order'
      );
    }
  };

  const submitTransfer = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    try {
      await api.post('/transfers', {
        sourceLocationId: Number(
          transferForm.sourceLocationId
        ),
        destinationLocationId: Number(
          transferForm.destinationLocationId
        ),
        itemId: Number(transferForm.itemId),
        quantity: Number(transferForm.quantity)
      });

      setTransferForm({
        sourceLocationId: '',
        destinationLocationId: '',
        itemId: '',
        quantity: ''
      });

      await showSuccess('Transfer created successfully.');
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to create transfer'
      );
    }
  };

  const dispatchTransfer = async (id: number) => {
    try {
      const response = await api.post(
        `/transfers/${id}/dispatch`
      );

      await showSuccess(
        response.data.message || 'Transfer dispatched.'
      );
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to dispatch transfer'
      );
    }
  };

  const receiveTransfer = async (id: number) => {
    try {
      const response = await api.post(
        `/transfers/${id}/receive`
      );

      await showSuccess(
        response.data.message || 'Transfer received.'
      );
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to receive transfer'
      );
    }
  };

  const submitOrder = async (
    event: React.FormEvent
  ) => {
    event.preventDefault();

    try {
      await api.post('/orders', {
        customerId: Number(orderForm.customerId),
        locationId: Number(orderForm.locationId),
        itemId: Number(orderForm.itemId),
        quantity: Number(orderForm.quantity)
      });

      setOrderForm({
        customerId: '',
        locationId: '',
        itemId: '',
        quantity: ''
      });

      await showSuccess(
        'Customer order created and inventory reserved.'
      );
    } catch (error: any) {
      setMessage(
        error.response?.data?.message ||
          'Unable to create customer order'
      );
    }
  };

  if (!user) {
    return (
      <main className="login">
        <section className="login-card">
          <div className="brand">FlowOps</div>
          <p>Operations ERP</p>
          <h1>Sign in</h1>

          <input
            value={login.email}
            onChange={(e) =>
              setLogin({
                ...login,
                email: e.target.value
              })
            }
            placeholder="Email"
          />

          <input
            type="password"
            value={login.password}
            onChange={(e) =>
              setLogin({
                ...login,
                password: e.target.value
              })
            }
            placeholder="Password"
          />

          <button onClick={handleLogin}>
            Sign in
          </button>

          {message && (
            <div className="error">{message}</div>
          )}

          <small>
            Demo: admin@flowops.local / Password@123
          </small>
        </section>
      </main>
    );
  }

  const columns =
    data.length > 0
      ? Object.keys(data[0]).filter(
          (key) =>
            ![
              'password_hash',
              'created_at',
              'updated_at'
            ].includes(key)
        )
      : [];

  const canManageOperations =
    user.role === 'ADMIN' ||
    user.role === 'OPERATIONS';

  const canCreateWorkOrder =
    user.role === 'ADMIN';

  const canCreateOrder =
    user.role === 'ADMIN' ||
    user.role === 'SALES';

  const openCreateModal = () => {
    if (page === 'Inventory') {
      setModal('inventory');
    }

    if (page === 'Work Orders') {
      setModal('workOrder');
    }

    if (page === 'Internal Transfers') {
      setModal('transfer');
    }

    if (page === 'Customer Orders') {
      setModal('order');
    }
  };

  const canCreateCurrent =
    (page === 'Inventory' && canManageOperations) ||
    (page === 'Work Orders' && canCreateWorkOrder) ||
    (page === 'Internal Transfers' &&
      canManageOperations) ||
    (page === 'Customer Orders' &&
      canCreateOrder);

  return (
    <div className="shell">

      <aside>
        <div className="logo">
          FlowOps <span>ERP</span>
        </div>

        {[
          'Inventory',
          'Work Orders',
          'Internal Transfers',
          'Customer Orders'
        ].map((item) => (
          <button
            key={item}
            className={
              page === item ? 'active' : ''
            }
            onClick={() => {
              setPage(item);
              setMessage('');
            }}
          >
            {item}
          </button>
        ))}

        <div className="user">
          <strong>{user.name}</strong>
          <small>{user.role}</small>

          <button
            onClick={() => {
              localStorage.clear();
              setUser(null);
              setData([]);
            }}
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="content">

        <header>
          <div>
            <h1>{page}</h1>
            <p>
              Manage {page.toLowerCase()} across your
              locations.
            </p>
          </div>

          <div className="header-actions">

            {canCreateCurrent && (
              <button
                className="primary-btn"
                onClick={openCreateModal}
              >
                + Create
              </button>
            )}

            <button
              className="refresh-btn"
              onClick={() => load()}
            >
              Refresh
            </button>

          </div>
        </header>

        {message && (
          <div
            className={
              message
                .toLowerCase()
                .includes('success') ||
              message
                .toLowerCase()
                .includes('updated') ||
              message
                .toLowerCase()
                .includes('dispatched') ||
              message
                .toLowerCase()
                .includes('received') ||
              message
                .toLowerCase()
                .includes('reserved')
                ? 'success'
                : 'error'
            }
          >
            {message}
          </div>
        )}

        <div className="card">

          {data.length > 0 ? (
            <table>
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column}>
                      {column.replaceAll('_', ' ')}
                    </th>
                  ))}

                  {page === 'Work Orders' &&
                    canManageOperations && (
                      <th>Actions</th>
                    )}

                  {page === 'Internal Transfers' &&
                    canManageOperations && (
                      <th>Actions</th>
                    )}
                </tr>
              </thead>

              <tbody>
                {data.map((row, index) => (
                  <tr key={index}>

                    {columns.map((column) => (
                      <td key={column}>
                        {String(
                          row[column] ?? ''
                        )}
                      </td>
                    ))}

                    {page === 'Work Orders' &&
                      canManageOperations && (
                        <td className="actions">

                          {row.status === 'ASSIGNED' && (
                            <button
                              className="small-btn"
                              onClick={() =>
                                updateWorkOrderStatus(
                                  row.id,
                                  'IN_PROGRESS'
                                )
                              }
                            >
                              Start
                            </button>
                          )}

                          {row.status ===
                            'IN_PROGRESS' && (
                            <button
                              className="small-btn"
                              onClick={() =>
                                updateWorkOrderStatus(
                                  row.id,
                                  'COMPLETED'
                                )
                              }
                            >
                              Complete
                            </button>
                          )}

                        </td>
                      )}

                    {page ===
                      'Internal Transfers' &&
                      canManageOperations && (
                        <td className="actions">

                          {row.status ===
                            'REQUESTED' && (
                            <button
                              className="small-btn"
                              onClick={() =>
                                dispatchTransfer(
                                  row.id
                                )
                              }
                            >
                              Dispatch
                            </button>
                          )}

                          {row.status ===
                            'DISPATCHED' && (
                            <button
                              className="small-btn"
                              onClick={() =>
                                receiveTransfer(
                                  row.id
                                )
                              }
                            >
                              Receive
                            </button>
                          )}

                        </td>
                      )}

                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="empty">
              No records found.
            </p>
          )}

        </div>
      </main>

      {modal === 'inventory' && (
        <Modal title="Add Inventory">
          <form onSubmit={submitInventory}>
            <NumberInput
              label="Item ID"
              value={inventoryForm.itemId}
              onChange={(value) =>
                setInventoryForm({
                  ...inventoryForm,
                  itemId: value
                })
              }
            />

            <NumberInput
              label="Location ID"
              value={inventoryForm.locationId}
              onChange={(value) =>
                setInventoryForm({
                  ...inventoryForm,
                  locationId: value
                })
              }
            />

            <TextInput
              label="Batch"
              value={inventoryForm.batch}
              onChange={(value) =>
                setInventoryForm({
                  ...inventoryForm,
                  batch: value
                })
              }
            />

            <NumberInput
              label="Quantity"
              value={inventoryForm.quantity}
              onChange={(value) =>
                setInventoryForm({
                  ...inventoryForm,
                  quantity: value
                })
              }
            />

            <ModalActions
              close={closeModal}
              submit="Add Stock"
            />
          </form>
        </Modal>
      )}

      {modal === 'workOrder' && (
        <Modal title="Create Work Order">
          <form onSubmit={submitWorkOrder}>
            <NumberInput
              label="Location ID"
              value={workOrderForm.locationId}
              onChange={(value) =>
                setWorkOrderForm({
                  ...workOrderForm,
                  locationId: value
                })
              }
            />

            <NumberInput
              label="Item ID"
              value={workOrderForm.itemId}
              onChange={(value) =>
                setWorkOrderForm({
                  ...workOrderForm,
                  itemId: value
                })
              }
            />

            <NumberInput
              label="Required Quantity"
              value={
                workOrderForm.requiredQuantity
              }
              onChange={(value) =>
                setWorkOrderForm({
                  ...workOrderForm,
                  requiredQuantity: value
                })
              }
            />

            <NumberInput
              label="Assigned User ID"
              value={
                workOrderForm.assignedUserId
              }
              onChange={(value) =>
                setWorkOrderForm({
                  ...workOrderForm,
                  assignedUserId: value
                })
              }
            />

            <ModalActions
              close={closeModal}
              submit="Create Work Order"
            />
          </form>
        </Modal>
      )}

      {modal === 'transfer' && (
        <Modal title="Create Internal Transfer">
          <form onSubmit={submitTransfer}>
            <NumberInput
              label="Source Location ID"
              value={
                transferForm.sourceLocationId
              }
              onChange={(value) =>
                setTransferForm({
                  ...transferForm,
                  sourceLocationId: value
                })
              }
            />

            <NumberInput
              label="Destination Location ID"
              value={
                transferForm.destinationLocationId
              }
              onChange={(value) =>
                setTransferForm({
                  ...transferForm,
                  destinationLocationId: value
                })
              }
            />

            <NumberInput
              label="Item ID"
              value={transferForm.itemId}
              onChange={(value) =>
                setTransferForm({
                  ...transferForm,
                  itemId: value
                })
              }
            />

            <NumberInput
              label="Quantity"
              value={transferForm.quantity}
              onChange={(value) =>
                setTransferForm({
                  ...transferForm,
                  quantity: value
                })
              }
            />

            <ModalActions
              close={closeModal}
              submit="Create Transfer"
            />
          </form>
        </Modal>
      )}

      {modal === 'order' && (
        <Modal title="Create Customer Order">
          <form onSubmit={submitOrder}>
            <NumberInput
              label="Customer ID"
              value={orderForm.customerId}
              onChange={(value) =>
                setOrderForm({
                  ...orderForm,
                  customerId: value
                })
              }
            />

            <NumberInput
              label="Location ID"
              value={orderForm.locationId}
              onChange={(value) =>
                setOrderForm({
                  ...orderForm,
                  locationId: value
                })
              }
            />

            <NumberInput
              label="Item ID"
              value={orderForm.itemId}
              onChange={(value) =>
                setOrderForm({
                  ...orderForm,
                  itemId: value
                })
              }
            />

            <NumberInput
              label="Quantity"
              value={orderForm.quantity}
              onChange={(value) =>
                setOrderForm({
                  ...orderForm,
                  quantity: value
                })
              }
            />

            <ModalActions
              close={closeModal}
              submit="Create & Reserve"
            />
          </form>
        </Modal>
      )}

    </div>
  );
}

function Modal({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2>{title}</h2>
            <p>
              Complete the required details and submit.
            </p>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}

function NumberInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}

      <input
        type="number"
        min="1"
        required
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
      />
    </label>
  );
}

function TextInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}

      <input
        required
        value={value}
        onChange={(e) =>
          onChange(e.target.value)
        }
      />
    </label>
  );
}

function ModalActions({
  close,
  submit
}: {
  close: () => void;
  submit: string;
}) {
  return (
    <div className="modal-actions">
      <button
        type="button"
        className="secondary-btn"
        onClick={close}
      >
        Cancel
      </button>

      <button
        type="submit"
        className="primary-btn"
      >
        {submit}
      </button>
    </div>
  );
}

createRoot(
  document.getElementById('root')!
).render(<App />);