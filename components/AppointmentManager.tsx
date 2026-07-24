
import React, { useState, useEffect } from 'react';
import { Appointment, Client } from '../types';
import { 
  Plus, 
  Calendar, 
  Clock, 
  User, 
  X, 
  CheckCircle2, 
  XCircle, 
  MessageCircle, 
  Search, 
  Filter, 
  FileText,
  Bell,
  Mail,
  Settings as SettingsIcon,
  Save,
  Info,
  AlertCircle,
  CalendarDays
} from 'lucide-react';

interface AppointmentManagerProps {
  appointments: Appointment[];
  clients: Client[];
  onAddAppointment: (appointment: Appointment) => void;
  onUpdateAppointment: (appointment: Appointment) => void;
  onDeleteAppointment: (id: string) => void;
}

const DEFAULT_REMINDER_TEMPLATE = "Hola {{nombre}}, recordatorio de tu cita para {{servicio}} el día {{fecha}} a las {{hora}}. ¡Te esperamos!";

export const AppointmentManager: React.FC<AppointmentManagerProps> = ({ 
  appointments, 
  clients, 
  onAddAppointment, 
  onUpdateAppointment, 
  onDeleteAppointment 
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(''); // Default to all appointments
  const [formData, setFormData] = useState<Partial<Appointment>>({
    status: 'Programada'
  });
  const [upcomingNotifications, setUpcomingNotifications] = useState<Appointment[]>([]);

  // Reminder Config State
  const [reminderTemplate, setReminderTemplate] = useState(DEFAULT_REMINDER_TEMPLATE);
  const [reminderWindow, setReminderWindow] = useState(24); // hours

  const getClient = (id: string) => clients.find(c => c.id === id);

  const isAppointmentSoon = (app: Appointment) => {
    if (app.status !== 'Programada') return false;
    const appDateTime = new Date(`${app.date}T${app.time}`);
    const now = new Date();
    const diff = appDateTime.getTime() - now.getTime();
    const hours = diff / (1000 * 60 * 60);
    return hours > 0 && hours <= reminderWindow;
  };

  useEffect(() => {
    const soonAppointments = appointments.filter(app => isAppointmentSoon(app) && !app.reminderSent);
    setUpcomingNotifications(soonAppointments);
  }, [appointments, reminderWindow]);

  const dismissNotification = (appId: string) => {
    setUpcomingNotifications(prev => prev.filter(app => app.id !== appId));
  };

  const todayStr = new Date().toISOString().split('T')[0];

  const filteredAppointments = appointments.filter(app => {
    const client = getClient(app.clientId);
    const clientName = client?.name.toLowerCase() || '';
    const matchesSearch = clientName.includes(searchTerm.toLowerCase()) || app.serviceType.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDate = !dateFilter || app.date === dateFilter;
    return matchesSearch && matchesDate;
  }).sort((a, b) => new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId || !formData.date || !formData.time) {
      alert("Por favor complete los campos obligatorios");
      return;
    }

    const newAppointment: Appointment = {
      id: crypto.randomUUID(),
      clientId: formData.clientId,
      date: formData.date,
      time: formData.time,
      serviceType: formData.serviceType || 'General',
      notes: formData.notes || '',
      status: 'Programada',
      reminderSent: false
    };

    onAddAppointment(newAppointment);
    setIsModalOpen(false);
    setFormData({ status: 'Programada' });
  };

  const handleStatusChange = (app: Appointment, newStatus: Appointment['status']) => {
    onUpdateAppointment({ ...app, status: newStatus });
  };

  const generateReminderMessage = (app: Appointment, client: Client) => {
    return reminderTemplate
      .replace(/{{nombre}}/g, client.name)
      .replace(/{{servicio}}/g, app.serviceType)
      .replace(/{{fecha}}/g, app.date)
      .replace(/{{hora}}/g, app.time);
  };

  const sendReminder = (app: Appointment, type: 'email' | 'whatsapp' | 'sms') => {
    const client = getClient(app.clientId);
    if (!client) return;

    const message = generateReminderMessage(app, client);
    const encodedMessage = encodeURIComponent(message);

    if (type === 'email') {
      if (!client.email) { alert("El cliente no tiene email registrado"); return; }
      window.open(`mailto:${client.email}?subject=Recordatorio de Cita&body=${encodedMessage}`);
    } else if (type === 'whatsapp') {
      if (!client.phone) { alert("El cliente no tiene teléfono registrado"); return; }
      const phone = client.phone.replace(/\s+/g, '').replace('+', '');
      window.open(`https://wa.me/${phone}?text=${encodedMessage}`, '_blank');
    } else if (type === 'sms') {
      if (!client.phone) { alert("El cliente no tiene teléfono registrado"); return; }
      window.open(`sms:${client.phone}?body=${encodedMessage}`);
    }

    onUpdateAppointment({ ...app, reminderSent: true });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Gestión de Citas</h2>
          <p className="text-slate-500 font-medium text-sm">Agenda de entregas, pruebas y visitas de clientes</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200 mr-2">
            <button 
              onClick={() => setDateFilter(todayStr)}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${dateFilter === todayStr ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Hoy
            </button>
            <button 
              onClick={() => setDateFilter('')}
              className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${!dateFilter ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Todas
            </button>
          </div>
          <button 
            onClick={() => setIsConfigModalOpen(true)}
            className="p-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-all shadow-sm"
            title="Configurar Recordatorios"
          >
            <SettingsIcon className="w-5 h-5" />
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-blue-100 transition-all font-black text-sm"
          >
            <Plus className="w-5 h-5" /> Agendar Cita
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Filters */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Filter className="w-3.5 h-3.5" /> Filtros de Agenda
            </h3>
            
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Seleccionar Fecha</label>
                <input 
                  type="date" 
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none" 
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Búsqueda Rápida</label>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Cliente o servicio..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none" 
                  />
                </div>
              </div>
            </div>

            <button 
              onClick={() => { setDateFilter(todayStr); setSearchTerm(''); }}
              className="w-full py-3 text-[10px] font-black uppercase text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-100 transition-colors"
            >
              Ver hoy
            </button>
          </div>

          <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-3xl text-white space-y-4 shadow-xl">
             <div className="flex items-center gap-2">
               <Calendar className="w-5 h-5 text-blue-400" />
               <h4 className="font-black text-sm tracking-tight">Resumen Diario</h4>
             </div>
             <div className="space-y-3">
               <div className="flex justify-between items-center text-xs">
                 <span className="text-slate-400 font-bold uppercase tracking-widest">Pendientes</span>
                 <span className="font-black text-blue-400">{filteredAppointments.filter(a => a.status === 'Programada').length}</span>
               </div>
               <div className="flex justify-between items-center text-xs">
                 <span className="text-slate-400 font-bold uppercase tracking-widest">Avisos Próximos</span>
                 <span className="font-black text-amber-400">{appointments.filter(isAppointmentSoon).length}</span>
               </div>
             </div>
          </div>
        </div>

        {/* Timeline View */}
        <div className="lg:col-span-3 space-y-4">
           {filteredAppointments.length === 0 ? (
             <div className="bg-white p-20 rounded-3xl border border-slate-200 flex flex-col items-center justify-center text-center space-y-4">
               <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center">
                 <Calendar className="w-8 h-8 text-slate-300" />
               </div>
               <div>
                 <p className="text-slate-900 font-black text-lg">No hay citas para este día</p>
                 <p className="text-slate-500 font-medium text-sm">Prueba seleccionando otra fecha o agenda una nueva cita.</p>
               </div>
             </div>
           ) : (
             <div className="space-y-4">
               {filteredAppointments.map(app => {
                 const client = getClient(app.clientId);
                 const isSoon = isAppointmentSoon(app);
                 const isUrgent = isSoon && !app.reminderSent;
                 
                 return (
                   <div key={app.id} className={`bg-white rounded-3xl border transition-all overflow-hidden group ${isUrgent ? 'border-amber-500 ring-2 ring-amber-100 shadow-xl scale-[1.01]' : 'border-slate-200 shadow-sm hover:shadow-md'}`}>
                     <div className="p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
                        <div className="flex items-center gap-4 min-w-[120px]">
                           <div className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shadow-lg transition-colors ${isUrgent ? 'bg-amber-500 text-white' : isSoon ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-white'}`}>
                             <Clock className={`w-4 h-4 mb-0.5 ${isUrgent ? 'text-white animate-pulse' : isSoon ? 'text-indigo-100' : 'text-blue-400'}`} />
                             <div className="flex items-center gap-1">
                               <span className="text-sm font-black tracking-tighter">{app.time}</span>
                               {isUrgent && <AlertCircle className="w-3 h-3 text-white" />}
                             </div>
                           </div>
                        </div>

                        <div className="flex-1 space-y-1">
                           <div className="flex items-center gap-2">
                             <h4 className="font-black text-slate-900 text-lg leading-tight">{client?.name}</h4>
                             <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tight border ${
                               app.status === 'Programada' ? 'bg-blue-50 text-blue-600 border-blue-100' : 
                               app.status === 'Realizada' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 
                               'bg-rose-50 text-rose-600 border-rose-100'
                             }`}>
                               {app.status}
                             </span>
                             {app.reminderSent && (
                               <span className="flex items-center gap-1 text-[9px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-blue-100">
                                 <Bell className="w-2.5 h-2.5" /> Avisado
                               </span>
                             )}
                             {isUrgent && (
                               <span className="flex items-center gap-1 text-[9px] font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full uppercase tracking-widest border border-amber-200 animate-pulse">
                                 <AlertCircle className="w-2.5 h-2.5" /> Pendiente Aviso
                               </span>
                             )}
                           </div>
                           <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5 uppercase tracking-wider">
                             <FileText className="w-3.5 h-3.5 text-slate-400" /> {app.serviceType}
                           </p>
                           {app.notes && <p className="text-xs text-slate-400 font-medium italic mt-2">"{app.notes}"</p>}
                           {!dateFilter && <p className="text-[10px] text-slate-400 font-black flex items-center gap-1 mt-1 uppercase"><CalendarDays className="w-3 h-3" /> {app.date}</p>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100 w-full md:w-auto">
                           {app.status === 'Programada' && (
                             <div className={`flex items-center gap-1 mr-2 p-1.5 rounded-2xl border transition-colors ${isUrgent ? 'bg-amber-50 border-amber-200 shadow-sm' : 'bg-slate-50 border-slate-100'}`}>
                               <button 
                                onClick={() => sendReminder(app, 'whatsapp')}
                                className={`p-2 rounded-xl transition-all ${isUrgent ? 'text-amber-600 hover:bg-amber-100' : 'text-emerald-600 hover:bg-emerald-100'}`} 
                                title="Enviar Recordatorio WhatsApp"
                               >
                                 <MessageCircle className="w-5 h-5" />
                               </button>
                               <button 
                                onClick={() => sendReminder(app, 'email')}
                                className={`p-2 rounded-xl transition-all ${isUrgent ? 'text-amber-600 hover:bg-amber-100' : 'text-blue-600 hover:bg-blue-100'}`} 
                                title="Enviar Recordatorio Email"
                               >
                                 <Mail className="w-5 h-5" />
                               </button>
                             </div>
                           )}

                           {app.status === 'Programada' && (
                             <>
                               <button 
                                onClick={() => handleStatusChange(app, 'Realizada')}
                                className="p-3 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all" 
                                title="Marcar como realizada"
                               >
                                 <CheckCircle2 className="w-5 h-5" />
                               </button>
                               <button 
                                onClick={() => handleStatusChange(app, 'Cancelada')}
                                className="p-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all" 
                                title="Cancelar cita"
                               >
                                 <XCircle className="w-5 h-5" />
                               </button>
                             </>
                           )}
                           <button 
                            onClick={() => onDeleteAppointment(app.id)}
                            className="p-3 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all" 
                            title="Eliminar registro"
                           >
                             <X className="w-5 h-5" />
                           </button>
                        </div>
                     </div>
                   </div>
                 );
               })}
             </div>
           )}
        </div>
      </div>

      {/* Reminder Config Modal */}
      {isConfigModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/20 transform animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 p-6 flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                <div className="bg-amber-500 p-2.5 rounded-xl">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-lg tracking-tight leading-none">Recordatorios</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1.5">Configuración de Mensajes</p>
                </div>
              </div>
              <button onClick={() => setIsConfigModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
                <Info className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="text-xs text-blue-800 space-y-1">
                  <p className="font-black uppercase tracking-wider">Etiquetas Disponibles:</p>
                  <p className="font-medium"><code>{"{{nombre}}"}</code>, <code>{"{{servicio}}"}</code>, <code>{"{{fecha}}"}</code>, <code>{"{{hora}}"}</code></p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Ventana de Aviso (Horas antes)</label>
                  <input 
                    type="number" 
                    value={reminderWindow}
                    onChange={(e) => setReminderWindow(Number(e.target.value))}
                    className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
                  />
                  <p className="text-[9px] text-slate-400 font-bold italic">Las citas dentro de este margen aparecerán resaltadas para avisar.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Plantilla del Mensaje</label>
                  <textarea 
                    rows={4}
                    value={reminderTemplate}
                    onChange={(e) => setReminderTemplate(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="pt-6 border-t border-slate-50 flex justify-end">
                <button 
                  onClick={() => setIsConfigModalOpen(false)}
                  className="px-8 py-3 bg-slate-900 text-white rounded-2xl text-sm font-black shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> Guardar Configuración
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Appointment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/20 transform animate-in zoom-in-95 duration-200">
             <div className="bg-slate-900 p-6 flex justify-between items-center text-white">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-600 p-2.5 rounded-xl">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-lg tracking-tight leading-none">Nueva Cita</h3>
                    <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1.5">Programación en Agenda</p>
                  </div>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                  <X className="w-6 h-6" />
                </button>
             </div>

             <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                     <User className="w-3 h-3" /> Cliente *
                   </label>
                   <select 
                     required
                     value={formData.clientId || ''}
                     onChange={e => setFormData({...formData, clientId: e.target.value})}
                     className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 bg-white focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                   >
                     <option value="">Seleccionar cliente...</option>
                     {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                   </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Calendar className="w-3 h-3" /> Fecha *
                      </label>
                      <input 
                        type="date"
                        required
                        value={formData.date || ''}
                        onChange={e => setFormData({...formData, date: e.target.value})}
                        className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                      />
                   </div>
                   <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Clock className="w-3 h-3" /> Hora *
                      </label>
                      <input 
                        type="time"
                        required
                        value={formData.time || ''}
                        onChange={e => setFormData({...formData, time: e.target.value})}
                        className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                      />
                   </div>
                </div>

                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Tipo de Servicio / Motivo</label>
                   <input 
                    type="text"
                    placeholder="Ej. Entrega de tarjetas, Prueba de color..."
                    value={formData.serviceType || ''}
                    onChange={e => setFormData({...formData, serviceType: e.target.value})}
                    className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                   />
                </div>

                <div className="space-y-1.5">
                   <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Notas Adicionales</label>
                   <textarea 
                    rows={2}
                    value={formData.notes || ''}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                    className="w-full px-4 py-3 border border-slate-200 rounded-2xl text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm resize-none"
                    placeholder="Cualquier detalle importante para la cita..."
                   />
                </div>

                <div className="pt-6 flex justify-end gap-3 border-t border-slate-50">
                   <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-400">Cancelar</button>
                   <button type="submit" className="px-10 py-3 bg-blue-600 text-white rounded-2xl text-sm font-black shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all transform active:scale-95">Guardar Cita</button>
                </div>
             </form>
          </div>
        </div>
      )}

      {/* Toast Notifications Container */}
      <div className="fixed bottom-4 right-4 w-full max-w-sm space-y-3 z-50">
        {upcomingNotifications.map(app => {
          const client = getClient(app.clientId);
          if (!client) return null;
          return (
            <div key={app.id} className="bg-white rounded-2xl shadow-2xl border border-amber-200 p-4 flex items-start gap-4 animate-in slide-in-from-bottom duration-500">
              <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 animate-pulse" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-black text-amber-700 uppercase">Aviso de Cita Próxima</p>
                <p className="text-sm font-bold text-slate-800">{client.name} a las {app.time}</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={() => sendReminder(app, 'whatsapp')} className="text-[10px] font-black bg-emerald-50 text-emerald-600 px-3 py-1 rounded-lg hover:bg-emerald-100 transition-colors">
                    WhatsApp
                  </button>
                  <button onClick={() => sendReminder(app, 'email')} className="text-[10px] font-black bg-blue-50 text-blue-600 px-3 py-1 rounded-lg hover:bg-blue-100 transition-colors">
                    Email
                  </button>
                </div>
              </div>
              <button onClick={() => dismissNotification(app.id)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};