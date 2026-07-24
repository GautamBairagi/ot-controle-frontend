
import React, { useState, useEffect, useRef } from 'react';
import { Order, Client, ServiceStatus, DocumentType } from '../types';
import {
  Plus,
  Search,
  Filter,
  Calendar,
  FileText,
  Euro,
  Trash2,
  MessageCircle,
  CheckSquare,
  Square,
  Clock,
  Printer,
  Eye,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  ArrowLeft,
  FileDown,
  AlertTriangle,
  XCircle,
  AlertCircle,
  RotateCcw,
  Copy,
  Check,
  ListFilter,
  CalendarCheck,
  Wallet,
  ShieldCheck,
  ChevronRight,
  Edit,
  Settings as SettingsIcon
} from 'lucide-react';
import { suggestServiceDescription } from '../services/geminiService';
import { generateWhatsAppLink } from '../services/whatsappService';
import { Logo } from './Logo';

interface OrderManagerProps {
  orders: Order[];
  clients: Client[];
  onAddOrder: (order: Order) => void;
  onUpdateOrder: (order: Order) => void;
  onDeleteOrder: (id: string) => void;
  whatsappTemplate: string;
}

const statusColors: Record<ServiceStatus, string> = {
  [ServiceStatus.PENDING]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  [ServiceStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 border-blue-200',
  [ServiceStatus.ON_HOLD]: 'bg-amber-100 text-amber-800 border-amber-200',
  [ServiceStatus.COMPLETED]: 'bg-purple-100 text-purple-800 border-purple-200',
  [ServiceStatus.DELIVERED]: 'bg-green-100 text-green-800 border-green-200',
  [ServiceStatus.CANCELLED]: 'bg-gray-100 text-gray-800 border-gray-200',
};

const SERVICE_TYPES = [
  'DIGITAL',
  'DTI',
  'UVI',
  'PLOTTER',
  'CAMISETAS',
  'PLANCHADO',
  'ENCUADERNADO',
  'COPISTERIA',
  'TARJ. PVC',
  'OTROS'
];

interface ConfirmState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  type: 'danger' | 'warning' | 'info';
}

