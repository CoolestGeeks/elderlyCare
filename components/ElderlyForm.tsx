import React, { useState } from 'react';
import type { ElderlyData, Medication } from '../types';

interface ElderlyFormProps {
  onSubmit: (data: ElderlyData) => void;
}

const ElderlyForm: React.FC<ElderlyFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState<ElderlyData>({
    name: '',
    conditions: '',
    medications: [{ name: '', times: [''] }],
    relativeName: '',
    relativeContact: '',
  });

  const handleGeneralChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleMedicationChange = (index: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const newMedications = formData.medications.map((med, i) =>
      i === index ? { ...med, name: event.target.value } : med
    );
    setFormData(prev => ({ ...prev, medications: newMedications }));
  };

  const handleTimeChange = (medIndex: number, timeIndex: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const newMedications = formData.medications.map((med, i) => {
      if (i === medIndex) {
        const newTimes = med.times.map((time, j) =>
          j === timeIndex ? event.target.value : time
        );
        return { ...med, times: newTimes };
      }
      return med;
    });
    setFormData(prev => ({ ...prev, medications: newMedications }));
  };
  
  const handleAddMedication = () => {
    setFormData(prev => ({
      ...prev,
      medications: [...prev.medications, { name: '', times: [''] }],
    }));
  };

  const handleRemoveMedication = (index: number) => {
    if (formData.medications.length <= 1) return;
    const newMedications = formData.medications.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, medications: newMedications }));
  };
  
  const handleAddTime = (medIndex: number) => {
     const newMedications = formData.medications.map((med, i) => {
        if (i === medIndex) {
            return {...med, times: [...med.times, '']};
        }
        return med;
     });
     setFormData(prev => ({...prev, medications: newMedications}));
  };

  const handleRemoveTime = (medIndex: number, timeIndex: number) => {
    const newMedications = formData.medications.map((med, i) => {
        if (i === medIndex) {
            if (med.times.length > 1) {
                const newTimes = med.times.filter((_, j) => j !== timeIndex);
                return {...med, times: newTimes};
            }
        }
        return med;
    });
    setFormData(prev => ({...prev, medications: newMedications}));
  }


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isMedsValid = formData.medications.length > 0 &&
                        formData.medications.every(med =>
                          med.name.trim() !== '' &&
                          med.times.length > 0 &&
                          med.times.every(time => time.trim() !== '')
                        );

    if (formData.name && formData.relativeName && formData.relativeContact && isMedsValid) {
      onSubmit(formData);
    } else {
      alert('لطفاً تمام فیلدهای ستاره‌دار را پر کنید و حداقل یک دارو با زمان مصرف مشخص وارد نمایید.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-100">
      <div className="w-full max-w-lg p-8 space-y-6 bg-white rounded-xl shadow-lg">
        <div className="text-center">
            <h1 className="text-3xl font-bold text-gray-800">فرم اطلاعات سالمند</h1>
            <p className="mt-2 text-gray-500">اطلاعات زیر برای یادآوری هوشمند داروها استفاده می‌شود.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4 p-4 border rounded-md bg-slate-50">
             <h3 className="font-semibold text-gray-700">اطلاعات شما (مراقب)</h3>
            <div>
              <label htmlFor="relativeName" className="block text-sm font-medium text-gray-700">نام شما <span className="text-red-500">*</span></label>
              <input
                type="text"
                name="relativeName"
                id="relativeName"
                value={formData.relativeName}
                onChange={handleGeneralChange}
                required
                className="mt-1 block w-full px-4 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="نام خود را وارد کنید"
              />
            </div>
            <div>
              <label htmlFor="relativeContact" className="block text-sm font-medium text-gray-700">شماره تماس شما <span className="text-red-500">*</span></label>
              <input
                type="tel"
                name="relativeContact"
                id="relativeContact"
                value={formData.relativeContact}
                onChange={handleGeneralChange}
                required
                className="mt-1 block w-full px-4 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                placeholder="09123456789"
              />
            </div>
          </div>

          <div className="space-y-4 pt-4">
             <h3 className="font-semibold text-gray-700">اطلاعات سالمند</h3>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">نام سالمند <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  name="name"
                  id="name"
                  value={formData.name}
                  onChange={handleGeneralChange}
                  required
                  className="mt-1 block w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                />
              </div>
              <div>
                <label htmlFor="conditions" className="block text-sm font-medium text-gray-700">بیماری‌های خاص (اختیاری)</label>
                <input
                  type="text"
                  name="conditions"
                  id="conditions"
                  value={formData.conditions}
                  onChange={handleGeneralChange}
                  className="mt-1 block w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 text-gray-900"
                  placeholder="مثال: دیابت، فشار خون بالا"
                />
              </div>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <h3 className="font-semibold text-gray-700">داروهای مصرفی <span className="text-red-500">*</span></h3>
            {formData.medications.map((med, medIndex) => (
              <div key={medIndex} className="p-3 border rounded-md space-y-3 bg-slate-50 relative">
                 {formData.medications.length > 1 && (
                    <button type="button" onClick={() => handleRemoveMedication(medIndex)} className="absolute top-2 left-2 text-red-500 hover:text-red-700 text-xs font-bold">
                      ✕
                    </button>
                  )}
                <div>
                  <label className="block text-sm font-medium text-gray-700">نام دارو</label>
                  <input
                    type="text"
                    value={med.name}
                    onChange={(e) => handleMedicationChange(medIndex, e)}
                    placeholder="مثال: متفورمین"
                    required
                    className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">زمان(های) مصرف</label>
                  {med.times.map((time, timeIndex) => (
                    <div key={timeIndex} className="flex items-center gap-2 mt-1">
                      <input
                        type="time"
                        value={time}
                        onChange={(e) => handleTimeChange(medIndex, timeIndex, e)}
                        required
                        className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm text-gray-900"
                      />
                      {med.times.length > 1 && (
                        <button type="button" onClick={() => handleRemoveTime(medIndex, timeIndex)} className="p-1 text-red-500 hover:text-red-700">
                          -
                        </button>
                      )}
                    </div>
                  ))}
                  <button type="button" onClick={() => handleAddTime(medIndex)} className="mt-2 text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                    + افزودن زمان
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={handleAddMedication} className="w-full py-2 text-sm text-indigo-600 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 transition-colors">
              + افزودن داروی جدید
            </button>
          </div>

          <button type="submit" className="w-full py-3 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors duration-200">
            ثبت و شروع دمو
          </button>
        </form>
      </div>
    </div>
  );
};

export default ElderlyForm;