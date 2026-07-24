
import React, { useState, useRef } from 'react';
import { Client } from '../types';
import { Plus, Search, MapPin, Phone, Mail, User, Upload, FileDown, X, AlertCircle, FileSpreadsheet, Edit, Download, CheckCircle, ArrowRight } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ClientManagerProps {
  clients: Client[];
  onAddClient: (client: Client) => void;
  onUpdateClient: (client: Client) => void;
  onDeleteClient: (id: string) => void;
}

export const ClientManager: React.FC<ClientManagerProps> = ({ clients, onAddClient, onUpdateClient, onDeleteClient }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<Partial<Client>>({});
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // Import process state
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewClients, setPreviewClients] = useState<Client[] | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone.includes(searchTerm)
  );

  const handleOpenEditModal = (client: Client) => {
    setEditingClient(client);
    setFormData(client);
    setIsModalOpen(true);
  };

  const handleOpenAddModal = () => {
    setEditingClient(null);
    setFormData({});
    setIsModalOpen(true);
  };

  const downloadTemplate = () => {
    const headers = [["Nombre", "Empresa", "Direccion", "Ciudad", "Telefono", "Email"]];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(headers);
    XLSX.utils.book_append_sheet(wb, ws, "Plantilla Clientes");
    XLSX.writeFile(wb, "plantilla_importacion_clientes.xlsx");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.phone) {
      if (editingClient) {
        onUpdateClient({
          ...editingClient,
          name: formData.name,
          company: formData.company || '',
          phone: formData.phone,
          email: formData.email || '',
          address: formData.address || '',
          city: formData.city || '',
        });
      } else {
        const newClient: Client = {
          id: crypto.randomUUID(),
          name: formData.name,
          company: formData.company || '',
          phone: formData.phone,
          email: formData.email || '',
          address: formData.address || '',
          city: formData.city || '',
        };
        onAddClient(newClient);
      }
      setFormData({});
      setEditingClient(null);
      setIsModalOpen(false);
    }
  };

  const parseCSVLine = (text: string): string[] => {
    const result = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuote = !inQuote;
      } else if (char === ',' && !inQuote) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  const mapClientData = (values: any[], idx: any): Client => {
    const getVal = (index: number) => {
      const val = values[index];
      if (val === undefined || val === null) return '';
      return String(val).replace(/^"|"$/g, '').trim();
    };

    return {
      id: crypto.randomUUID(),
      name: getVal(idx.nombre) || getVal(0),
      company: getVal(idx.empresa),
      phone: getVal(idx.movil) || getVal(idx.telefono),
      email: getVal(idx.email),
      address: getVal(idx.direccion),
      city: getVal(idx.ciudad),
    };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setPreviewClients(null);

    try {
      const clientsToImport: Client[] = [];
      const fileName = file.name.toLowerCase();
      const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls');

      let headers: string[];
      let dataRows: any[][];

      if (isExcel) {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (jsonData.length < 2) throw new Error("Archivo Excel vacío o sin datos en la primera hoja.");
        headers = jsonData[0].map(h => String(h));
        dataRows = jsonData.slice(1);
      } else { // CSV
        const content = await file.text();
        const lines = content.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length < 2) throw new Error("Archivo CSV vacío o sin datos.");
        headers = parseCSVLine(lines[0]);
        dataRows = lines.slice(1).map(l => parseCSVLine(l));
      }

      const upperHeaders = headers.map(h => h.toUpperCase());
      const idx = {
        nombre: upperHeaders.findIndex(h => h.includes('NOMBRE') && !h.includes('NOMBREF')),
        empresa: upperHeaders.findIndex(h => h.includes('NOMBREF') || h.includes('EMPRESA')),
        direccion: upperHeaders.findIndex(h => h.includes('DIRECCION') || h.includes('CALLE')),
        ciudad: upperHeaders.findIndex(h => h.includes('CIUDAD') || h.includes('POBLACION')),
        telefono: upperHeaders.findIndex(h => h.includes('TELEFONO')),
        movil: upperHeaders.findIndex(h => h.includes('MOVIL') || h.includes('CELULAR')),
        email: upperHeaders.findIndex(h => h.includes('CORREO') || h.includes('EMAIL') || h.includes('CORREOE'))
      };

      for (const row of dataRows) {
        const nameIndex = idx.nombre !== -1 ? idx.nombre : 0;
        if (row.length > nameIndex && row[nameIndex] && String(row[nameIndex]).trim()) {
          const client = mapClientData(row, idx);
          if (client.name.toUpperCase() !== 'NOMBRE') {
            clientsToImport.push(client);
          }
        }
      }

      if (clientsToImport.length === 0) {
        throw new Error("No se encontraron clientes válidos para importar en el archivo.");
      }

      setPreviewClients(clientsToImport);

    } catch (error) {
      console.error("Error processing file:", error);
      alert(`Error al procesar el archivo: ${error instanceof Error ? error.message : "Asegúrese de que el formato es correcto."}`);
      setPreviewClients(null);
    } finally {
      setIsProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = () => {
    if (!previewClients) return;
    previewClients.forEach(client => onAddClient(client));
    alert(`¡Éxito! Se han importado ${previewClients.length} nuevos clientes.`);
    handleCloseImportModal();
  };

  const handleCancelPreview = () => {
    setPreviewClients(null);
  };

  const handleCloseImportModal = () => {
    setIsImportModalOpen(false);
    setTimeout(() => {
      setPreviewClients(null);
    }, 300);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 tracking-tight">Clientes</h2>
          <p className="text-gray-500 font-medium">Gestión de tu base de datos de contactos</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm hover:bg-gray-50 transition-all font-bold text-sm"
          >
            <Upload className="w-4 h-4" /> Importar BD (Excel/CSV)
          </button>
          <button
            onClick={handleOpenAddModal}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl flex items-center gap-2 shadow-lg shadow-blue-100 transition-all font-bold text-sm"
          >
            <Plus className="w-4 h-4" /> Nuevo Cliente
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50/50">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Buscar por nombre, empresa o teléfono..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white font-medium shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50/80 text-gray-500 font-bold uppercase tracking-widest text-[10px]">
              <tr>
                <th className="px-6 py-4">Cliente / Entidad</th>
                <th className="px-6 py-4">Ubicación</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredClients.map(client => (
                <tr key={client.id} className="hover:bg-blue-50/30 transition-colors group cursor-pointer" onClick={() => handleOpenEditModal(client)}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-black text-xs border border-slate-200">
                        {client.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-gray-900 leading-tight">{client.name}</div>
                        {client.company && client.company !== client.name && (
                          <div className="text-[10px] font-bold text-blue-500 uppercase tracking-tight mt-0.5">{client.company}</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                      <MapPin className="w-3 h-3 text-blue-300 shrink-0" />
                      <span className="truncate max-w-[200px]" title={`${client.address}, ${client.city}`}>
                        {client.city} {client.address && `- ${client.address}`}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleOpenEditModal(client)}
                        className="text-gray-400 hover:text-blue-600 p-2 hover:bg-blue-50 rounded-lg transition-all"
                        title="Editar cliente"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteClient(client.id)}
                        className="text-gray-400 hover:text-red-600 p-2 hover:bg-red-50 rounded-lg transition-all"
                        title="Eliminar cliente"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-gray-400 italic font-medium">
                    No se encontraron clientes que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Importación Mejorado */}
      {isImportModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-white/20 transform animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 px-6 py-5 flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-xl">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-lg tracking-tight leading-none">Importar Clientes</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1.5">Soporta Excel (.xlsx, .xls) y CSV</p>
                </div>
              </div>
              <button onClick={handleCloseImportModal} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            {!previewClients ? (
              <div className="p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <p className="font-black text-slate-800">1. Prepara tu archivo</p>
                    <p className="text-slate-500 text-xs mt-0.5 font-medium">Usa nuestra plantilla oficial para evitar errores</p>
                  </div>
                  <button
                    onClick={downloadTemplate}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-black hover:bg-blue-100 transition-colors border border-blue-200"
                  >
                    <Download className="w-3.5 h-3.5" /> Descargar Plantilla
                  </button>
                </div>
                <div
                  onClick={() => !isProcessing && fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center gap-4 transition-all cursor-pointer group ${isProcessing ? 'bg-gray-50 border-gray-200 cursor-wait' : 'border-slate-200 hover:border-blue-400 hover:bg-blue-50/50'
                    }`}
                >
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${isProcessing ? 'bg-gray-200 animate-pulse' : 'bg-slate-100 group-hover:scale-110 group-hover:bg-blue-100'
                    }`}>
                    {isProcessing ? (
                      <Upload className="w-8 h-8 text-blue-600 animate-bounce" />
                    ) : (
                      <FileSpreadsheet className="w-8 h-8 text-slate-400 group-hover:text-blue-600" />
                    )}
                  </div>
                  <div className="text-center">
                    <p className="font-black text-slate-800">
                      {isProcessing ? 'Procesando archivo...' : '2. Sube tu archivo aquí'}
                    </p>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Arrastra o haz clic</p>
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".csv, .xlsx, .xls"
                    disabled={isProcessing}
                  />
                </div>
                <button
                  onClick={handleCloseImportModal}
                  className="w-full py-4 text-slate-400 font-bold text-sm hover:text-slate-600 transition-colors"
                >
                  Cancelar y cerrar
                </button>
              </div>
            ) : (
              <div className="p-8 space-y-6 animate-in fade-in duration-300">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full mx-auto flex items-center justify-center border-4 border-blue-50">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h4 className="font-black text-slate-800 text-lg mt-4">Previsualización de Datos</h4>
                  <p className="text-sm text-slate-500">
                    Se han encontrado <span className="font-bold text-blue-600">{previewClients.length}</span> clientes para importar.
                  </p>
                </div>

                <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-2xl bg-slate-50/50">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-100 z-10">
                      <tr>
                        <th className="px-4 py-2 font-black text-slate-500 uppercase tracking-wider">Nombre</th>
                        <th className="px-4 py-2 font-black text-slate-500 uppercase tracking-wider">Empresa</th>
                        <th className="px-4 py-2 font-black text-slate-500 uppercase tracking-wider">Teléfono</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewClients.slice(0, 10).map((client, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2 font-bold text-slate-700">{client.name}</td>
                          <td className="px-4 py-2 text-slate-500">{client.company || '-'}</td>
                          <td className="px-4 py-2 text-slate-500">{client.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {previewClients.length > 10 && (
                    <p className="text-center text-[10px] p-2 bg-slate-100 font-bold text-slate-400">
                      ... y {previewClients.length - 10} más registros.
                    </p>
                  )}
                </div>

                <div className="pt-6 mt-6 border-t border-slate-100 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleCancelPreview}
                    className="px-6 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100 rounded-xl transition-colors"
                  >
                    Cambiar Archivo
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmImport}
                    className="px-8 py-3 bg-blue-600 text-white rounded-2xl text-sm font-black shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all flex items-center gap-2"
                  >
                    Confirmar e Importar <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Nuevo / Editar Cliente */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/20 transform animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 px-6 py-5 flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-xl">
                  {editingClient ? <Edit className="w-5 h-5" /> : <User className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-black text-lg tracking-tight leading-none">{editingClient ? 'Editar Cliente' : 'Nuevo Cliente'}</h3>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1.5">{editingClient ? 'Actualizar Información' : 'Registro Manual'}</p>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Nombre Completo *</label>
                  <input required className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium shadow-sm" value={formData.name || ''} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Empresa</label>
                  <input className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium shadow-sm" value={formData.company || ''} onChange={e => setFormData({ ...formData, company: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Teléfono *</label>
                  <input required className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold shadow-sm" value={formData.phone || ''} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Email</label>
                  <input type="email" className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium shadow-sm" value={formData.email || ''} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Ciudad</label>
                  <input className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium shadow-sm" value={formData.city || ''} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Dirección</label>
                  <input className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium shadow-sm" value={formData.address || ''} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                </div>
              </div>
              <div className="pt-6 flex flex-col sm:flex-row justify-end gap-3 border-t border-slate-50">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 text-sm font-bold text-slate-400">Cancelar</button>
                <button type="submit" className="px-8 py-3 bg-blue-600 text-white rounded-2xl text-sm font-black shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all">
                  {editingClient ? 'Guardar Cambios' : 'Registrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
