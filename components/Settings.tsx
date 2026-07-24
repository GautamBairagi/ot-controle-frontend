
import React, { useState } from 'react';
import { User, Client, Order, Appointment } from '../types';
import { Plus, Trash2, Edit, Shield, User as UserIcon, Lock, Eye, EyeOff, MessageSquare, Save, Info, Database, Download, Upload, AlertTriangle } from 'lucide-react';
import { DEFAULT_WA_TEMPLATE } from '../services/whatsappService';

interface SettingsProps {
  users: User[];
  clients: Client[];
  orders: Order[];
  appointments: Appointment[];
  onAddUser: (user: User) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (id: string) => void;
  whatsappTemplate: string;
  onUpdateWATemplate: (template: string) => void;
  onRestoreBackup: (data: any) => void;
}

export const Settings: React.FC<SettingsProps> = ({ 
  users, 
  clients,
  orders,
  appointments,
  onAddUser, 
  onUpdateUser, 
  onDeleteUser,
  whatsappTemplate,
  onUpdateWATemplate,
  onRestoreBackup
}) => {
  const [activeTab, setActiveTab] = useState('users');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [tempTemplate, setTempTemplate] = useState(whatsappTemplate);

  const initialFormState: Partial<User> = {
    role: 'Tecnico',
    active: true
  };
  const [formData, setFormData] = useState<Partial<User>>(initialFormState);

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData(user);
    } else {
      setEditingUser(null);
      setFormData(initialFormState);
    }
    setShowPassword(false);
    setIsModalOpen(true);
  };

  const handleSubmitUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.username || !formData.password) return;
    const userData = formData as User;
    if (editingUser) {
      onUpdateUser(userData);
    } else {
      onAddUser({ ...userData, id: crypto.randomUUID() });
    }
    setIsModalOpen(false);
  };

  const handleSaveTemplate = () => {
    onUpdateWATemplate(tempTemplate);
    alert('Plantilla de WhatsApp guardada correctamente');
  };

  const handleCreateBackup = () => {
    const backupData = {
      clients,
      orders,
      appointments,
      users,
      whatsappTemplate,
      backupVersion: '1.0',
      createdAt: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(backupData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    const date = new Date().toISOString().split('T')[0];
    a.download = `ot-control-backup-${date}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    alert('La descarga de la copia de seguridad ha comenzado.');
  };

  const handleRestoreFromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm('¿Está seguro? Esta acción reemplazará TODOS los datos actuales. Esta operación no se puede deshacer.')) {
      if (e.target) e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const result = event.target?.result;
            if (typeof result !== 'string') throw new Error('Error al leer el archivo.');
            const data = JSON.parse(result);
            onRestoreBackup(data);
        } catch (error) {
            console.error('Error al restaurar:', error);
            alert(`Error al restaurar la copia de seguridad: ${error instanceof Error ? error.message : String(error)}`);
        } finally {
             if (e.target) e.target.value = '';
        }
    };
    reader.onerror = () => {
        alert('No se pudo leer el archivo seleccionado.');
         if (e.target) e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Configuración</h2>
          <p className="text-gray-500">Administración general del sistema</p>
        </div>
      </div>

      <div className="flex gap-6 flex-col lg:flex-row">
        <div className="w-full lg:w-64 flex-shrink-0 space-y-2">
          <button
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'users' 
                ? 'bg-gray-100 text-gray-900 shadow-sm border border-gray-200 font-medium' 
                : 'text-gray-500 hover:bg-white hover:text-gray-700'
            }`}
          >
            <Shield className="w-5 h-5" />
            Usuarios y Permisos
          </button>
          <button
            onClick={() => setActiveTab('whatsapp')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'whatsapp' 
                ? 'bg-gray-100 text-gray-900 shadow-sm border border-gray-200 font-medium' 
                : 'text-gray-500 hover:bg-white hover:text-gray-700'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            WhatsApp
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              activeTab === 'backup' 
                ? 'bg-gray-100 text-gray-900 shadow-sm border border-gray-200 font-medium' 
                : 'text-gray-500 hover:bg-white hover:text-gray-700'
            }`}
          >
            <Database className="w-5 h-5" />
            Copia de Seguridad
          </button>
          <button
            disabled
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 cursor-not-allowed opacity-60"
          >
            <Lock className="w-5 h-5" />
            Seguridad (Próximamente)
          </button>
        </div>

        <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 min-h-[500px]">
          {activeTab === 'users' && (
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-800">Gestión de Usuarios</h3>
                <button
                  onClick={() => handleOpenModal()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" /> Nuevo Usuario
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-gray-600">
                  <thead className="bg-gray-50 text-gray-700 font-medium">
                    <tr>
                      <th className="px-6 py-4">Nombre</th>
                      <th className="px-6 py-4">Usuario</th>
                      <th className="px-6 py-4">Rol</th>
                      <th className="px-6 py-4">Estado</th>
                      <th className="px-6 py-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map(user => (
                      <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 font-medium text-gray-900">{user.name}</td>
                        <td className="px-6 py-4 text-gray-500">{user.username}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium border
                            ${user.role === 'Admin' ? 'bg-purple-50 text-purple-700 border-purple-100' : ''}
                            ${user.role === 'Tecnico' ? 'bg-blue-50 text-blue-700 border-blue-100' : ''}
                            ${user.role === 'Ventas' ? 'bg-green-50 text-green-700 border-green-100' : ''}
                          `}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`flex items-center gap-1.5 text-xs font-medium ${user.active ? 'text-green-600' : 'text-red-500'}`}>
                            <span className={`w-2 h-2 rounded-full ${user.active ? 'bg-green-500' : 'bg-red-500'}`}></span>
                            {user.active ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => handleOpenModal(user)} className="text-gray-400 hover:text-indigo-600 p-1"><Edit className="w-4 h-4" /></button>
                            <button onClick={() => {if(window.confirm('¿Eliminar usuario?')) onDeleteUser(user.id);}} className="text-gray-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'whatsapp' && (
            <div className="p-6 space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold text-gray-800">Configuración de WhatsApp</h3>
                <button onClick={handleSaveTemplate} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm shadow-sm transition-colors"><Save className="w-4 h-4" /> Guardar Cambios</button>
              </div>
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex gap-3">
                <Info className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="text-sm text-blue-800">
                  <p className="font-semibold mb-1">Etiquetas dinámicas disponibles:</p>
                  <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 opacity-90">
                    <li><code>{"{{nombre}}"}</code>: Cliente</li><li><code>{"{{orden}}"}</code>: No. Orden</li><li><code>{"{{estado}}"}</code>: Estatus</li><li><code>{"{{servicio}}"}</code>: Tipo</li><li><code>{"{{precio}}"}</code>: Total</li><li><code>{"{{saldo}}"}</code>: Pendiente</li>
                  </ul>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Mensaje de Aviso de Cambio de Estado</label>
                <textarea rows={6} value={tempTemplate} onChange={(e) => setTempTemplate(e.target.value)} className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 outline-none font-mono text-sm" placeholder="Escribe tu mensaje..." />
              </div>
            </div>
          )}

          {activeTab === 'backup' && (
            <div className="p-6 space-y-8">
              <h3 className="text-lg font-bold text-gray-800">Gestión de Copias de Seguridad</h3>
              <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 space-y-4">
                <h4 className="font-bold text-gray-800">Crear una copia de seguridad</h4>
                <p className="text-sm text-gray-500">Guarda todos tus datos (clientes, órdenes, citas, usuarios y configuración) en un único archivo JSON. Guarda este archivo en un lugar seguro.</p>
                <button onClick={handleCreateBackup} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg flex items-center gap-2 text-sm shadow-sm transition-colors"><Download className="w-4 h-4" /> Descargar Copia de Seguridad</button>
              </div>
              <div className="bg-red-50 p-6 rounded-2xl border-2 border-dashed border-red-200 space-y-4">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                  <h4 className="font-bold text-red-800">Restaurar desde una copia de seguridad</h4>
                </div>
                <p className="text-sm text-red-700"><strong>Atención:</strong> Esta acción es irreversible. Al restaurar una copia, se borrarán todos los datos actuales de la aplicación y se reemplazarán con los del archivo.</p>
                <input type="file" id="backup-file" className="hidden" accept=".json" onChange={handleRestoreFromFile} />
                <label htmlFor="backup-file" className="cursor-pointer bg-white border border-red-300 text-red-700 px-5 py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm shadow-sm transition-colors hover:bg-red-100"><Upload className="w-4 h-4" /> Seleccionar archivo (.json)</label>
              </div>
            </div>
          )}

        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-800">{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-full">&times;</button>
            </div>
            <form onSubmit={handleSubmitUser} className="p-6 space-y-4">
              <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Nombre Completo</label><div className="relative"><UserIcon className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" /><input required value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Ej. Juan Admin" /></div></div>
              <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Nombre de Usuario (Login)</label><input required value={formData.username || ''} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="juan.admin" /></div>
              <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Contraseña</label><div className="relative"><Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" /><input required type={showPassword ? "text" : "password"} value={formData.password || ''} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full pl-9 pr-10 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="••••••••" /><button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Rol</label><select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as any})} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 bg-white"><option value="Admin">Administrador</option><option value="Tecnico">Técnico</option><option value="Ventas">Ventas</option></select></div>
                <div className="space-y-1"><label className="text-xs font-medium text-gray-700">Estado</label><div className="flex items-center h-9"><input type="checkbox" checked={formData.active} onChange={e => setFormData({...formData, active: e.target.checked})} className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-gray-300" id="userActive" /><label htmlFor="userActive" className="ml-2 text-sm text-gray-700">Usuario Activo</label></div></div>
              </div>
              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 mt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm">Guardar Usuario</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