export const OrderManager: React.FC<OrderManagerProps> = ({
  orders,
  clients,
  onAddOrder,
  onUpdateOrder,
  onDeleteOrder,
  whatsappTemplate
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [selectedPrintOrder, setSelectedPrintOrder] = useState<Order | null>(null);
  const [isPrintingBatch, setIsPrintingBatch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [clientFilter, setClientFilter] = useState<string>('ALL');
  const [isCopied, setIsCopied] = useState(false);

  // Confirmation Modal State
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => { },
    type: 'info'
  });

  // Date filters
  const [orderStartDate, setOrderStartDate] = useState('');
  const [orderEndDate, setOrderEndDate] = useState('');
  const [deliveryStartDate, setDeliveryStartDate] = useState('');
  const [deliveryEndDate, setDeliveryEndDate] = useState('');

  const initialFormState: Partial<Order> = {
    status: ServiceStatus.PENDING,
    documentType: DocumentType.RECEIPT,
    price: 0,
    advance: 0,
    totalPaid: 0,
    isPrepaid: false,
    workDescription: '',
    serviceType: '',
    clientId: '',
    comments: ''
  };
  const [formData, setFormData] = useState<Partial<Order>>(initialFormState);
  const [customServiceType, setCustomServiceType] = useState('');
  const [statusChanged, setStatusChanged] = useState(false);
  const [notifyWhatsApp, setNotifyWhatsApp] = useState(false);

  // Trigger print when selectedPrintOrder is set
  useEffect(() => {
    if (selectedPrintOrder) {
      const timer = setTimeout(() => {
        window.print();
        setSelectedPrintOrder(null);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [selectedPrintOrder]);

  // Trigger print for batch
  useEffect(() => {
    if (isPrintingBatch) {
      const timer = setTimeout(() => {
        window.print();
        setIsPrintingBatch(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isPrintingBatch]);

  const filteredOrders = orders.filter(o => {
    const client = clients.find(c => c.id === o.clientId);
    const clientName = client?.name.toLowerCase() || '';
    const matchesSearch = o.orderNumber.includes(searchTerm) || clientName.includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
    const matchesClient = clientFilter === 'ALL' || o.clientId === clientFilter;

    const oDate = o.orderDate;
    const matchesOrderDate = (!orderStartDate || oDate >= orderStartDate) && (!orderEndDate || oDate <= orderEndDate);

    const dDate = o.deliveryDate;
    const matchesDeliveryDate = (!dDate)
      ? (!deliveryStartDate && !deliveryEndDate)
      : (!deliveryStartDate || dDate >= deliveryStartDate) && (!deliveryEndDate || dDate <= deliveryEndDate);

    return matchesSearch && matchesStatus && matchesClient && matchesOrderDate && (matchesDeliveryDate || (!deliveryStartDate && !deliveryEndDate));
  });

  const handleOpenModal = (order?: Order) => {
    setStatusChanged(false);
    setShowPreview(false);
    setNotifyWhatsApp(false);
    const today = new Date().toISOString().split('T')[0];

    if (order) {
      const isPredefined = SERVICE_TYPES.filter(t => t !== 'OTROS').includes(order.serviceType);
      setEditingOrder(order);
      setFormData({
        ...order,
        serviceType: isPredefined ? order.serviceType : 'OTROS'
      });
      setCustomServiceType(isPredefined ? '' : order.serviceType);
    } else {
      setEditingOrder(null);
      const nextNum = (orders.length + 1001).toString();
      setFormData({
        ...initialFormState,
        orderNumber: nextNum,
        orderDate: today,
        createdAt: today,
        serviceType: '',
        clientId: '',
        workDescription: ''
      });
      setCustomServiceType('');
    }
    setIsModalOpen(true);
  };

  const handleRepeatOrder = (order: Order) => {
    const today = new Date().toISOString().split('T')[0];
    const nextNum = (orders.length + 1001).toString();
    const isPredefined = SERVICE_TYPES.filter(t => t !== 'OTROS').includes(order.serviceType);

    const repeatedData: Partial<Order> = {
      ...order,
      id: undefined,
      orderNumber: nextNum,
      orderDate: today,
      createdAt: today,
      deliveryDate: '',
      status: ServiceStatus.PENDING,
      advance: 0,
      totalPaid: 0,
      documentNumber: '',
      serviceType: isPredefined ? order.serviceType : 'OTROS'
    };

    setEditingOrder(null);
    setFormData(repeatedData);
    setCustomServiceType(isPredefined ? '' : order.serviceType);
    setNotifyWhatsApp(false);
    setShowPreview(false);
    setIsModalOpen(true);
  };

  const handleDirectPrintFromData = () => {
    const finalServiceType = formData.serviceType === 'OTROS' ? customServiceType : formData.serviceType;
    const tempOrder = {
      ...formData,
      serviceType: finalServiceType || 'SERVICIO',
      id: formData.id || 'temp-' + Date.now()
    } as Order;
    setSelectedPrintOrder(tempOrder);
  };

  const handleSendWhatsApp = (order: Order) => {
    const client = clients.find(c => c.id === order.clientId);
    if (!client) return;
    if (!client.phone || client.phone.trim().length < 5) {
      alert("El cliente no tiene un número de teléfono válido registrado.");
      return;
    }
    const link = generateWhatsAppLink(order, client, whatsappTemplate);
    window.open(link, '_blank');
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'warning') => {
    setConfirmState({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmState(prev => ({ ...prev, isOpen: false }));
      },
      type
    });
  };

  const handleCancelOrderAction = (order: Order) => {
    showConfirm(
      'Cancelar Orden',
      `¿Está seguro que desea cancelar la orden #${order.orderNumber}? El estado cambiará a Cancelado.`,
      () => {
        onUpdateOrder({ ...order, status: ServiceStatus.CANCELLED });
      },
      'warning'
    );
  };

  const handleDeleteOrderAction = (order: Order) => {
    showConfirm(
      'Eliminar Orden',
      `Esta acción es irreversible. ¿Realmente desea eliminar la orden #${order.orderNumber} permanentemente?`,
      () => {
        onDeleteOrder(order.id);
      },
      'danger'
    );
  };

  const handleCloseModalAttempt = () => {
    let isDirty = false;

    if (editingOrder) {
      const originalServiceType = SERVICE_TYPES.filter(t => t !== 'OTROS').includes(editingOrder.serviceType)
        ? editingOrder.serviceType
        : 'OTROS';
      const originalCustomType = originalServiceType === 'OTROS' ? editingOrder.serviceType : '';

      isDirty =
        formData.clientId !== editingOrder.clientId ||
        formData.serviceType !== originalServiceType ||
        (formData.serviceType === 'OTROS' && customServiceType !== originalCustomType) ||
        formData.workDescription !== editingOrder.workDescription ||
        formData.price !== editingOrder.price ||
        formData.advance !== editingOrder.advance ||
        formData.totalPaid !== editingOrder.totalPaid ||
        formData.status !== editingOrder.status ||
        formData.comments !== (editingOrder.comments || '') ||
        formData.orderDate !== editingOrder.orderDate ||
        formData.deliveryDate !== (editingOrder.deliveryDate || '') ||
        formData.documentType !== editingOrder.documentType ||
        formData.documentNumber !== (editingOrder.documentNumber || '');
    } else {
      isDirty =
        formData.clientId !== '' ||
        formData.serviceType !== '' ||
        formData.workDescription !== '' ||
        formData.price !== 0 ||
        formData.advance !== 0 ||
        formData.totalPaid !== 0 ||
        (formData.comments && formData.comments !== '');
    }

    if (isDirty) {
      showConfirm(
        'Descartar cambios',
        'Tiene cambios sin guardar en la orden. ¿Desea cerrar y perder los datos introducidos?',
        () => setIsModalOpen(false),
        'info'
      );
    } else {
      setIsModalOpen(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const finalServiceType = formData.serviceType === 'OTROS' ? customServiceType : formData.serviceType;

    if (!formData.clientId || !finalServiceType) {
      alert("Por favor complete el cliente y el tipo de servicio");
      return;
    }

    const orderData = {
      ...formData,
      serviceType: finalServiceType,
      price: Number(formData.price),
      advance: Number(formData.advance),
      totalPaid: Number(formData.totalPaid)
    } as Order;

    const hasStatusChanged = editingOrder && editingOrder.status !== orderData.status;

    if (editingOrder) {
      onUpdateOrder(orderData);
      if (hasStatusChanged && notifyWhatsApp) {
        handleSendWhatsApp(orderData);
      }
    } else {
      const newOrder = { ...orderData, id: orderData.id || crypto.randomUUID() };
      onAddOrder(newOrder);
      if (notifyWhatsApp) {
        handleSendWhatsApp(newOrder);
      }
    }
    setIsModalOpen(false);
  };

  const handleCopyOrderNumber = (num: string) => {
    navigator.clipboard.writeText(num);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const filterPendingToday = () => {
    const today = new Date().toISOString().split('T')[0];
    setStatusFilter('ALL');
    setDeliveryStartDate(today);
    setDeliveryEndDate(today);
    setOrderStartDate('');
    setOrderEndDate('');
    setSearchTerm('');
    setClientFilter('ALL');
  };

  const getClient = (id: string) => clients.find(c => c.id === id);
  const getClientName = (id: string) => getClient(id)?.name || 'Desconocido';

  return (
    <div className="space-y-6">
      {/* Custom Confirmation Modal */}
      {confirmState.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden transform animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4 ${confirmState.type === 'danger' ? 'bg-red-100 text-red-600' :
                confirmState.type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'
                }`}>
                {confirmState.type === 'danger' ? <AlertCircle className="w-8 h-8" /> :
                  confirmState.type === 'warning' ? <AlertTriangle className="w-8 h-8" /> : <InfoIcon className="w-8 h-8" />}
              </div>
              <h3 className="text-lg font-black text-gray-900 mb-2">{confirmState.title}</h3>
              <p className="text-sm text-gray-500 font-medium leading-relaxed">{confirmState.message}</p>
            </div>
            <div className="flex border-t border-gray-100">
              <button
                onClick={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
                className="flex-1 px-4 py-4 text-sm font-bold text-gray-500 hover:bg-gray-50 transition-colors border-r border-gray-100"
              >
                No, mantener
              </button>
              <button
                onClick={confirmState.onConfirm}
                className={`flex-1 px-4 py-4 text-sm font-black transition-colors ${confirmState.type === 'danger' ? 'text-red-600 hover:bg-red-50' :
                  confirmState.type === 'warning' ? 'text-amber-600 hover:bg-amber-50' : 'text-blue-600 hover:bg-blue-50'
                  }`}
              >
                Sí, confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Gestión de Órdenes</h2>
          <p className="text-gray-500 font-medium">Panel de control de servicios e impresión</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-indigo-100 transition-all font-bold"
        >
          <Plus className="w-5 h-5" /> Nueva Orden
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Buscar por # Orden o Cliente..."
                className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white font-medium shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <select
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-medium min-w-[160px] shadow-sm"
                  value={clientFilter}
                  onChange={(e) => setClientFilter(e.target.value)}
                >
                  <option value="ALL">Todos los clientes</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white font-medium min-w-[150px] shadow-sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="ALL">Todos los estados</option>
                  {Object.values(ServiceStatus).map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                <Calendar className="w-3 h-3" /> Rango Fecha Recepción
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={orderStartDate}
                  onChange={e => setOrderStartDate(e.target.value)}
                />
                <span className="text-gray-400 text-xs font-bold">a</span>
                <input
                  type="date"
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={orderEndDate}
                  onChange={e => setOrderEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm space-y-2">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Rango Fecha Entrega
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={deliveryStartDate}
                  onChange={e => setDeliveryStartDate(e.target.value)}
                />
                <span className="text-gray-400 text-xs font-bold">a</span>
                <input
                  type="date"
                  className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={deliveryEndDate}
                  onChange={e => setDeliveryEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-3">
              {(orderStartDate || orderEndDate || deliveryStartDate || deliveryEndDate || searchTerm || statusFilter !== 'ALL' || clientFilter !== 'ALL') && (
                <button
                  onClick={() => {
                    setSearchTerm(''); setStatusFilter('ALL'); setClientFilter('ALL');
                    setOrderStartDate(''); setOrderEndDate(''); setDeliveryStartDate(''); setDeliveryEndDate('');
                  }}
                  className="text-indigo-600 text-[10px] font-black uppercase tracking-widest hover:text-indigo-700 transition-colors flex items-center gap-1"
                >
                  <X className="w-3 h-3" /> Limpiar Filtros
                </button>
              )}
              <button
                onClick={filterPendingToday}
                className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-xs font-black hover:bg-amber-100 transition-all shadow-sm"
              >
                <CalendarCheck className="w-3.5 h-3.5" /> Entregas Hoy
              </button>
            </div>

            <button
              onClick={() => setIsPrintingBatch(true)}
              disabled={filteredOrders.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black hover:bg-slate-800 transition-all shadow-sm disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" /> Imprimir Listado ({filteredOrders.length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50/80 text-gray-500 font-bold uppercase tracking-widest text-[10px]">
              <tr>
                <th className="px-6 py-4">Orden</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Servicio</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Total</th>
                <th className="px-6 py-4 text-right">Pagado</th>
                <th className="px-6 py-4 text-right">Saldo</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredOrders.map(order => {
                const balance = order.price - order.totalPaid;
                const hasBalance = balance > 0;

                return (
                  <tr
                    key={order.id}
                    className={`transition-colors cursor-pointer group border-l-4 ${hasBalance
                      ? 'bg-rose-50 border-l-rose-500 hover:bg-rose-100/80'
                      : 'hover:bg-indigo-50/30 border-l-transparent'
                      }`}
                    onClick={() => handleOpenModal(order)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="font-black text-gray-900">#{order.orderNumber}</div>
                        {hasBalance && (
                          <div className="p-1 bg-rose-100 text-rose-600 rounded-lg animate-pulse" title="Pendiente de pago">
                            <AlertTriangle className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                      <div className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5 font-medium">
                        <Calendar className="w-2.5 h-2.5" /> {order.orderDate}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800">{getClientName(order.clientId)}</td>
                    <td className="px-6 py-4">
                      <div className="text-indigo-600 font-black text-xs">{order.serviceType}</div>
                      <div className="text-[10px] text-gray-500 truncate max-w-[120px] font-medium" title={order.workDescription}>
                        {order.workDescription}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1.5">
                        <span className={`w-fit px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tight border ${statusColors[order.status]}`}>
                          {order.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-black text-gray-900">{order.price.toLocaleString()} €</td>
                    <td className="px-6 py-4 text-right font-bold text-green-600">
                      {order.totalPaid.toLocaleString()} €
                    </td>
                    <td className="px-6 py-4 text-right">
                      {hasBalance ? (
                        <div className="flex items-center justify-end gap-1.5 text-xs text-rose-600 font-black bg-rose-100/50 px-2 py-1 rounded-xl">
                          <Wallet className="w-3.5 h-3.5" />
                          {balance.toLocaleString()} €
                        </div>
                      ) : (
                        <span className="text-[10px] font-black uppercase text-green-600 bg-green-50 px-2 py-0.5 rounded border border-green-100">Pagado</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1">
                        <button title="Ver Detalles" className="text-gray-400 hover:text-indigo-600 p-2" onClick={(e) => { e.stopPropagation(); setViewingOrder(order); }}><Eye className="w-4 h-4" /></button>
                        <button title="Editar" className="text-gray-400 hover:text-amber-600 p-2" onClick={(e) => { e.stopPropagation(); handleOpenModal(order); }}><Edit className="w-4 h-4" /></button>
                        <button title="Cancelar" className="text-gray-400 hover:text-rose-600 p-2" onClick={(e) => { e.stopPropagation(); handleCancelOrderAction(order); }}><XCircle className="w-4 h-4" /></button>
                        <button title="WhatsApp" className="text-green-500 hover:text-green-600 p-2" onClick={(e) => { e.stopPropagation(); handleSendWhatsApp(order); }}><MessageCircle className="w-4 h-4" /></button>
                        <button title="Eliminar" className="text-gray-400 hover:text-red-600 p-2" onClick={(e) => { e.stopPropagation(); handleDeleteOrderAction(order); }}><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Hidden Print Container: Individual Ticket */}
      <div id="printable-order" className="hidden">
        {(selectedPrintOrder || (showPreview && formData)) && (
          <div className="p-10 space-y-8 bg-white max-w-[800px] mx-auto">
            {/* Print content goes here */}
          </div>
        )}
      </div>

      {/* Main Order Modal with Preview */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-4xl max-h-[95vh] overflow-hidden border border-white/20 flex flex-col">
            <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-white/80 backdrop-blur-md">
              <div className="flex items-center gap-4">
                {showPreview && (
                  <button onClick={() => setShowPreview(false)} className="p-3 hover:bg-indigo-50 text-indigo-600 rounded-2xl transition-colors">
                    <ArrowLeft className="w-6 h-6" />
                  </button>
                )}
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${showPreview ? 'bg-slate-900 text-white' : 'bg-indigo-600 text-white'}`}>
                    {showPreview ? <Eye className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="font-black text-2xl text-gray-900 tracking-tight leading-none">
                      {showPreview ? 'Previsualización de Orden' : (editingOrder ? `Editar Orden #${editingOrder.orderNumber}` : 'Nueva Orden de Trabajo')}
                    </h3>
                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1.5">
                      {showPreview ? 'Validación de datos antes de confirmar' : 'Registro técnico y financiero'}
                    </p>
                  </div>
                </div>
              </div>
              <button onClick={handleCloseModalAttempt} className="text-gray-400 hover:text-gray-900 p-2 transition-colors">
                <X className="w-8 h-8" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {!showPreview ? (
                <form id="order-form" onSubmit={handleSubmit} className="p-10 space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No. Orden</label>
                      <input disabled value={formData.orderNumber} className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-black text-gray-500" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Creación</label>
                      <input type="date" readOnly value={formData.createdAt || ''} className="w-full px-5 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-400 font-bold" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2"><Calendar className="w-3 h-3" /> Recepción *</label>
                      <input type="date" required value={formData.orderDate} onChange={e => setFormData({ ...formData, orderDate: e.target.value })} className="w-full px-5 py-3.5 border border-gray-200 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-rose-500 uppercase tracking-widest flex items-center gap-2"><Clock className="w-3 h-3" /> Compromiso Entrega</label>
                      <input type="date" value={formData.deliveryDate || ''} onChange={e => setFormData({ ...formData, deliveryDate: e.target.value })} className="w-full px-5 py-3.5 border border-gray-200 rounded-2xl text-sm font-black focus:ring-2 focus:ring-rose-500 outline-none shadow-sm" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-900 uppercase tracking-widest flex items-center gap-2"><User className="w-3 h-3 text-indigo-500" /> Selección de Cliente *</label>
                      <select
                        required
                        value={formData.clientId || ''}
                        onChange={e => setFormData({ ...formData, clientId: e.target.value })}
                        className="w-full px-5 py-4 border border-gray-200 rounded-2xl text-sm bg-white font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                      >
                        <option value="">Buscar cliente...</option>
                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-900 uppercase tracking-widest flex items-center gap-2"><RotateCcw className="w-3 h-3 text-indigo-500" /> Tipo de Trabajo *</label>
                      <div className="space-y-3">
                        <select
                          required
                          value={formData.serviceType || ''}
                          onChange={e => setFormData({ ...formData, serviceType: e.target.value })}
                          className="w-full px-5 py-4 border border-gray-200 rounded-2xl text-sm bg-white font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                        >
                          <option value="">Seleccionar categoría...</option>
                          {SERVICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                        {formData.serviceType === 'OTROS' && (
                          <input
                            type="text"
                            required
                            placeholder="Especifique el servicio personalizado..."
                            value={customServiceType}
                            onChange={(e) => setCustomServiceType(e.target.value.toUpperCase())}
                            className="w-full px-5 py-3.5 border border-amber-200 rounded-2xl text-sm focus:ring-2 focus:ring-amber-500 outline-none font-bold animate-in slide-in-from-top-2"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-200 space-y-4">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <FileText className="w-4 h-4" /> Descripción Técnica y Acabados
                      </label>
                    </div>
                    <textarea rows={4} value={formData.workDescription || ''} onChange={e => setFormData({ ...formData, workDescription: e.target.value })} className="w-full px-6 py-5 border border-slate-300 rounded-3xl text-sm focus:ring-4 focus:ring-indigo-100 outline-none bg-white font-medium leading-relaxed shadow-inner placeholder:text-slate-300" placeholder="Material, dimensiones, gramaje, tintas, troquelado, laminado..." />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-6">
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Euro className="w-4 h-4 text-emerald-500" /> Presupuesto Económico</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Precio Total Final (€)</label>
                          <input type="number" step="0.01" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} className="w-full px-5 py-3.5 border border-gray-200 rounded-2xl text-xl font-black focus:ring-4 focus:ring-indigo-100 outline-none shadow-sm text-slate-900" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Total Cobrado (€)</label>
                          <input type="number" step="0.01" value={formData.totalPaid} onChange={e => setFormData({ ...formData, totalPaid: Number(e.target.value) })} className="w-full px-5 py-3.5 border border-emerald-100 rounded-2xl text-xl font-black text-emerald-600 focus:ring-4 focus:ring-emerald-50 outline-none bg-emerald-50/30" />
                        </div>
                      </div>
                      <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 flex justify-between items-center">
                        <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Saldo Pendiente:</span>
                        <span className={`text-xl font-black ${(formData.price || 0) - (formData.totalPaid || 0) > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {((formData.price || 0) - (formData.totalPaid || 0)).toLocaleString()} €
                        </span>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><SettingsIcon className="w-4 h-4 text-indigo-500" /> Configuración de Control</h4>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Documento</label>
                            <select value={formData.documentType} onChange={e => setFormData({ ...formData, documentType: e.target.value as DocumentType })} className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm bg-white font-bold">{Object.values(DocumentType).map(t => <option key={t} value={t}>{t}</option>)}</select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Folio/Número</label>
                            <input value={formData.documentNumber || ''} onChange={e => setFormData({ ...formData, documentNumber: e.target.value })} className="w-full px-4 py-3 border border-gray-200 rounded-2xl text-sm font-black focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Opcional" />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Estado Operativo de la Orden</label>
                          <select value={formData.status} onChange={e => { const newStatus = e.target.value as ServiceStatus; setFormData({ ...formData, status: newStatus }); setStatusChanged(editingOrder?.status !== newStatus); }} className={`w-full px-5 py-4 border border-gray-200 rounded-2xl text-sm font-black transition-all ${statusChanged ? 'ring-4 ring-amber-100 border-amber-400' : 'bg-white'}`}>{Object.values(ServiceStatus).map(s => <option key={s} value={s}>{s}</option>)}</select>
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="p-10 space-y-10 bg-slate-50 min-h-full flex flex-col items-center">
                  <div className="w-full max-w-3xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 flex flex-col shadow-slate-200/50">
                    <div className="bg-slate-900 text-white p-10 flex justify-between items-start">
                      <div className="flex gap-6">
                        <div className="bg-white p-4 rounded-2xl shadow-xl">
                          <Logo iconOnly className="h-12" />
                        </div>
                        <div className="space-y-1">
                          <h2 className="text-3xl font-black tracking-tighter leading-none">ORDEN DE SERVICIO</h2>
                          <p className="text-slate-400 text-xs font-bold uppercase tracking-[0.2em]">{formData.documentType} Nº {formData.documentNumber || 'S/N'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="bg-indigo-600 px-6 py-3 rounded-2xl inline-block shadow-lg shadow-indigo-500/20">
                          <span className="text-[10px] font-black text-indigo-200 uppercase tracking-widest block mb-1 text-center">Referencia de Control</span>
                          <span className="text-2xl font-black text-white">#{formData.orderNumber}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-12 space-y-10">
                      <div className="grid grid-cols-2 gap-12">
                        <div className="space-y-4">
                          <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2"><User className="w-3 h-3" /> Datos del Solicitante</h4>
                          <div className="space-y-1">
                            <p className="text-2xl font-black text-slate-900 leading-tight">{getClientName(formData.clientId || '')}</p>
                            <p className="text-xs text-slate-400 font-bold uppercase tracking-tight">{getClient(formData.clientId || '')?.company || 'Particular'}</p>
                          </div>
                          <div className="flex gap-4 pt-4 border-t border-slate-50">
                            <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                              <Phone className="w-3.5 h-3.5 text-slate-400" /> {getClient(formData.clientId || '')?.phone}
                            </div>
                          </div>
                        </div>
                        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 space-y-4">
                          <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2"><Calendar className="w-3 h-3" /> Cronograma</h4>
                          <div className="grid grid-cols-2 gap-6">
                            <div>
                              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Recepción</p>
                              <p className="text-sm font-black text-slate-800">{formData.orderDate}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-rose-400 font-black uppercase tracking-widest mb-1">Compromiso</p>
                              <p className="text-sm font-black text-rose-600">{formData.deliveryDate || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="pt-3 border-t border-slate-200 flex justify-between items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Estatus Producción:</span>
                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${statusColors[formData.status || ServiceStatus.PENDING]}`}>
                              {formData.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="border-2 border-slate-900 rounded-[2rem] overflow-hidden shadow-xl">
                        <div className="bg-slate-900 text-white px-8 py-4 flex justify-between items-center">
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Especificaciones de Fabricación</span>
                          <span className="bg-indigo-600 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase shadow-lg shadow-indigo-600/20">
                            {formData.serviceType === 'OTROS' ? customServiceType : formData.serviceType}
                          </span>
                        </div>
                        <div className="p-10 bg-white min-h-[180px]">
                          <p className="text-slate-800 font-bold leading-relaxed whitespace-pre-wrap text-xl">
                            {formData.workDescription || 'Sin descripción técnica especificada.'}
                          </p>
                        </div>
                      </div>

                      <div className="bg-slate-900 p-10 rounded-[2.5rem] flex justify-between items-center text-white shadow-2xl">
                        <div>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2">Total Presupuestado</p>
                          <p className="text-6xl font-black tracking-tighter leading-none">{formData.price?.toLocaleString()} €</p>
                        </div>
                        <div className="text-right space-y-4">
                          <div className="flex justify-end gap-6">
                            <div>
                              <p className="text-[10px] text-emerald-400 font-black uppercase tracking-widest mb-1">Abonado</p>
                              <p className="text-2xl font-black text-white">{formData.totalPaid?.toLocaleString()} €</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-rose-400 font-black uppercase tracking-widest mb-1">Saldo</p>
                              <p className="text-2xl font-black text-rose-400">{((formData.price || 0) - (formData.totalPaid || 0)).toLocaleString()} €</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 flex justify-center opacity-30">
                        <p className="text-[9px] font-black uppercase tracking-[0.3em] text-slate-500">Documento Informativo de Control Interno</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-8 border-t border-gray-100 bg-white flex flex-col sm:flex-row justify-between items-center gap-4 z-20">
              <div>
                {showPreview && (
                  <div className="flex items-center gap-3 text-slate-400">
                    <ShieldCheck className="w-5 h-5 text-emerald-500" />
                    <span className="text-xs font-bold uppercase tracking-wider">Documento validado para producción</span>
                  </div>
                )}
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button type="button" onClick={handleCloseModalAttempt} className="px-8 py-4 text-sm font-bold text-gray-500 hover:text-gray-900 transition-colors">Cerrar</button>
                {!showPreview ? (
                  <>
                    <div className="flex items-center gap-2 mr-4">
                      <input
                        type="checkbox"
                        id="notifyWA"
                        checked={notifyWhatsApp}
                        onChange={(e) => setNotifyWhatsApp(e.target.checked)}
                        className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="notifyWA" className="text-xs font-bold text-gray-500 uppercase tracking-wide cursor-pointer select-none flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5 text-green-500" /> Notificar por WhatsApp
                      </label>
                    </div>
                    <button type="button" onClick={() => setShowPreview(true)} className="px-8 py-4 text-sm bg-slate-100 text-slate-700 rounded-2xl hover:bg-slate-200 flex items-center justify-center gap-2 transition-all font-black border border-slate-200 shadow-sm active:scale-95"><Eye className="w-4 h-4" /> Vista Previa</button>
                    <button type="submit" form="order-form" className="px-12 py-4 text-sm bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 shadow-2xl shadow-indigo-200 font-black transition-all transform active:scale-95">Registrar Orden</button>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2 mr-4">
                      <input
                        type="checkbox"
                        id="notifyWAPreview"
                        checked={notifyWhatsApp}
                        onChange={(e) => setNotifyWhatsApp(e.target.checked)}
                        className="w-5 h-5 rounded-lg border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="notifyWAPreview" className="text-xs font-bold text-gray-500 uppercase tracking-wide cursor-pointer select-none flex items-center gap-1">
                        <MessageCircle className="w-3.5 h-3.5 text-green-500" /> WhatsApp
                      </label>
                    </div>
                    <button type="button" onClick={() => setShowPreview(false)} className="px-8 py-4 text-sm bg-white border border-gray-200 text-gray-600 rounded-2xl hover:bg-gray-50 flex items-center justify-center gap-2 transition-all font-black active:scale-95"><ArrowLeft className="w-4 h-4" /> Editar Datos</button>
                    <button type="button" onClick={() => { handleDirectPrintFromData(); }} className="px-10 py-4 text-sm bg-slate-900 text-white rounded-2xl hover:bg-slate-800 flex items-center justify-center gap-2 transition-all font-black shadow-xl active:scale-95"><Printer className="w-4 h-4" /> Imprimir Documento</button>
                    <button type="button" onClick={() => handleSubmit()} className="px-10 py-4 text-sm bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 font-black transition-all active:scale-95">Confirmar y Guardar</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col border border-white/20">
            <div className="bg-slate-900 text-white p-8 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="bg-indigo-600 p-3 rounded-2xl">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-2xl tracking-tight leading-none">Detalle de Orden</h3>
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2">Ref: #{viewingOrder.orderNumber}</p>
                </div>
              </div>
              <button onClick={() => setViewingOrder(null)} className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-all"><X className="w-8 h-8" /></button>
            </div>
            <div className="p-10 space-y-8 bg-slate-50 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Cliente</h4>
                  <p className="text-xl font-black text-slate-900">{getClientName(viewingOrder.clientId)}</p>
                </div>
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Servicio</h4>
                  <p className="text-xl font-black text-slate-900">{viewingOrder.serviceType}</p>
                </div>
              </div>
              <div className="bg-white p-8 rounded-3xl border border-slate-200">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Especificaciones</h4>
                <p className="text-slate-800 font-bold leading-relaxed text-lg whitespace-pre-wrap">{viewingOrder.workDescription}</p>
              </div>
            </div>
            <div className="p-8 bg-white border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setViewingOrder(null)} className="px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors">Cerrar Ventana</button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media screen {
          #printable-order, #printable-batch { display: none !important; }
        }
        @media print {
          body * { visibility: hidden; }
          #printable-order, #printable-order *, #printable-batch, #printable-batch * { visibility: visible !important; }
          #printable-order, #printable-batch {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          @page { margin: 10mm; size: auto; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>
    </div>
  );
};

const InfoIcon = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="12" y1="16" x2="12" y2="12"></line>
    <line x1="12" y1="8" x2="12.01" y2="8"></line>
  </svg>
);
