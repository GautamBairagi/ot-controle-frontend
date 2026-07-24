import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { ClientManager } from './components/ClientManager';
import { OrderManager } from './components/OrderManager';
import { QuoteManager } from './components/QuoteManager';
import { ServiceReport } from './components/ServiceReport';
import { AppointmentManager } from './components/AppointmentManager';
import { Settings } from './components/Settings';
import { LoginScreen } from './components/LoginScreen';
import { Client, Order, User, Appointment } from './types';
import { Menu } from 'lucide-react';
import { DEFAULT_WA_TEMPLATE } from './services/whatsappService';
import { Logo } from './components/Logo';

// BASE DE DATOS INICIAL VACÍA
const INITIAL_CLIENTS: Client[] = [];
const MOCK_ORDERS: Order[] = [];

// MOCK USER for initial state if auth fails or for testing
const MOCK_USERS: User[] = [
  { id: 'u1', name: 'Administrador', username: 'admin', password: 'admin', role: 'Admin', active: true },
];

const App: React.FC = () => {
  const navigate = useNavigate();
  // Auth State with Persistence
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const storedUser = localStorage.getItem('user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (e) {
      return null;
    }
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // App State
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [whatsappTemplate, setWhatsappTemplate] = useState<string>(DEFAULT_WA_TEMPLATE);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    navigate('/');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    navigate('/');
  };

  const API_URL = 'https://api.ot-control.es/api/data';

  // Fetch initial data
  useEffect(() => {
    if (currentUser) {
      const fetchData = async () => {
        try {
          const [clientsRes, ordersRes, appointmentsRes] = await Promise.all([
            fetch(`${API_URL}/clients`),
            fetch(`${API_URL}/orders`),
            fetch(`${API_URL}/appointments`)
          ]);

          if (clientsRes.ok) setClients(await clientsRes.json());
          if (ordersRes.ok) setOrders(await ordersRes.json());
          if (appointmentsRes.ok) setAppointments(await appointmentsRes.json());
        } catch (error) {
          console.error("Error fetching data:", error);
        }
      };
      fetchData();
    }
  }, [currentUser]);

  const handleAddClient = async (client: Client) => {
    try {
      await fetch(`${API_URL}/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(client)
      });
      setClients(prev => [...prev, client]);
    } catch (error) {
      console.error("Error adding client:", error);
    }
  };

  const handleUpdateClient = async (client: Client) => {
    try {
      await fetch(`${API_URL}/clients/${client.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(client)
      });
      setClients(prev => prev.map(c => c.id === client.id ? client : c));
    } catch (error) {
      console.error("Error updating client:", error);
    }
  };

  const handleDeleteClient = async (id: string) => {
    try {
      await fetch(`${API_URL}/clients/${id}`, { method: 'DELETE' });
      setClients(clients.filter(c => c.id !== id));
    } catch (error) {
      console.error("Error deleting client:", error);
    }
  };

  const handleAddOrder = async (order: Order) => {
    try {
      await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      setOrders([...orders, order]);
    } catch (error) {
      console.error("Error adding order:", error);
    }
  };

  const handleUpdateOrder = async (order: Order) => {
    try {
      await fetch(`${API_URL}/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      });
      setOrders(orders.map(o => o.id === order.id ? order : o));
    } catch (error) {
      console.error("Error updating order:", error);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      await fetch(`${API_URL}/orders/${id}`, { method: 'DELETE' });
      setOrders(orders.filter(o => o.id !== id));
    } catch (error) {
      console.error("Error deleting order:", error);
    }
  };

  const handleAddAppointment = async (app: Appointment) => {
    try {
      await fetch(`${API_URL}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(app)
      });
      setAppointments([...appointments, app]);
    } catch (error) {
      console.error("Error adding appointment:", error);
    }
  };

  const handleUpdateAppointment = async (app: Appointment) => {
    try {
      await fetch(`${API_URL}/appointments/${app.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(app)
      });
      setAppointments(appointments.map(a => a.id === app.id ? app : a));
    } catch (error) {
      console.error("Error updating appointment:", error);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    try {
      await fetch(`${API_URL}/appointments/${id}`, { method: 'DELETE' });
      setAppointments(appointments.filter(a => a.id !== id));
    } catch (error) {
      console.error("Error deleting appointment:", error);
    }
  };

  const handleAddUser = (user: User) => {
    setUsers([...users, user]);
  };
  const handleUpdateUser = (user: User) => {
    setUsers(users.map(u => u.id === user.id ? user : u));
  };
  const handleDeleteUser = (id: string) => {
    setUsers(users.filter(u => u.id !== id));
  };

  const handleRestoreBackup = (data: any) => {
    try {
      if (data && Array.isArray(data.clients) && Array.isArray(data.orders) && Array.isArray(data.appointments) && Array.isArray(data.users) && typeof data.whatsappTemplate === 'string') {
        setClients(data.clients);
        setOrders(data.orders);
        setAppointments(data.appointments);
        setUsers(data.users);
        setWhatsappTemplate(data.whatsappTemplate);
        alert('Datos restaurados con éxito.');
        navigate('/');
      } else {
        throw new Error('El archivo no contiene la estructura de datos esperada.');
      }
    } catch (error) {
      alert(`Error al restaurar: ${error instanceof Error ? error.message : 'Error desconocido'}`);
    }
  };

  return (
    <div className="app-root-container h-full w-full">
      {!currentUser ? (
        <LoginScreen key="auth-screen" onLogin={handleLogin} />
      ) : (
        <div key="app-authenticated" className="flex h-screen bg-slate-50 overflow-hidden font-sans">
          <Sidebar
            isOpen={isSidebarOpen}
            onNavigate={() => setIsSidebarOpen(false)}
            onLogout={handleLogout}
          />

          <div className="flex-1 flex flex-col h-full overflow-hidden relative">
            <div className="md:hidden bg-white border-b border-gray-100 p-4 flex items-center justify-between">
              <Logo className="h-6" />
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                <Menu className="w-6 h-6" />
              </button>
            </div>

            <main className="flex-1 overflow-y-auto p-4 md:p-8">
              <div className="max-w-7xl mx-auto">
                <Routes>
                  <Route path="/" element={<Dashboard orders={orders} clients={clients} />} />
                  <Route path="/clients" element={
                    <ClientManager
                      clients={clients}
                      onAddClient={handleAddClient}
                      onUpdateClient={handleUpdateClient}
                      onDeleteClient={handleDeleteClient}
                    />
                  } />
                  <Route path="/quotes" element={
                    <QuoteManager
                      orders={orders}
                      clients={clients}
                      onAddQuote={handleAddOrder}
                      onUpdateQuote={handleUpdateOrder}
                      onDeleteQuote={handleDeleteOrder}
                      whatsappTemplate={whatsappTemplate}
                    />
                  } />
                  <Route path="/orders" element={
                    <OrderManager
                      orders={orders}
                      clients={clients}
                      onAddOrder={handleAddOrder}
                      onUpdateOrder={handleUpdateOrder}
                      onDeleteOrder={handleDeleteOrder}
                      whatsappTemplate={whatsappTemplate}
                    />
                  } />
                  <Route path="/appointments" element={
                    <AppointmentManager
                      appointments={appointments}
                      clients={clients}
                      onAddAppointment={handleAddAppointment}
                      onUpdateAppointment={handleUpdateAppointment}
                      onDeleteAppointment={handleDeleteAppointment}
                    />
                  } />
                  <Route path="/reports" element={<ServiceReport orders={orders} clients={clients} />} />
                  <Route path="/settings" element={
                    <Settings
                      users={users}
                      clients={clients}
                      orders={orders}
                      appointments={appointments}
                      onAddUser={handleAddUser}
                      onUpdateUser={handleUpdateUser}
                      onDeleteUser={handleDeleteUser}
                      whatsappTemplate={whatsappTemplate}
                      onUpdateWATemplate={setWhatsappTemplate}
                      onRestoreBackup={handleRestoreBackup}
                    />
                  } />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </main>
          </div>

          {isSidebarOpen && (
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 md:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
          )}
        </div>
      )}
    </div>
  );
};

export default App;
