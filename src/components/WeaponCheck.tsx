import React, { useState, useEffect, useRef } from 'react';
import { NavigationProps } from '../types';
import { weaponService, WeaponCheck as WeaponCheckType } from '../services/weaponService';
import SignatureCanvas from 'react-signature-canvas';
import { supabase } from '../lib/supabase';

const WeaponCheck: React.FC<NavigationProps> = ({ onNavigate, userRole, employeeId }) => {
  const [records, setRecords] = useState<WeaponCheckType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState<WeaponCheckType | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  
  const [formData, setFormData] = useState({
    weapon_id: '',
    weapon_type: '',
    status: 'ممتازة',
  });
  
  const [weaponImage, setWeaponImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const sigCanvas = useRef<SignatureCanvas>(null);

  const isAdmin = userRole === 'ADMIN';

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const data = await weaponService.getWeaponChecks();
      setRecords(data);
    } catch (error) {
      console.error('Error fetching weapon records:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  useEffect(() => {
    if (showReviewModal) {
      setAdminNote(showReviewModal.admin_note || '');
    } else {
      setAdminNote('');
    }
  }, [showReviewModal]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setWeaponImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weaponImage) {
      alert('يرجى التقاط صورة للسلاح');
      return;
    }
    if (sigCanvas.current?.isEmpty()) {
      alert('يرجى وضع الإمضاء');
      return;
    }

    try {
      setSubmitting(true);
      
      // 1. Upload Image
      const imageUrl = await weaponService.uploadFile(weaponImage, 'weapon-checks');
      
      // 2. Upload Signature
      const canvas = sigCanvas.current.getCanvas();
      const sigDataUrl = canvas.toDataURL('image/png');
      const sigBlob = await (await fetch(sigDataUrl)).blob();
      const sigFile = new File([sigBlob], 'signature.png', { type: 'image/png' });
      const signatureUrl = await weaponService.uploadFile(sigFile, 'weapon-checks');

      // 3. Submit Record
      await weaponService.addWeaponCheck({
        ...formData,
        employee_id: employeeId || undefined,
        image_url: imageUrl,
        signature_url: signatureUrl,
        check_status: 'PENDING',
        inspector_name: 'موظف ميداني' // Should be real name from auth
      });

      setShowAddModal(false);
      setFormData({ weapon_id: '', weapon_type: '', status: 'ممتازة' });
      setWeaponImage(null);
      setImagePreview(null);
      sigCanvas.current?.clear();
      fetchRecords();
      alert('تم إرسال الفحص بنجاح للمراجعة');
    } catch (error) {
      console.error('Error adding weapon record:', error);
      alert('حدث خطأ أثناء الحفظ. تأكد من إعداد Storage في Supabase (bucket: weapon-checks)');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (status: 'APPROVED' | 'REJECTED') => {
    if (!showReviewModal || submitting) return;
    
    try {
      setSubmitting(true);
      await weaponService.updateWeaponCheckStatus(showReviewModal.id, status, adminNote);
      
      // Success feedback
      setShowReviewModal(null);
      setAdminNote('');
      fetchRecords();
      // We can use a non-blocking toast or state here if needed
    } catch (error) {
      console.error('Error updating status:', error);
      // Log error but don't use blocking alert
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (submitting) return;
    
    try {
      setSubmitting(true);
      await weaponService.deleteWeaponCheck(id);
      setShowReviewModal(null);
      fetchRecords();
    } catch (error) {
      console.error('Error deleting record:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ممتازة': return 'text-emerald-600 bg-emerald-50';
      case 'تحتاج تنظيف': return 'text-amber-600 bg-amber-50';
      case 'صيانة دورية': return 'text-blue-600 bg-blue-50';
      case 'عطل فني': return 'text-red-600 bg-red-50';
      default: return 'text-slate-600 bg-slate-50';
    }
  };

  const getCheckStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-100 text-amber-700';
      case 'APPROVED': return 'bg-emerald-100 text-emerald-700';
      case 'REJECTED': return 'bg-red-100 text-red-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  const getCheckStatusText = (status: string) => {
    switch (status) {
      case 'PENDING': return 'قيد المراجعة';
      case 'APPROVED': return 'مقبول';
      case 'REJECTED': return 'مرفوض';
      default: return status;
    }
  };

  return (
    <div className="bg-background-light font-display text-slate-900 min-h-screen flex flex-col">
      <header className="p-4 flex items-center gap-4 bg-white border-b border-slate-100 sticky top-0 z-50">
        <button onClick={() => onNavigate('DASHBOARD')} className="p-2 rounded-lg bg-primary/5 text-primary">
          <span className="material-symbols-outlined">arrow_forward</span>
        </button>
        <div>
          <h1 className="text-xl font-black text-slate-900">فحص الأسلحة</h1>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">إدارة العتاد والذخيرة</p>
        </div>
      </header>

      <main className="p-4 space-y-6 pb-32">
        <section className="bg-primary rounded-3xl p-6 shadow-youth relative overflow-hidden">
          <div className="absolute top-[-20px] left-[-20px] size-40 bg-white/10 rounded-full blur-3xl"></div>
          <div className="relative z-10">
            <p className="text-white/70 text-[10px] font-black uppercase tracking-widest mb-1">إجمالي القطع المسجلة</p>
            <h2 className="text-4xl font-black text-white mb-6">{records.length} <span className="text-sm font-bold text-white/50 uppercase tracking-widest">قطعة</span></h2>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <p className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-1">جاهزة</p>
                <p className="text-xl font-black text-white">{records.filter(r => r.status === 'ممتازة').length}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
                <p className="text-[10px] font-black text-white/60 uppercase tracking-widest mb-1">صيانة</p>
                <p className="text-xl font-black text-white">{records.filter(r => r.status !== 'ممتازة').length}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-between px-1">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">قائمة الجرد الحالية</h3>
          <button className="flex items-center gap-1 text-[10px] font-black text-primary uppercase tracking-widest">
            <span className="material-symbols-outlined text-sm">filter_list</span> تصفية
          </button>
        </div>

        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : records.length > 0 ? (
            records.map((record) => (
              <div 
                key={record.id} 
                onClick={() => isAdmin && setShowReviewModal(record)} 
                className={isAdmin ? "cursor-pointer" : "cursor-default"}
              >
                <WeaponItem 
                  id={record.weapon_id}
                  type={record.weapon_type}
                  status={record.status}
                  lastCheck={new Date(record.created_at!).toLocaleDateString('ar-EG')}
                  statusColor={getStatusColor(record.status)}
                  checkStatus={record.check_status}
                  checkStatusBadge={getCheckStatusBadge(record.check_status)}
                  checkStatusText={getCheckStatusText(record.check_status)}
                  adminNote={record.admin_note}
                  isAdmin={isAdmin}
                  onDelete={(e) => {
                    e.stopPropagation();
                    handleDelete(record.id);
                  }}
                />
              </div>
            ))
          ) : (
            <div className="text-center p-12 bg-white rounded-3xl border border-dashed border-slate-200">
              <span className="material-symbols-outlined text-4xl text-slate-200 mb-2">inventory_2</span>
              <p className="text-slate-400 font-bold text-xs">لا توجد سجلات حالياً</p>
            </div>
          )}
        </div>
      </main>

      {!isAdmin && (
        <footer className="fixed bottom-4 left-4 right-4 p-4 bg-white/80 backdrop-blur-md rounded-2xl border border-slate-100 shadow-glass z-50 flex gap-3">
          <button className="flex-1 h-14 bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-youth flex items-center justify-center gap-2">
            <span className="material-symbols-outlined text-sm">qr_code_scanner</span> مسح QR
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex-1 h-14 bg-primary text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-youth flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-sm">add_circle</span> إضافة فحص
          </button>
        </footer>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-t-[40px] sm:rounded-[40px] p-8 shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-black text-slate-900">إضافة فحص جديد</h2>
              <button onClick={() => setShowAddModal(false)} className="size-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">رقم القطعة (Serial)</label>
                <input 
                  required
                  value={formData.weapon_id}
                  onChange={e => setFormData({...formData, weapon_id: e.target.value})}
                  className="w-full h-14 bg-slate-50 rounded-2xl px-6 font-bold text-slate-900 border-none focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="W-2024-XXX"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">نوع السلاح</label>
                <input 
                  required
                  value={formData.weapon_type}
                  onChange={e => setFormData({...formData, weapon_type: e.target.value})}
                  className="w-full h-14 bg-slate-50 rounded-2xl px-6 font-bold text-slate-900 border-none focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="مثال: مسدس 9 ملم"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">الحالة الفنية</label>
                <select 
                  value={formData.status}
                  onChange={e => setFormData({...formData, status: e.target.value})}
                  className="w-full h-14 bg-slate-50 rounded-2xl px-6 font-bold text-slate-900 border-none focus:ring-2 focus:ring-primary/20 appearance-none transition-all"
                >
                  <option value="ممتازة">ممتازة</option>
                  <option value="تحتاج تنظيف">تحتاج تنظيف</option>
                  <option value="صيانة دورية">صيانة دورية</option>
                  <option value="عطل فني">عطل فني</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">صورة السلاح</label>
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleImageChange}
                    className="hidden" 
                    id="weapon-photo"
                  />
                  <label 
                    htmlFor="weapon-photo"
                    className="w-full h-32 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-slate-100 transition-all overflow-hidden"
                  >
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-slate-300 text-3xl">add_a_photo</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">التقط صورة</span>
                      </>
                    )}
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">الإمضاء الرقمي</label>
                <div className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                  <SignatureCanvas 
                    ref={sigCanvas}
                    penColor="black"
                    canvasProps={{className: "w-full h-32 cursor-crosshair"}}
                  />
                </div>
                <button 
                  type="button"
                  onClick={() => sigCanvas.current?.clear()}
                  className="text-[9px] font-black text-red-500 uppercase tracking-widest px-2"
                >
                  مسح الإمضاء
                </button>
              </div>

              <button 
                disabled={submitting}
                className="w-full h-16 bg-primary text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-youth flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? 'جاري الحفظ...' : 'تأكيد التسجيل'}
              </button>
            </form>
          </div>
        </div>
      )}

  {/* Review Modal for Admin Only */}
  {showReviewModal && isAdmin && (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-[40px] p-8 shadow-2xl animate-in zoom-in duration-300 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black text-slate-900">مراجعة الفحص</h2>
              <button onClick={() => setShowReviewModal(null)} className="size-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-6">
              <div className="aspect-video rounded-2xl bg-slate-100 overflow-hidden border border-slate-200">
                {showReviewModal.image_url ? (
                  <img src={showReviewModal.image_url} alt="Weapon" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">لا توجد صورة</div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">نوع السلاح</p>
                  <p className="text-sm font-bold text-slate-900">{showReviewModal.weapon_type}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">رقم القطعة</p>
                  <p className="text-sm font-bold text-slate-900">{showReviewModal.weapon_id}</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">الحالة الفنية المصرح بها</p>
                <p className="text-sm font-bold text-slate-900">{showReviewModal.status}</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">إمضاء الموظف</p>
                {showReviewModal.signature_url && (
                  <img src={showReviewModal.signature_url} alt="Signature" className="h-20 object-contain mx-auto" />
                )}
              </div>

              {showReviewModal.check_status === 'PENDING' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">ملاحظات المسؤول (في حال الرفض)</label>
                    <textarea 
                      value={adminNote}
                      onChange={e => setAdminNote(e.target.value)}
                      className="w-full h-24 bg-slate-50 rounded-2xl p-4 font-bold text-slate-900 border-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                      placeholder="اكتب سبب الرفض هنا..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => handleReview('REJECTED')}
                      disabled={submitting}
                      className="h-14 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest border border-red-100 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-sm">cancel</span> {submitting ? 'جاري الرفض...' : 'رفض'}
                    </button>
                    <button 
                      onClick={() => handleReview('APPROVED')}
                      disabled={submitting}
                      className="h-14 bg-emerald-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-200 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span className="material-symbols-outlined text-sm">check_circle</span> {submitting ? 'جاري القبول...' : 'قبول'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className={`p-4 rounded-2xl text-center ${getCheckStatusBadge(showReviewModal.check_status)}`}>
                  <p className="text-xs font-black uppercase tracking-widest">{getCheckStatusText(showReviewModal.check_status)}</p>
                  {showReviewModal.admin_note && (
                    <p className="text-[10px] font-bold mt-1 opacity-80">ملاحظة: {showReviewModal.admin_note}</p>
                  )}
                </div>
              )}

              {isAdmin && (
                <div className="pt-4 border-t border-slate-100">
                  <button 
                    onClick={() => handleDelete(showReviewModal.id)}
                    disabled={submitting}
                    className="w-full h-12 bg-red-50 text-red-500 rounded-xl font-black text-[10px] uppercase tracking-widest border border-red-100 flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">delete_forever</span> حذف هذا السجل نهائياً
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const WeaponItem: React.FC<{ 
  id: string; 
  type: string; 
  status: string; 
  lastCheck: string; 
  statusColor?: string;
  checkStatus: string;
  checkStatusBadge: string;
  checkStatusText: string;
  adminNote?: string;
  isAdmin?: boolean;
  onDelete?: (e: React.MouseEvent) => void;
}> = ({ id, type, status, lastCheck, statusColor = 'text-emerald-600 bg-emerald-50', checkStatus, checkStatusBadge, checkStatusText, adminNote, isAdmin, onDelete }) => (
  <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-youth flex items-center gap-4 hover:border-primary/20 transition-all group relative">
    <div className="size-12 bg-slate-50 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
      <span className="material-symbols-outlined text-2xl">military_tech</span>
    </div>
    <div className="flex-1">
      <div className="flex justify-between items-start">
        <h4 className="font-black text-slate-900 text-sm">{type}</h4>
        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider ${checkStatusBadge}`}>{checkStatusText}</span>
      </div>
      
      {adminNote && checkStatus === 'REJECTED' && (
        <p className="text-[10px] font-bold text-red-500 mt-1 bg-red-50 p-1 rounded-lg border border-red-100">
          <span className="material-symbols-outlined text-[10px] align-middle mr-1">info</span>
          سبب الرفض: {adminNote}
        </p>
      )}

      <div className="flex items-center gap-2 mt-1">
        <span className={`text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wider ${statusColor}`}>{status}</span>
        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">التاريخ: {lastCheck}</span>
      </div>
    </div>
    <div className="flex flex-col items-end gap-2">
      <div className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{id}</div>
      {isAdmin && onDelete && (
        <button 
          onClick={onDelete}
          className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
          title="حذف السجل"
        >
          <span className="material-symbols-outlined text-sm">delete</span>
        </button>
      )}
    </div>
  </div>
);

export default WeaponCheck;
