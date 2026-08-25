import React, { useState, useEffect } from 'react';
import SlotGrid from './components/SlotGrid';
import EntryForm from './components/EntryForm';
import ExitForm from './components/ExitForm';
import ActivityLog from './components/ActivityLog';
import { getAvailability, getSlotDetails, getAuditLogs } from './services/api';

function App() {
  const [availability, setAvailability] = useState(null);
  const [slotDetails, setSlotDetails] = useState(null);
  const [activityLogs, setActivityLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [availData, slotsData, logsData] = await Promise.all([
        getAvailability(),
        getSlotDetails(),
        getAuditLogs(20)
      ]);
      
      setAvailability(availData.availability);
      setSlotDetails(slotsData.slots);
      setActivityLogs(logsData.logs);
      setError(null);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to connect to the server. Please check if the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll for updates every 5 seconds
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleEntrySuccess = () => {
    fetchData();
  };

  const handleExitSuccess = () => {
    fetchData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading parking system...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md">
          <h2 className="text-xl font-bold text-red-600 mb-4">Connection Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchData}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-800">Parking Lot Management System</h1>
          <p className="text-gray-600 mt-1">Real-time parking slot monitoring and management</p>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 mt-6">
        <div className="flex space-x-4 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'dashboard'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('entry')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'entry'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Vehicle Entry
          </button>
          <button
            onClick={() => setActiveTab('exit')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'exit'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Vehicle Exit
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`px-4 py-2 font-medium transition ${
              activeTab === 'activity'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Activity Log
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {activeTab === 'dashboard' && (
          <div>
            {/* Availability Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {availability && (
                <>
                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">Bike Slots</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-blue-600">
                        {availability.BIKE.available}
                      </span>
                      <span className="text-gray-600">
                        / {availability.BIKE.available + availability.BIKE.occupied}
                      </span>
                    </div>
                    <div className="mt-4 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{
                          width: `${(availability.BIKE.available / (availability.BIKE.available + availability.BIKE.occupied)) * 100}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">Car Slots</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-green-600">
                        {availability.CAR.available}
                      </span>
                      <span className="text-gray-600">
                        / {availability.CAR.available + availability.CAR.occupied}
                      </span>
                    </div>
                    <div className="mt-4 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{
                          width: `${(availability.CAR.available / (availability.CAR.available + availability.CAR.occupied)) * 100}%`
                        }}
                      ></div>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg shadow-md p-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-2">Truck Slots</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-3xl font-bold text-orange-600">
                        {availability.TRUCK.available}
                      </span>
                      <span className="text-gray-600">
                        / {availability.TRUCK.available + availability.TRUCK.occupied}
                      </span>
                    </div>
                    <div className="mt-4 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-orange-600 h-2 rounded-full transition-all"
                        style={{
                          width: `${(availability.TRUCK.available / (availability.TRUCK.available + availability.TRUCK.occupied)) * 100}%`
                        }}
                      ></div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Slot Grid */}
            {slotDetails && <SlotGrid slots={slotDetails} />}
          </div>
        )}

        {activeTab === 'entry' && (
          <EntryForm onSuccess={handleEntrySuccess} availability={availability} />
        )}

        {activeTab === 'exit' && (
          <ExitForm onSuccess={handleExitSuccess} />
        )}

        {activeTab === 'activity' && (
          <ActivityLog logs={activityLogs} onRefresh={fetchData} />
        )}
      </main>
    </div>
  );
}

export default App;
