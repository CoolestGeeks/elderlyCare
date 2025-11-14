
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
        // FIX: Per coding guidelines, the API key must be sourced exclusively from `process.env.API_KEY`.
        // The UI for handling a missing key has been removed, assuming the key is always available.
        <Reminder data={elderlyData} onReset={handleReset} apiKey={process.env.API_KEY!} />
      )}
    </main>
  );
}

export default App;
