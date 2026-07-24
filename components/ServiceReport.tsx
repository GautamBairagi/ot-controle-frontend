
import React, { useState } from 'react';
import { Order, Client, ServiceStatus } from '../types';
import { 
  Calendar, 
  Search, 
  Download, 
  Eye, 
  X, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  FileText, 
  Euro, 
  Clock,
  Printer,
  FileSearch,
  ChevronRight,
  ClipboardList
} from 'lucide-react';

interface ServiceReportProps {
  orders: Order[];
  clients: Client[];
}

const statusColors: Record<ServiceStatus, string> = {
  [ServiceStatus.PENDING]: 'text-yellow-700 bg-yellow-50 border-yellow-200',
  [ServiceStatus.IN_PROGRESS]: 'text-blue-700 bg-blue-50 border-blue-200',
  [ServiceStatus.ON_HOLD]: 'text-amber-700 bg-amber-50 border-amber-200',
  [ServiceStatus.COMPLETED]: 'text-purple-700 bg-purple-50 border-purple-200',
  [ServiceStatus.DELIVERED]: 'text-green-700 bg-green-50 border-green-200',
  [ServiceStatus.CANCELLED]: 'text-gray-700 bg-gray-50 border-gray-200',
};

export const ServiceReport: React.FC<ServiceReportProps> = ({ orders, clients }) => {
  const [activeTab, setActiveTab] = useState<'all' | 'quotes'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  const getClient = (id: string) => clients.find(c => c.id === id);
  const getClientName = (id: string) => getClient(id)?.name || 'Desconocido';
  const todayStr = new Date().toISOString().split('T')[0];

  const filteredOrders = orders.filter(order => {
    const oDate = new Date(order.orderDate + 'T00:00:00');
    const isAfterStart = !startDate || oDate >= new Date(startDate + 'T00:00:00');
    const isBeforeEnd = !endDate || oDate <= new Date(endDate + 'T00:00:00');
    
    // In "Quotes" mode, we primarily look for PENDING or orders that haven't started yet
    const isQuoteModeMatch = activeTab === 'all' || order.status === ServiceStatus.PENDING;
    
    const matchesStatus = selectedStatus === 'ALL' || order.status === selectedStatus;
    const matchesClient = !selectedClientId || order.clientId === selectedClientId;
    
    const s = searchTerm.toLowerCase();
    const matchesSearch = 
      order.serviceType.toLowerCase().includes(s) || 
      getClientName(order.clientId).toLowerCase().includes(s) ||
      order.workDescription.toLowerCase().includes(s) ||
      order.orderNumber.includes(s);

    return isAfterStart && isBeforeEnd && matchesClient && matchesSearch && matchesStatus && isQuoteModeMatch;
  });

  const sortedOrders = [...filteredOrders].sort((a, b) => {
    if (!sortConfig) return 0;
    let aV: any = a[sortConfig.key as keyof Order];
    let bV: any = b[sortConfig.key as keyof Order];
    if (aV < bV) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aV > bV) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const totalQuotedAmount = filteredOrders.reduce((sum, o) => sum + o.price, 0);

  const handleExportCSV = () => {
    const headers = ['Orden', 'Servicio', 'Fecha', 'Entrega', 'Cliente', 'Estado', 'Doc Tipo', 'Doc No', 'Precio', 'Saldo', 'Descripción Trabajo'];
    const rows = sortedOrders.map(o => [
      `#${o.orderNumber}`, 
      o.serviceType, 
      o.orderDate, 
      o.deliveryDate || '', 
      getClientName(o.clientId), 
      o.status, 
      o.documentType,
      o.documentNumber || 'S/N',
      o.price, 
      o.price - o.totalPaid, 
      o.workDescription.replace(/,/g, ';')
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte_${activeTab}_${todayStr}.csv`;
    link.click();
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight">Seguimiento y Reportes</h2>
          <p className="text-gray-500 font-medium">Análisis detallado de servicios y presupuestos</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleExportCSV} 
            className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl text-sm font-bold shadow-sm hover:bg-gray-50 transition-all"
          >
            <Download className="w-4 h-4" /> Exportar Datos
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex p-1.5 bg-gray-100/80 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('all')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'all' 
              ? 'bg-gray-200 text-gray-900 shadow-sm' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Reporte General
        </button>
        <button
          onClick={() => setActiveTab('quotes')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${
            activeTab === 'quotes' 
              ? 'bg-gray-200 text-gray-900 shadow-sm' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileSearch className="w-4 h-4" /> Historial Presupuestos
        </button>
      </div>

      {/* Summary Stats for the current view */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Registros</p>
          <p className="text-2xl font-black text-gray-900">{filteredOrders.length}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">
            {activeTab === 'quotes' ? 'Monto Total Presupuestado' : 'Monto Total Operaciones'}
          </p>
          <p className="text-2xl font-black text-blue-600">{totalQuotedAmount.toLocaleString()} €</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Rango de Fecha</p>
          <p className="text-xs font-bold text-gray-700">
            {startDate || 'Inicio'} <ChevronRight className="w-3 h-3 inline" /> {endDate || 'Hoy'}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 bg-gray-50/50 flex flex-col lg:flex-row gap-4 border-b border-gray-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar por orden, descripción..." 
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 bg-white font-medium" 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select 
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white font-medium min-w-[150px] focus:ring-2 focus:ring-blue-500 outline-none" 
              value={selectedClientId} 
              onChange={e => setSelectedClientId(e.target.value)}
            >
              <option value="">Cualquier Cliente</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            
            {activeTab === 'all' && (
              <select 
                className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-white font-medium min-w-[150px] focus:ring-2 focus:ring-blue-500 outline-none" 
                value={selectedStatus} 
                onChange={e => setSelectedStatus(e.target.value)}
              >
                <option value="ALL">Cualquier Estado</option>
                {Object.values(ServiceStatus).map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            )}

            <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-gray-200 rounded-xl">
              <Calendar className="w-4 h-4 text-gray-400" />
              <input 
                type="date" 
                className="bg-transparent border-none text-xs font-bold text-gray-600 focus:ring-0 outline-none" 
                value={startDate} 
                onChange={e => setStartDate(e.target.value)} 
                title="Desde"
              />
              <span className="text-gray-300 font-bold">/</span>
              <input 
                type="date" 
                className="bg-transparent border-none text-xs font-bold text-gray-600 focus:ring-0 outline-none" 
                value={endDate} 
                onChange={e => setEndDate(e.target.value)} 
                title="Hasta"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-gray-400 font-black uppercase tracking-widest text-[10px]">
              <tr>
                <th className="px-6 py-4">Ref. Orden</th>
                <th className="px-6 py-4">Tipo de Servicio</th>
                <th className="px-6 py-4">Fecha Reg.</th>
                <th className="px-6 py-4">Cliente / Entidad</th>
                <th className="px-6 py-4">Estado / Doc.</th>
                <th className="px-6 py-4 text-right">Monto</th>
                <th className="px-6 py-4 text-right">Saldo</th>
                <th className="px-6 py-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedOrders.map(order => {
                  const pending = order.price - order.totalPaid;
                  return (
                    <tr key={order.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="px-6 py-4 font-black text-gray-900">#{order.orderNumber}</td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-gray-800">{order.serviceType}</div>
                          <div className="text-[10px] text-gray-400 font-medium truncate max-w-[120px]" title={order.workDescription}>
                            {order.workDescription}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-gray-500 font-medium">{order.orderDate}</td>
                        <td className="px-6 py-4 font-bold text-gray-700">{getClientName(order.clientId)}</td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5">
                            <span className={`w-fit px-2.5 py-0.5 rounded-full text-[10px] font-black border tracking-tight uppercase ${statusColors[order.status]}`}>
                              {order.status}
                            </span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                              {order.documentType}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right font-black text-gray-900">
                          {order.price.toLocaleString()} €
                        </td>
                        <td className="px-6 py-4 text-right font-bold">
                          {pending > 0 ? (
                            <span className="text-red-600">{pending.toLocaleString()} €</span>
                          ) : (
                            <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded border border-green-100 text-[10px] uppercase font-black">Pagado</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button 
                            onClick={() => setSelectedOrder(order)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                            title="Ver detalles"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                        </td>
                    </tr>
                  )
              })}
              {sortedOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-400 italic font-medium">
                    No se encontraron registros para los criterios de búsqueda actuales.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Preview Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-white/20">
            {/* Modal Header */}
            <div className="bg-slate-900 text-white p-6 flex justify-between items-center print:hidden">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20">
                  <FileText className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-xl tracking-tight leading-none">
                    {selectedOrder.status === ServiceStatus.PENDING ? 'Detalle de Presupuesto' : 'Orden de Servicio'} #{selectedOrder.orderNumber}
                  </h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1.5">Vista Previa Completa</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)} 
                className="text-slate-400 hover:text-white p-2 hover:bg-slate-800 rounded-xl transition-all"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-slate-50 print:bg-white print:p-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Client Info */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                    <User className="w-3 h-3" /> Información del Cliente
                  </h4>
                  <div className="space-y-3">
                    <p className="text-lg font-black text-slate-900 leading-tight">{getClientName(selectedOrder.clientId)}</p>
                    {getClient(selectedOrder.clientId)?.company && (
                      <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">{getClient(selectedOrder.clientId)?.company}</p>
                    )}
                    <div className="grid grid-cols-1 gap-2.5 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                        <Phone className="w-3.5 h-3.5 text-blue-400" /> {getClient(selectedOrder.clientId)?.phone}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                        <Mail className="w-3.5 h-3.5 text-blue-400" /> {getClient(selectedOrder.clientId)?.email || 'Sin correo'}
                      </div>
                      <div className="flex items-center gap-2.5 text-xs font-bold text-slate-600">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" /> {getClient(selectedOrder.clientId)?.city}, {getClient(selectedOrder.clientId)?.address}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status & Dates */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                    <Clock className="w-3 h-3" /> Control Operativo
                  </h4>
                  <div className="space-y-4">
                    <div>
                      <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-tight border ${statusColors[selectedOrder.status]}`}>
                        {selectedOrder.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                      <div>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Registro</p>
                        <p className="text-sm font-black text-slate-800">{selectedOrder.orderDate}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Compromiso</p>
                        <p className="text-sm font-black text-slate-800">{selectedOrder.deliveryDate || 'No definida'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Work Specification */}
              <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-5">
                  <h4 className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
                    <FileText className="w-3 h-3" /> Especificaciones Técnicas
                  </h4>
                  <span className="bg-slate-900 text-white px-3.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-widest">{selectedOrder.serviceType}</span>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                  <p className="text-slate-800 font-bold leading-relaxed whitespace-pre-wrap text-lg">
                    {selectedOrder.workDescription}
                  </p>
                </div>
                {selectedOrder.comments && (
                   <div className="mt-6 pt-6 border-t border-slate-100">
                      <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 flex items-center gap-1.5"><MessageSquare className="w-3 h-3" /> Observaciones del Asesor</p>
                      <p className="text-sm text-slate-600 italic font-medium leading-relaxed">"{selectedOrder.comments}"</p>
                   </div>
                )}
              </div>

              {/* Financial Summary */}
              <div className="bg-slate-900 text-white p-8 rounded-3xl shadow-xl flex flex-col sm:flex-row justify-between items-center gap-8">
                 <div className="text-center sm:text-left">
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2">Presupuesto Total</p>
                    <p className="text-5xl font-black">{selectedOrder.price.toLocaleString()} €</p>
                 </div>
                 <div className="flex gap-12 border-t sm:border-t-0 sm:border-l border-slate-700 pt-8 sm:pt-0 sm:pl-12 w-full sm:w-auto">
                    <div className="text-center sm:text-right flex-1">
                       <p className="text-[10px] text-green-400 font-black uppercase tracking-widest mb-2">Abonado</p>
                       <p className="text-2xl font-black">{selectedOrder.totalPaid.toLocaleString()} €</p>
                    </div>
                    <div className="text-center sm:text-right flex-1">
                       <p className="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-2">Pendiente</p>
                       <p className="text-2xl font-black text-blue-400">{(selectedOrder.price - selectedOrder.totalPaid).toLocaleString()} €</p>
                    </div>
                 </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-white p-6 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-3 print:hidden">
              <button 
                onClick={() => setSelectedOrder(null)} 
                className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors"
              >
                Cerrar Informe
              </button>
              <button 
                onClick={handlePrint}
                className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95"
              >
                <Printer className="w-4 h-4" /> Imprimir Documento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Simple helper component for better UI (Optional but helpful for consistency)
const MessageSquare = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
  </svg>
);