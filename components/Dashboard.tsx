
import React, { useEffect, useState } from 'react';
import { Order, ServiceStatus } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Euro, Package, Clock, CheckCircle, Sparkles, RefreshCcw, TrendingUp, Zap, Lightbulb, ClipboardList, User, Calendar } from 'lucide-react';
import { getBusinessInsight } from '../services/geminiService';

interface DashboardProps {
  orders: Order[];
  clients: any[];
}

const COLORS = ['#2563EB', '#3B82F6', '#60A5FA', '#93C5FD', '#1E40AF'];

const statusColorsBadge: Record<string, string> = {
  [ServiceStatus.PENDING]: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  [ServiceStatus.IN_PROGRESS]: 'bg-blue-100 text-blue-800 border-blue-200',
  [ServiceStatus.ON_HOLD]: 'bg-amber-100 text-amber-800 border-amber-200',
  [ServiceStatus.COMPLETED]: 'bg-purple-100 text-purple-800 border-purple-200',
  [ServiceStatus.DELIVERED]: 'bg-green-100 text-green-800 border-green-200',
  [ServiceStatus.CANCELLED]: 'bg-gray-100 text-gray-800 border-gray-200',
};

export const Dashboard: React.FC<DashboardProps> = ({ orders, clients }) => {
  const [insight, setInsight] = useState<string>("");
  const [loadingInsight, setLoadingInsight] = useState(false);

  const totalRevenue = orders.reduce((acc, o) => acc + o.price, 0);
  const totalActive = orders.filter(o => o.status === ServiceStatus.PENDING || o.status === ServiceStatus.IN_PROGRESS).length;
  const totalCompleted = orders.filter(o => o.status === ServiceStatus.COMPLETED || o.status === ServiceStatus.DELIVERED).length;
  const totalPendingPayment = orders.reduce((acc, o) => acc + (o.price - o.totalPaid), 0);

  const statusData = Object.values(ServiceStatus).map(status => ({
    name: status,
    value: orders.filter(o => o.status === status).length
  })).filter(d => d.value > 0);

  const serviceRevenueMap = orders.reduce((acc, curr) => {
    acc[curr.serviceType] = (acc[curr.serviceType] || 0) + curr.price;
    return acc;
  }, {} as Record<string, number>);

  const revenueData = Object.keys(serviceRevenueMap).map(key => ({
    name: key,
    revenue: serviceRevenueMap[key]
  }));

  // Get 5 most recent orders
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const getClientName = (id: string) => clients.find(c => c.id === id)?.name || 'Desconocido';

  const fetchInsight = async () => {
    if (orders.length === 0) {
      setInsight("Registra tu primera orden para obtener un análisis de negocio personalizado.");
      return;
    }
    setLoadingInsight(true);
    const text = await getBusinessInsight(orders, clients);
    setInsight(text);
    setLoadingInsight(false);
  };

  useEffect(() => {
    if (orders.length > 0 && !insight) {
      fetchInsight();
    } else if (orders.length === 0) {
      setInsight("Bienvenido a OT-Control. Tus análisis de IA aparecerán aquí una vez que tengas actividad.");
    }
  }, [orders.length]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Panel de Control</h2>
          <p className="text-slate-500 font-medium mt-1">Resumen general y métricas de rendimiento</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Última actualización</p>
            <p className="text-xs font-bold text-slate-600">{new Date().toLocaleTimeString()}</p>
          </div>
          <button
            onClick={fetchInsight}
            disabled={loadingInsight}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 text-slate-700 rounded-2xl shadow-sm hover:bg-slate-50 transition-all disabled:opacity-50 font-black text-sm"
          >
            <RefreshCcw className={`w-4 h-4 ${loadingInsight ? 'animate-spin' : ''}`} />
            Actualizar Datos
          </button>
        </div>
      </div>

      {/* IA ADVISOR SECTION */}
      <div className="relative group overflow-hidden bg-white rounded-3xl border border-slate-200 shadow-xl shadow-slate-100/50">
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-500"></div>
        <div className="p-8">
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            <div className="shrink-0">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200 ring-4 ring-blue-50">
                <Sparkles className="w-8 h-8 text-white animate-pulse" />
              </div>
            </div>

            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-xl font-black text-slate-900 tracking-tight">IA Business Advisor</h3>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-200">Gemini 1.5 Flash</span>
              </div>

              <div className="relative min-h-[60px]">
                {loadingInsight ? (
                  <div className="space-y-3">
                    <div className="h-4 bg-slate-100 rounded-full w-3/4 animate-pulse"></div>
                    <div className="h-4 bg-slate-100 rounded-full w-1/2 animate-pulse"></div>
                  </div>
                ) : (
                  <p className="text-slate-700 text-lg leading-relaxed font-medium italic">
                    "{insight || "Preparando tu próximo gran paso... Pulsa 'Actualizar' para generar un análisis."}"
                  </p>
                )}
              </div>

              {!loadingInsight && orders.length > 0 && (
                <div className="flex flex-wrap gap-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    Potencial de crecimiento detectado
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    <Lightbulb className="w-3.5 h-3.5 text-blue-500" />
                    Optimización de recursos sugerida
                  </div>
                </div>
              )}
            </div>

            <div className="w-full lg:w-48 pt-4 lg:pt-0">
              <button
                onClick={fetchInsight}
                disabled={loadingInsight}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-blue-400" />
                Analizar Ahora
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Ingresos Totales" value={`${totalRevenue.toLocaleString()} €`} icon={<Euro className="w-6 h-6 text-blue-600" />} trend="+4.5%" positive={true} />
        <StatCard title="Órdenes Activas" value={totalActive.toString()} icon={<Clock className="w-6 h-6 text-indigo-500" />} />
        <StatCard title="Servicios Listos" value={totalCompleted.toString()} icon={<CheckCircle className="w-6 h-6 text-emerald-500" />} />
        <StatCard title="Deuda Clientes" value={`${totalPendingPayment.toLocaleString()} €`} icon={<Package className="w-6 h-6 text-rose-500" />} trend="Urgente" positive={false} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* RECENT ORDERS SECTION */}
        <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Mis Órdenes Recientes</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Últimos ingresos</p>
            </div>
            <ClipboardList className="w-5 h-5 text-slate-400" />
          </div>

          <div className="flex-1 space-y-4">
            {recentOrders.length > 0 ? (
              recentOrders.map(order => (
                <div key={order.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-blue-200 transition-all group">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-100 uppercase tracking-tighter">
                        #{order.orderNumber}
                      </span>
                      <h4 className="text-sm font-black text-slate-800 mt-1 line-clamp-1">{order.serviceType}</h4>
                    </div>
                    <span className="text-xs font-black text-slate-900">{order.price.toLocaleString()} €</span>
                  </div>
                  <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-200/50">
                    <div className="flex items-center gap-1.5">
                      <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center">
                        <User className="w-3 h-3 text-slate-500" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 truncate max-w-[80px]">
                        {getClientName(order.clientId)}
                      </span>
                    </div>
                    <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border ${statusColorsBadge[order.status]}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full py-10 text-center opacity-40">
                <Package className="w-12 h-12 mb-3" />
                <p className="text-sm font-bold">No hay órdenes registradas</p>
              </div>
            )}
          </div>

          {recentOrders.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-100">
              <p className="text-[9px] text-slate-400 font-black text-center uppercase tracking-widest flex items-center justify-center gap-1.5">
                <Calendar className="w-3 h-3" /> Reporte de Actividad Reciente
              </p>
            </div>
          )}
        </div>

        {/* REVENUE CHART */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Rendimiento por Servicio</h3>
              <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Ingresos brutos (€)</p>
            </div>
            <TrendingUp className="w-5 h-5 text-slate-400" />
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                <XAxis dataKey="name" stroke="#64748B" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} tickFormatter={(v) => `${v}€`} />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                />
                <Bar dataKey="revenue" fill="#2563EB" radius={[10, 10, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">Estado de Operaciones</h3>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest mt-1">Volumen de trabajo</p>
          </div>
          <Package className="w-5 h-5 text-slate-400" />
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={75} outerRadius={105} paddingAngle={8} dataKey="value">
                {statusData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} className="stroke-white stroke-2" />)}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
              />
              <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 'bold' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode; trend?: string; positive?: boolean }> = ({ title, value, icon, trend, positive }) => (
  <div className="bg-white p-7 rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-between hover:shadow-md transition-all group relative overflow-hidden">
    <div className="flex items-start justify-between">
      <div className={`p-4 rounded-2xl bg-slate-50 group-hover:bg-white group-hover:scale-110 transition-all border border-slate-100 group-hover:shadow-lg group-hover:shadow-blue-50`}>
        {icon}
      </div>
      {trend && (
        <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${positive ? 'text-emerald-600 bg-emerald-50' : 'text-rose-600 bg-rose-50'}`}>
          {trend}
        </span>
      )}
    </div>
    <div className="mt-6">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">{title}</p>
      <h3 className="text-3xl font-black text-slate-900 tracking-tight">{value}</h3>
    </div>
  </div>
);
