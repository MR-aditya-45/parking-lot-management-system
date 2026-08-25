import React, { useState } from 'react';
import { enterParking } from '../services/api';

const EntryForm = ({ onSuccess, availability }) => {
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('CAR');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);
    setLoading(true);

    try {
      const result = await enterParking(vehicleNumber.toUpperCase(), vehicleType);
      
      if (result.success) {
        setSuccess(result.ticket);
        setShowModal(true);
        setVehicleNumber('');
        onSuccess();
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Failed to process entry. Please try again.');
      console.error('Entry error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getAvailabilityStatus = (type) => {
    if (!availability) return { available: true, count: 0 };
    const data = availability[type];
    return {
      available: data.available > 0,
      count: data.available
    };
  };

  const bikeStatus = getAvailabilityStatus('BIKE');
  const carStatus = getAvailabilityStatus('CAR');
  const truckStatus = getAvailabilityStatus('TRUCK');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Vehicle Entry</h2>
        
        {/* Availability Status */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <h3 className="font-semibold text-gray-700 mb-3">Current Availability:</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className={`text-center p-3 rounded ${bikeStatus.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <div className="font-bold">Bike</div>
              <div className="text-sm">{bikeStatus.available ? `${bikeStatus.count} available` : 'Full'}</div>
            </div>
            <div className={`text-center p-3 rounded ${carStatus.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <div className="font-bold">Car</div>
              <div className="text-sm">{carStatus.available ? `${carStatus.count} available` : 'Full'}</div>
            </div>
            <div className={`text-center p-3 rounded ${truckStatus.available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              <div className="font-bold">Truck</div>
              <div className="text-sm">{truckStatus.available ? `${truckStatus.count} available` : 'Full'}</div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Vehicle Number
            </label>
            <input
              type="text"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
              placeholder="e.g., MH-01-AB-1234"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={loading}
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">
              Vehicle Type
            </label>
            <div className="grid grid-cols-3 gap-4">
              <label className={`cursor-pointer ${vehicleType === 'BIKE' ? 'ring-2 ring-blue-500' : ''}`}>
                <input
                  type="radio"
                  value="BIKE"
                  checked={vehicleType === 'BIKE'}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="sr-only"
                  disabled={loading || !bikeStatus.available}
                />
                <div className={`p-4 rounded-lg border-2 text-center transition ${
                  vehicleType === 'BIKE' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                } ${!bikeStatus.available ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <div className="font-semibold">Bike</div>
                  <div className="text-sm text-gray-600">2 Wheeler</div>
                </div>
              </label>

              <label className={`cursor-pointer ${vehicleType === 'CAR' ? 'ring-2 ring-blue-500' : ''}`}>
                <input
                  type="radio"
                  value="CAR"
                  checked={vehicleType === 'CAR'}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="sr-only"
                  disabled={loading || !carStatus.available}
                />
                <div className={`p-4 rounded-lg border-2 text-center transition ${
                  vehicleType === 'CAR' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                } ${!carStatus.available ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <div className="font-semibold">Car</div>
                  <div className="text-sm text-gray-600">4 Wheeler</div>
                </div>
              </label>

              <label className={`cursor-pointer ${vehicleType === 'TRUCK' ? 'ring-2 ring-blue-500' : ''}`}>
                <input
                  type="radio"
                  value="TRUCK"
                  checked={vehicleType === 'TRUCK'}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="sr-only"
                  disabled={loading || !truckStatus.available}
                />
                <div className={`p-4 rounded-lg border-2 text-center transition ${
                  vehicleType === 'TRUCK' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                } ${!truckStatus.available ? 'opacity-50 cursor-not-allowed' : ''}`}>
                  <div className="font-semibold">Truck</div>
                  <div className="text-sm text-gray-600">Heavy Vehicle</div>
                </div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !getAvailabilityStatus(vehicleType).available}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Generate Ticket'}
          </button>
        </form>
      </div>

      {/* Ticket Modal */}
      {showModal && success && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="text-green-600 text-5xl mb-4">✓</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Entry Successful!</h3>
              <p className="text-gray-600 mb-6">Your vehicle has been parked successfully</p>
              
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ticket Number:</span>
                    <span className="font-semibold">{success.ticketNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle Number:</span>
                    <span className="font-semibold">{success.vehicleNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle Type:</span>
                    <span className="font-semibold">{success.vehicleType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Slot Number:</span>
                    <span className="font-semibold">{success.slotNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Entry Time:</span>
                    <span className="font-semibold">{new Date(success.entryTime).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="bg-blue-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-blue-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntryForm;
