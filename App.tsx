
import React, { useState } from 'react';
import ElderlyForm from './components/ElderlyForm';
import Reminder from './components/Reminder';
import type { ElderlyData } from './types';

function App() {
  const [elderlyData, setElderlyData] = useState<ElderlyData | null>(null);

  const handleFormSubmit = (data: ElderlyData) => {
    setElderlyData(data);
  };

  const handleReset = () => {
    setElderlyData(null);
  };

  return (
    <main className="min-h-screen">
      {!elderlyData ? (
        <ElderlyForm onSubmit={handleFormSubmit} />
      ) : (
        <Reminder data={elderlyData} onReset={handleReset} />
      )}
    </main>
  );
}

export default App;
