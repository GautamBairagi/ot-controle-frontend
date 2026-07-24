
import React, { useState, useEffect } from 'react';
import { Order, Client, ServiceStatus, DocumentType } from '../types';
import {
  Plus,
  Search,
  Euro,
  FileText,
  Eye,
  Trash2,
  MessageCircle,
  Sparkles,
  User,
  Calendar,
  CheckCircle2,
  X,
  AlertCircle,
  FileSearch,
  ArrowRight,
  ShieldCheck,
  CalendarClock,
  Percent,
  Calculator,
  Printer,
  Share2,
  ChevronRight,
  Info
} from 'lucide-react';
import { suggestServiceDescription } from '../services/geminiService';
import { generateWhatsAppLink } from '../services/whatsappService';
import { Logo } from './Logo';

interface QuoteManagerProps {
  orders: Order[];
  clients: Client[];
  onAddQuote: (quote: Order) => void;
  onUpdateQuote: (quote: Order) => void;
  onDeleteQuote: (id: string) => void;
  whatsappTemplate: string;
}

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

export const QuoteManager: React.FC<QuoteManagerProps> = ({
  orders,
  clients,
  onAddQuote,
  onUpdateQuote,
  onDeleteQuote,
  whatsappTemplate
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewingQuote, setViewingQuote] = useState<Order | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [customServiceType, setCustomServiceType] = useState('');

  const initialFormState: Partial<Order> = {
    status: ServiceStatus.PENDING,
    price: 0,
    totalPaid: 0,
    discount: 0,
    taxRate: 21,
    workDescription: '',
    serviceType: '',
    clientId: '',
    documentType: DocumentType.RECEIPT,
    priority: 'Media'
  };

  const [formData, setFormData] = useState<Partial<Order>>(initialFormState);
  const [editingQuote, setEditingQuote] = useState<Order | null>(null);

  // Filter only pending orders (quotes)
  const quotes = orders.filter(o => o.status === ServiceStatus.PENDING);

  const filteredQuotes = quotes.filter(q => {
    const clientName = clients.find(c => c.id === q.clientId)?.name.toLowerCase() || '';
    return q.orderNumber.includes(searchTerm) ||
      clientName.includes(searchTerm.toLowerCase()) ||
      q.serviceType.toLowerCase().includes(searchTerm.toLowerCase());
  });

  // Financial Calculations
  const calculateTotal = () => {
    const base = Number(formData.price) || 0;
    const discount = Number(formData.discount) || 0;
    const tax = Number(formData.taxRate) || 0;
    const afterDiscount = base - discount;
    return afterDiscount + (afterDiscount * (tax / 100));
  };

  const handleOpenModal = (quote?: Order) => {
    if (quote) {
      const isPredefined = SERVICE_TYPES.filter(t => t !== 'OTROS').includes(quote.serviceType);
      setEditingQuote(quote);
      setFormData({
        ...quote,
        serviceType: isPredefined ? quote.serviceType : 'OTROS'
      });
      setCustomServiceType(isPredefined ? '' : quote.serviceType);
    } else {
      setEditingQuote(null);
      const nextNum = (orders.length + 1001).toString();
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 15);

      setFormData({
        ...initialFormState,
        orderNumber: nextNum,
        orderDate: new Date().toISOString().split('T')[0],
        validUntil: nextWeek.toISOString().split('T')[0]
      });
      setCustomServiceType('');
    }
    setIsModalOpen(true);
  };

  const handleAutoDescription = async () => {
    const activeService = formData.serviceType === 'OTROS' ? customServiceType : formData.serviceType;
    if (!activeService) return;
    setIsSuggesting(true);
    const desc = await suggestServiceDescription(activeService);
    if (desc) setFormData(prev => ({ ...prev, workDescription: desc }));
    setIsSuggesting(false);
  };

  const handleApprove = (quote: Order) => {
    if (window.confirm(`¿Desea convertir el presupuesto #${quote.orderNumber} en una ORDEN ACTIVA? El estado cambiará a "En Proceso" y se notificará al cliente.`)) {
      const updatedOrder = { ...quote, status: ServiceStatus.IN_PROGRESS };
      onUpdateQuote(updatedOrder);

      // Notify client that the order is now in progress
      const client = getClient(quote.clientId);
      if (client && client.phone) {
        window.open(generateWhatsAppLink(updatedOrder, client, whatsappTemplate), '_blank');
      }

      setViewingQuote(null); // Close the detail modal
    }
  };

  const handleSendWhatsApp = (quote: Order) => {
    const client = clients.find(c => c.id === quote.clientId);
    if (!client || !client.phone) return;

    const message = `*PRESUPUESTO #${quote.orderNumber}*\n` +
      `Servicio: ${quote.serviceType}\n` +
      `Monto: ${quote.price.toLocaleString()}€\n` +
      `Válido hasta: ${quote.validUntil}\n\n` +
      `Por favor, confírmanos si deseas proceder con este pedido.`;

    const link = `https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(link, '_blank');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalServiceType = formData.serviceType === 'OTROS' ? customServiceType : formData.serviceType;

    if (!formData.clientId || !finalServiceType) {
      alert("Por favor complete el cliente y el tipo de servicio");
      return;
    }

    const data = {
      ...formData,
      serviceType: finalServiceType,
      id: editingQuote ? editingQuote.id : crypto.randomUUID(),
      createdAt: editingQuote ? editingQuote.createdAt : new Date().toISOString(),
      price: Number(formData.price)
    } as Order;

    if (editingQuote) {
      onUpdateQuote(data);
    } else {
      onAddQuote(data);
    }
    setIsModalOpen(false);
  };

  const getClient = (id: string) => clients.find(c => c.id === id);
  const getClientName = (id: string) => getClient(id)?.name || 'Desconocido';

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Presupuestos Profesionales</h2>
          <p className="text-slate-500 font-medium">Cotización y captación de nuevos servicios</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="bg-amber-500 hover:bg-amber-600 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-amber-100 transition-all font-black text-sm active:scale-95"
        >
          <Plus className="w-5 h-5" /> Nueva Cotización
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard title="Pendientes" value={quotes.length.toString()} color="text-slate-900" />
        <StatCard title="Total Bruto" value={`${quotes.reduce((acc, q) => acc + q.price, 0).toLocaleString()} €`} color="text-amber-600" />
        <StatCard title="Conversión" value="78%" color="text-emerald-600" />
        <div className="bg-slate-900 p-6 rounded-3xl shadow-xl text-white flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Estrategia</p>
            <p className="text-lg font-bold">Impulsar Ventas</p>
          </div>
          <Calculator className="w-8 h-8 text-amber-500" />
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Filtrar presupuestos..."
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-amber-500 outline-none font-medium bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-slate-400 font-black uppercase tracking-widest text-[10px]">
              <tr>
                <th className="px-6 py-4">Referencia</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4">Validez</th>
                <th className="px-6 py-4">Servicio</th>
                <th className="px-6 py-4 text-right">Monto</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredQuotes.map(quote => (
                <tr key={quote.id} className="hover:bg-amber-50/20 transition-all cursor-pointer group" onClick={() => setViewingQuote(quote)}>
                  <td className="px-6 py-4 font-black text-slate-900">
                    <div className="flex items-center gap-2">
                      #{quote.orderNumber}
                      {quote.priority === 'Alta' && <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-800">{getClientName(quote.clientId)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-tight text-slate-400">
                      <CalendarClock className="w-3 h-3" />
                      {quote.validUntil || 'N/A'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-amber-600 font-black text-xs uppercase">{quote.serviceType}</div>
                  </td>
                  <td className="px-6 py-4 text-right font-black text-slate-900">
                    {(
                      (Number(quote.price) - (Number(quote.discount) || 0)) * (1 + ((quote.taxRate ?? 21) / 100))
                    ).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
                  </td>
                  <td className="px-6 py-4 text-right" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setViewingQuote(quote)} className="p-2 text-slate-400 hover:text-indigo-600 transition-all"><Eye className="w-4 h-4" /></button>
                      <button onClick={() => handleOpenModal(quote)} className="p-2 text-slate-400 hover:text-amber-600 transition-all"><FileText className="w-4 h-4" /></button>
                      <button onClick={() => onDeleteQuote(quote.id)} className="p-2 text-slate-400 hover:text-rose-600 transition-all"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quote Detail Viewer Modal (Professional Document Look) */}
      {viewingQuote && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh]">
            <div className="bg-slate-900 text-white p-8 flex justify-between items-start">
              <div className="flex gap-4">
                <div className="bg-amber-500 p-3 rounded-2xl shadow-xl shadow-amber-500/20">
                  <ShieldCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-black tracking-tight">Presupuesto Proforma</h3>
                  <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Ref: #{viewingQuote.orderNumber}</p>
                </div>
              </div>
              <button onClick={() => setViewingQuote(null)} className="p-2 text-slate-500 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-10 space-y-8 bg-slate-50/50">
              <div className="grid grid-cols-2 gap-10">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Información Cliente</h4>
                  <div className="space-y-1">
                    <p className="text-lg font-black text-slate-900">{getClientName(viewingQuote.clientId)}</p>
                    <p className="text-xs text-slate-500 font-bold">{getClient(viewingQuote.clientId)?.company || 'Particular'}</p>
                    <p className="text-xs text-slate-400 font-medium">{getClient(viewingQuote.clientId)?.phone}</p>
                  </div>
                </div>
                <div className="text-right space-y-4">
                  <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Detalles Emisión</h4>
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 font-bold">Fecha: <span className="text-slate-900">{viewingQuote.orderDate}</span></p>
                    <p className="text-xs text-slate-500 font-bold">Validez: <span className="text-rose-500">{viewingQuote.validUntil}</span></p>
                    <p className="text-xs text-slate-500 font-bold">Prioridad: <span className="text-indigo-600">{viewingQuote.priority}</span></p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Descripción del Servicio</span>
                  <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-lg text-[10px] font-black uppercase">{viewingQuote.serviceType}</span>
                </div>
                <div className="p-8">
                  <p className="text-slate-800 font-bold leading-relaxed whitespace-pre-wrap">{viewingQuote.workDescription}</p>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-400">Subtotal (Base Imponible)</span>
                  <span className="font-black text-slate-900">{viewingQuote.price.toLocaleString()} €</span>
                </div>
                {viewingQuote.discount ? (
                  <div className="flex justify-between text-sm text-rose-600">
                    <span className="font-bold">Descuento aplicado</span>
                    <span className="font-black">- {viewingQuote.discount.toLocaleString()} €</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-400">Impuestos (IVA {viewingQuote.taxRate}%)</span>
                  <span className="font-black text-slate-900">
                    {((viewingQuote.price - (viewingQuote.discount || 0)) * ((viewingQuote.taxRate || 21) / 100)).toLocaleString()} €
                  </span>
                </div>
                <div className="pt-4 border-t-2 border-slate-900 flex justify-between items-end">
                  <span className="text-xl font-black text-slate-900 tracking-tight">TOTAL PRESUPUESTO</span>
                  <span className="text-4xl font-black text-slate-900">
                    {(
                      (viewingQuote.price - (viewingQuote.discount || 0)) * (1 + ((viewingQuote.taxRate || 21) / 100))
                    ).toLocaleString()} €
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 border-t border-slate-100 flex flex-wrap gap-4 justify-between items-center">
              <div className="flex gap-2">
                <button onClick={() => handleApprove(viewingQuote)} className="px-6 py-3 bg-emerald-600 text-white rounded-2xl text-sm font-black flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100">
                  <CheckCircle2 className="w-4 h-4" /> Aprobar e Iniciar
                </button>
                <button onClick={() => handleSendWhatsApp(viewingQuote)} className="px-6 py-3 bg-slate-100 text-slate-700 rounded-2xl text-sm font-black flex items-center gap-2 hover:bg-slate-200 transition-all">
                  <Share2 className="w-4 h-4" /> Enviar Cliente
                </button>
              </div>
              <button onClick={() => setViewingQuote(null)} className="px-6 py-3 text-slate-400 font-bold text-sm hover:text-slate-600">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* Professional Quote Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden border border-white/20 flex flex-col max-h-[90vh]">
            <div className="bg-amber-500 p-8 flex justify-between items-center text-white">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
                  <FileSearch className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-black text-2xl tracking-tight leading-none">{editingQuote ? 'Ajustar Presupuesto' : 'Nueva Oferta Comercial'}</h3>
                  <p className="text-white/60 text-[10px] font-black uppercase tracking-widest mt-2">Correlativo: #{formData.orderNumber}</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-white/60 hover:text-white transition-colors">
                <X className="w-7 h-7" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-10 space-y-8 overflow-y-auto">
              {/* Basic Info Row */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><User className="w-3 h-3" /> Cliente *</label>
                  <select required value={formData.clientId} onChange={e => setFormData({ ...formData, clientId: e.target.value })} className="w-full px-5 py-3.5 border border-slate-200 rounded-2xl text-sm font-bold bg-white focus:ring-2 focus:ring-amber-500 outline-none shadow-sm">
                    <option value="">Seleccionar cliente...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2"><CalendarClock className="w-3 h-3" /> Validez Oferta</label>
                  <input type="date" value={formData.validUntil} onChange={e => setFormData({ ...formData, validUntil: e.target.value })} className="w-full px-5 py-3.5 border border-slate-200 rounded-2xl text-sm font-black bg-white focus:ring-2 focus:ring-amber-500 outline-none shadow-sm" />
                </div>
              </div>

              {/* Service Details */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Tipo de Servicio *</label>
                  <div className="space-y-2">
                    <select
                      required
                      value={formData.serviceType || ''}
                      onChange={e => setFormData({ ...formData, serviceType: e.target.value })}
                      className="w-full px-5 py-3.5 border border-slate-200 rounded-2xl text-sm font-bold bg-white focus:ring-2 focus:ring-amber-500 outline-none shadow-sm"
                    >
                      <option value="">Seleccionar tipo...</option>
                      {SERVICE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    {formData.serviceType === 'OTROS' && (
                      <input
                        type="text"
                        required
                        placeholder="Especifique el servicio..."
                        value={customServiceType}
                        onChange={(e) => setCustomServiceType(e.target.value.toUpperCase())}
                        className="w-full px-5 py-3.5 border border-amber-200 rounded-2xl text-sm focus:ring-2 focus:ring-amber-500 outline-none font-bold animate-in fade-in"
                      />
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Prioridad</label>
                  <select value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as any })} className="w-full px-5 py-3.5 border border-slate-200 rounded-2xl text-sm font-bold bg-white focus:ring-2 focus:ring-amber-500 outline-none">
                    <option value="Baja">Baja (Mínima)</option>
                    <option value="Media">Media (Normal)</option>
                    <option value="Alta">Alta (Urgente)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Detalles Técnicos</label>
                  <button type="button" onClick={handleAutoDescription} disabled={isSuggesting} className="text-[9px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg hover:bg-amber-100 transition-colors flex items-center gap-1">
                    <Sparkles className={`w-3 h-3 ${isSuggesting ? 'animate-spin' : ''}`} /> Generar Especificaciones
                  </button>
                </div>
                <textarea rows={3} value={formData.workDescription} onChange={e => setFormData({ ...formData, workDescription: e.target.value })} className="w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm font-medium focus:ring-2 focus:ring-amber-500 outline-none resize-none leading-relaxed" placeholder="Papel, acabado, dimensiones, cantidad..." />
              </div>

              {/* Advanced Pricing */}
              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200 space-y-6">
                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Euro className="w-3 h-3" /> Base Imponible</label>
                    <input type="number" step="0.01" value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-black focus:ring-2 focus:ring-amber-500 outline-none" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Percent className="w-3 h-3" /> Descuento (€)</label>
                    <input type="number" step="0.01" value={formData.discount} onChange={e => setFormData({ ...formData, discount: Number(e.target.value) })} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-black text-rose-600 focus:ring-2 focus:ring-amber-500 outline-none" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">IVA (%)</label>
                    <select value={formData.taxRate} onChange={e => setFormData({ ...formData, taxRate: Number(e.target.value) })} className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm font-bold bg-white focus:ring-2 focus:ring-amber-500">
                      <option value={21}>21% (General)</option>
                      <option value={10}>10% (Reducido)</option>
                      <option value={4}>4% (Super)</option>
                      <option value={0}>0% (Exento)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center">
                      <Calculator className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Presupuesto Final Calculado</p>
                  </div>
                  <p className="text-3xl font-black text-slate-900">{calculateTotal().toLocaleString()} €</p>
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-8 py-3.5 text-sm font-bold text-slate-400">Cancelar</button>
                <button type="submit" className="px-12 py-3.5 bg-amber-500 text-white rounded-2xl text-sm font-black shadow-xl shadow-amber-100 hover:bg-amber-600 transition-all active:scale-95">
                  {editingQuote ? 'Actualizar Propuesta' : 'Generar Presupuesto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, color }: { title: string; value: string; color: string }) => (
  <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</p>
    <p className={`text-2xl font-black ${color}`}>{value}</p>
  </div>
);