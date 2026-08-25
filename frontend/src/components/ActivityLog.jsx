import React from 'react';

const ActivityLog = ({ logs, onRefresh }) => {
  const getEventColor = (eventType) => {
    switch (eventType) {
      case 'ENTRY':
      case 'ENTRY_REQUESTED':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'EXIT':
      case 'EXIT_REQUESTED':
      case 'PAYMENT_COMPLETED':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'REJECTED_FULL':
      case 'PARKING_FULL_REJECTED':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'SLOT_ALLOCATED':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'SLOT_FREED':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getEventIcon = (eventType) => {
    switch (eventType) {
      case 'ENTRY':
      case 'ENTRY_REQUESTED':
        return '🚗';
      case 'EXIT':
      case 'EXIT_REQUESTED':
        return '🚙';
      case 'PAYMENT_COMPLETED':
        return '💰';
      case 'REJECTED_FULL':
      case 'PARKING_FULL_REJECTED':
        return '🚫';
      case 'SLOT_ALLOCATED':
        return '🅿️';
      case 'SLOT_FREED':
        return '✅';
      default:
        return '📋';
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatEventType = (eventType) => {
    const eventNames = {
      'ENTRY_REQUESTED': 'Entry Requested',
      'EXIT_REQUESTED': 'Exit Requested', 
      'PAYMENT_COMPLETED': 'Payment Completed',
      'PARKING_FULL_REJECTED': 'Parking Full',
      'SLOT_ALLOCATED': 'Slot Allocated',
      'SLOT_FREED': 'Slot Freed',
      'ENTRY': 'Entry',
      'EXIT': 'Exit',
      'REJECTED_FULL': 'Rejected'
    };
    return eventNames[eventType] || eventType.replace(/_/g, ' ');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Activity Log</h2>
          <button
            onClick={onRefresh}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Refresh
          </button>
        </div>

        {logs.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No activity logs available
          </div>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {logs.map((log, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg border-2 ${getEventColor(log.eventType)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <span className="text-2xl">{getEventIcon(log.eventType)}</span>
                    <div>
                      <div className="font-semibold capitalize">
                        {formatEventType(log.eventType)}
                      </div>
                      {log.vehicleNumber && (
                        <div className="text-sm mt-1">
                          <span className="font-medium">Vehicle:</span> {log.vehicleNumber}
                          {log.vehicleType && <span className="ml-2">({log.vehicleType})</span>}
                        </div>
                      )}
                      {log.ticketId && (
                        <div className="text-sm">
                          <span className="font-medium">Ticket:</span> {log.ticketId}
                        </div>
                      )}
                      {log.payload && log.payload.amountCharged && (
                        <div className="text-sm">
                          <span className="font-medium">Amount:</span> ₹{log.payload.amountCharged}
                        </div>
                      )}
                      {log.payload && log.payload.reason && (
                        <div className="text-sm">
                          <span className="font-medium">Reason:</span> {log.payload.reason}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-sm">
                    <div>{formatTimestamp(log.timestamp)}</div>
                    {log.responseTimeMs && (
                      <div className="text-xs opacity-75">
                        {log.responseTimeMs}ms
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ActivityLog;
