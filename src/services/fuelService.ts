import { supabase } from '../lib/supabase';
import { activityService } from './activityService';
import { FuelEntry, VehicleType } from '../types';

export const fuelService = {
  async addVehicleType(name: string) {
    const { data, error } = await supabase
      .from('vehicle_types')
      .insert([{ name }])
      .select()
      .single();
    
    if (error) throw error;
    return data as VehicleType;
  },

  async getVehicleTypes() {
    const { data, error } = await supabase
      .from('vehicle_types')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data as VehicleType[];
  },

  async addFuelEntry(entry: Omit<FuelEntry, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('fuel_entries')
      .insert([entry])
      .select()
      .single();
    
    if (error) throw error;

    await activityService.logActivity({
      title: 'تسجيل وقود جديد',
      description: `تم تسجيل استهلاك ${entry.quantity} لتر لمسافة ${entry.distance} كم`,
      type: 'FUEL',
      icon: 'local_gas_station',
      icon_color: 'bg-orange-500'
    });

    return data as FuelEntry;
  },

  async getFuelEntries() {
    const { data, error } = await supabase
      .from('fuel_entries')
      .select(`
        *,
        vehicle_types (name)
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    return data.map(item => ({
      ...item,
      vehicle_name: item.vehicle_types?.name
    })) as FuelEntry[];
  },

  async uploadReceipt(file: File, userId: string) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}_${Date.now()}.${fileExt}`;
    const filePath = `receipts/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('fuel-receipts')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('fuel-receipts')
      .getPublicUrl(filePath);

    return publicUrl;
  },

  async getLastOdometer(vehicleTypeId: string) {
    const { data, error } = await supabase
      .from('fuel_entries')
      .select('odometer')
      .eq('vehicle_type_id', vehicleTypeId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "no rows returned"
    return data?.odometer || 0;
  }
};
