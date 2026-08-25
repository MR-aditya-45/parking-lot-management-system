import React from 'react';

const SlotGrid = ({ slots }) => {
  const vehicleTypeColors = {
    BIKE: {
      bg: 'bg-blue-100',
      border: 'border-blue-300',
      occupied: 'bg-blue-500',
      text: 'text-blue-800'
    },
    CAR: {
      bg: 'bg-green-100',
      border: 'border-green-300',
      occupied: 'bg-green-500',
      text: 'text-green-800'
    },
    TRUCK: {
      bg: 'bg-orange-100',
      border: 'border-orange-300',
      occupied: 'bg-orange-500',
      text: 'text-orange-800'
    }
  };

  return (
    <div className="space-y-8">
      {Object.entries(slots).map(([vehicleType, typeSlots]) => (
        <div key={vehicleType}>
          <h3 className="text-xl font-semibold text-gray-800 mb-4 capitalize">
            {vehicleType.toLowerCase()} Parking Area
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {typeSlots.map((slot) => (
              <div
                key={slot.id}
                className={`
                  relative p-4 rounded-lg border-2 transition-all duration-300
                  ${slot.isOccupied 
                    ? vehicleTypeColors[vehicleType].occupied + ' text-white' 
                    : vehicleTypeColors[vehicleType].bg + ' ' + vehicleTypeColors[vehicleType].border + ' ' + vehicleTypeColors[vehicleType].text
                  }
                `}
              >
                <div className="text-center">
                  <div className="text-2xl font-bold mb-1">{slot.slotNumber}</div>
                  <div className="text-sm">
                    {slot.isOccupied ? 'Occupied' : 'Available'}
                  </div>
                </div>
                {slot.isOccupied && (
                  <div className="absolute top-2 right-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default SlotGrid;
