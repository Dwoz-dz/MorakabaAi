import React, { useState, useEffect, useRef } from 'react';
import { NavigationProps, FuelEntry, VehicleType } from '../types';
import { fuelService } from '../services/fuelService';
import { motion, AnimatePresence } from 'motion/react';

const FuelTracking: React.FC<NavigationProps> = ({ onNavigate, userRole, employeeId }) => {
  const [vehicleTypes, setVehicleTypes] = useState<VehicleType[]>([]);
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [newVehicleName, setNewVehicleName] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    vehicle_type_id: '',
    fuel_type: 'بنزين 91' as any,
    quantity: '',
    distance: '',
    odometer: '',
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [vTypes, fEntries] = await Promise.all([
        fuelService.getVehicleTypes(),
        fuelService.getFuelEntries()
      ]);
      setVehicleTypes(vTypes);
      setEntries(fEntries);
    } catch (error) {
      console.error('Error fetching fuel data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddVehicle = async () => {
    if (!newVehicleName) return;
    try {
      await fuelService.addVehicleType(newVehicleName);
      setNewVehicleName('');
      setShowVehicleModal(false);
      const vTypes = await fuelService.getVehicleTypes();
      setVehicleTypes(vTypes);
    } catch (error) {
      console.error('Error adding vehicle type:', error);
    }
  };

  const [lastOdometer, setLastOdometer] = useState(0);

  useEffect(() => {
    if (formData.vehicle_type_id) {
      fetchLastOdometer(formData.vehicle_type_id);
    } else {
      setLastOdometer(0);
    }
  }, [formData.vehicle_type_id]);

  const fetchLastOdometer = async (id: string) => {
    try {
      const odo = await fuelService.getLastOdometer(id);
      setLastOdometer(odo);
    } catch (error) {
      console.error('Error fetching last odometer:', error);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.vehicle_type_id || !formData.quantity || !formData.odometer || !employeeId) return;

    setIsSubmitting(true);
    try {
      let image_url = '';
      if (selectedImage) {
        image_url = await fuelService.uploadReceipt(selectedImage, employeeId);
      }

      const currentOdo = parseFloat(formData.odometer);
      const distance = lastOdometer > 0 ? currentOdo - lastOdometer : 0;

      await fuelService.addFuelEntry({
        employee_id: employeeId,
        vehicle_type_id: formData.vehicle_type_id,
        fuel_type: formData.fuel_type,
        quantity: parseFloat(formData.quantity),
        distance: distance > 0 ? distance : 0,
        odometer: currentOdo,
        image_url
      });

      setFormData({
        vehicle_type_id: '',
        fuel_type: 'بنزين 91',
        quantity: '',
        distance: '',
        odometer: '',
      });
      setSelectedImage(null);
      setImagePreview(null);
      setShowAddModal(false);
      const fEntries = await fuelService.getFuelEntries();
      setEntries(fEntries);
    } catch (error) {
      console.error('Error adding fuel entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalQuantity = entries.reduce((acc, curr) => acc + curr.quantity, 0);
  const totalDistance = entries.reduce((acc, curr) => acc + curr.distance, 0);

  return (
    <div className="bg-bg-light font-arabic text-slate-900 min-h-screen flex flex-col relative overflow-x-hidden pb-32">
      {/* Premium Background Gradients */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] -mr-64 -mt-64 z-0"></div>
      <div className="fixed bottom-0 left-0 w-[500px] h-[500px] bg-accent/5 rounded-full blur-[120px] -ml-64 -mb-64 z-0"></div>

      <header className="p-6 flex items-center justify-between bg-white/70 backdrop-blur-xl border-b border-slate-100 sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <button onClick={() => onNavigate('DASHBOARD')} className="size-10 rounded-xl bg-slate-50 text-slate-400 hover:text-primary transition-colors flex items-center justify-center">
            <span className="material-symbols-outlined">arrow_forward</span>
          </button>
          <div>
            <h1 className="text-xl font-black text-slate-900">تتبع الوقود</h1>
            <p className="text-[10px] font-bold text-primary uppercase tracking-widest">FUEL MANAGEMENT</p>
          </div>
        </div>
        {userRole === 'ADMIN' && (
          <button 
            onClick={() => setShowVehicleModal(true)}
            className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all"
          >
            <span className="material-symbols-outlined">directions_car</span>
          </button>
        )}
      </header>

      <main className="p-6 space-y-8 relative z-10">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-premium"
          >
            <div className="flex items-center gap-2 text-primary mb-3">
              <span className="material-symbols-outlined text-lg">local_gas_station</span>
              <span className="text-[10px] font-black uppercase tracking-widest">إجمالي اللترات</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{totalQuantity.toFixed(1)} <span className="text-xs font-bold text-slate-400">لتر</span></p>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="bg-white p-5 rounded-[2rem] border border-slate-100 shadow-premium"
          >
            <div className="flex items-center gap-2 text-accent mb-3">
              <span className="material-symbols-outlined text-lg">route</span>
              <span className="text-[10px] font-black uppercase tracking-widest">إجمالي المسافة</span>
            </div>
            <p className="text-2xl font-black text-slate-900">{totalDistance.toFixed(0)} <span className="text-xs font-bold text-slate-400">كم</span></p>
          </motion.div>
        </div>

        {/* Entries List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">سجل الاستهلاك</h3>
            <button onClick={fetchInitialData} className="text-[10px] font-black text-primary uppercase tracking-widest">تحديث</button>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-4 opacity-30">
                <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="text-xs font-bold">جاري تحميل البيانات...</p>
              </div>
            ) : entries.length > 0 ? (
              <AnimatePresence mode="popLayout">
                {entries.map((entry, idx) => (
                  <motion.div 
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-premium flex items-center justify-between group hover:border-primary/20 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="size-14 rounded-2xl bg-slate-50 overflow-hidden flex items-center justify-center text-slate-300 relative group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        {entry.image_url ? (
                          <img src={entry.image_url} alt="Receipt" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="material-symbols-outlined text-2xl">receipt_long</span>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900">{entry.vehicle_name || 'مركبة غير معروفة'}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-bold text-slate-400">{new Date(entry.created_at).toLocaleDateString('ar-DZ')}</span>
                          <span className="size-1 bg-slate-200 rounded-full"></span>
                          <span className="text-[10px] font-black text-primary uppercase">{entry.fuel_type}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-black text-slate-900">{entry.quantity} <span className="text-[10px] text-slate-400">لتر</span></p>
                      <p className="text-[10px] font-bold text-slate-400">{entry.distance} كم</p>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="py-20 text-center bg-white rounded-[2.5rem] border border-slate-100 shadow-premium"
              >
                <div className="size-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                  <span className="material-symbols-outlined text-4xl text-slate-200">history</span>
                </div>
                <p className="text-sm font-bold text-slate-400">لا توجد سجلات حالياً</p>
              </motion.div>
            )}
          </div>
        </section>
      </main>

      {/* Floating Action Button */}
      <button 
        onClick={() => setShowAddModal(true)}
        className="fixed bottom-28 left-6 size-16 bg-primary text-white rounded-2xl shadow-lg shadow-primary/20 flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40"
      >
        <span className="material-symbols-outlined text-3xl">add</span>
      </button>

      {/* Add Entry Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-end justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            ></motion.div>
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="w-full max-w-md bg-white rounded-[2.5rem] p-8 z-10 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-black text-slate-900">تسجيل وقود</h2>
                <button onClick={() => setShowAddModal(false)} className="size-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 pr-2">نوع المركبة</label>
                  <select 
                    required
                    value={formData.vehicle_type_id}
                    onChange={(e) => setFormData({ ...formData, vehicle_type_id: e.target.value })}
                    className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary transition-all appearance-none"
                  >
                    <option value="">اختر المركبة</option>
                    {vehicleTypes.map(v => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 pr-2">نوع الوقود</label>
                  <div className="flex gap-2">
                    {['بنزين 91', 'بنزين 95', 'ديزل'].map((type) => (
                      <button 
                        key={type}
                        type="button"
                        onClick={() => setFormData({ ...formData, fuel_type: type as any })}
                        className={`flex-1 h-12 rounded-xl border-2 text-[10px] font-black transition-all ${formData.fuel_type === type ? 'border-primary bg-primary/5 text-primary' : 'border-slate-100 bg-slate-50 text-slate-400'}`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 pr-2">الكمية (لتر)</label>
                    <input 
                      required
                      type="number"
                      step="0.01"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                      placeholder="0.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 pr-2">عداد المسافة الحالي (كم)</label>
                    <input 
                      required
                      type="number"
                      value={formData.odometer}
                      onChange={(e) => setFormData({ ...formData, odometer: e.target.value })}
                      className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                      placeholder="0"
                    />
                    {lastOdometer > 0 && (
                      <p className="text-[10px] font-bold text-primary pr-2">آخر قراءة: {lastOdometer} كم</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 pr-2">صورة القسيمة / الفاتورة</label>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-32 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:border-primary hover:text-primary transition-all cursor-pointer overflow-hidden relative"
                  >
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-3xl mb-2">add_a_photo</span>
                        <span className="text-[10px] font-black uppercase">إرفاق صورة</span>
                      </>
                    )}
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageChange} 
                      className="hidden" 
                      accept="image/*" 
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full h-16 mt-4"
                >
                  {isSubmitting ? (
                    <div className="size-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <span>حفظ السجل</span>
                      <span className="material-symbols-outlined">save</span>
                    </>
                  )}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Vehicle Modal */}
      <AnimatePresence>
        {showVehicleModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowVehicleModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            ></motion.div>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-white rounded-[2.5rem] p-8 z-10 shadow-2xl"
            >
              <h2 className="text-xl font-black text-slate-900 mb-6">إضافة نوع مركبة</h2>
              <div className="space-y-4">
                <input 
                  type="text"
                  value={newVehicleName}
                  onChange={(e) => setNewVehicleName(e.target.value)}
                  className="w-full h-14 rounded-2xl bg-slate-50 border border-slate-100 px-4 text-sm font-bold outline-none focus:border-primary"
                  placeholder="اسم المركبة (مثال: تويوتا هايلوكس)"
                />
                <div className="flex gap-3">
                  <button 
                    onClick={handleAddVehicle}
                    className="flex-1 h-14 bg-primary text-white rounded-2xl font-black text-xs uppercase shadow-premium"
                  >
                    إضافة
                  </button>
                  <button 
                    onClick={() => setShowVehicleModal(false)}
                    className="flex-1 h-14 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FuelTracking;
