import React, { useState } from 'react';
import { exitParking } from '../services/api';

const ExitForm = ({ onSuccess }) => {
  const [identifier, setIdentifier] = useState('');
  const [identifierType, setIdentifierType] = useState('ticketId');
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
      const result = await exitParking(identifier.toUpperCase(), identifierType);
      
      if (result.success) {
        setSuccess(result.billing);
        setShowModal(true);
        setIdentifier('');
        onSuccess();
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Failed to process exit. Please try again.');
      console.error('Exit error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Vehicle Exit</h2>
        
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">
              Search By
            </label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="radio"
                  value="ticketId"
                  checked={identifierType === 'ticketId'}
                  onChange={(e) => setIdentifierType(e.target.value)}
                  className="mr-2"
                  disabled={loading}
                />
                <span>Ticket ID</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  value="vehicleNumber"
                  checked={identifierType === 'vehicleNumber'}
                  onChange={(e) => setIdentifierType(e.target.value)}
                  className="mr-2"
                  disabled={loading}
                />
                <span>Vehicle Number</span>
              </label>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-gray-700 font-medium mb-2">
              {identifierType === 'ticketId' ? 'Ticket ID' : 'Vehicle Number'}
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
              placeholder={identifierType === 'ticketId' ? 'e.g., TKT-ABC123-XYZ456' : 'e.g., MH-01-AB-1234'}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : 'Calculate Fare & Exit'}
          </button>
        </form>
      </div>

      {/* Billing Modal */}
      {showModal && success && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full mx-4">
            <div className="text-center">
              <div className="text-green-600 text-5xl mb-4">✓</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Exit Successful!</h3>
              <p className="text-gray-600 mb-6">Thank you for using our parking service</p>
              
              <div className="bg-gray-50 rounded-lg p-6 mb-6">
                <div className="space-y-3 text-left">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Ticket Number:</span>
                    <span className="font-semibold">{success.ticketNumber}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Vehicle Number:</span>
                    <span className="font-semibold">{success.vehicleNumber}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Vehicle Type:</span>
                    <span className="font-semibold">{success.vehicleType}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Slot Number:</span>
                    <span className="font-semibold">{success.slotNumber}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Entry Time:</span>
                    <span className="font-semibold">{new Date(success.entryTime).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Exit Time:</span>
                    <span className="font-semibold">{new Date(success.exitTime).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-semibold">{success.duration}</span>
                  </div>
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-gray-600">Pricing Band:</span>
                    <span className="font-semibold">{success.pricingBand}</span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-gray-800 font-bold text-lg">Total Amount:</span>
                    <span className="text-green-600 font-bold text-xl">₹{success.amountCharged}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowModal(false)}
                className="bg-green-600 text-white py-2 px-6 rounded-lg font-medium hover:bg-green-700 transition"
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

export default ExitForm;
