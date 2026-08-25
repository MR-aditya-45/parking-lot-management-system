import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api/parking`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Entry API
export const enterParking = async (vehicleNumber, vehicleType) => {
  const response = await api.post('/entry', { vehicleNumber, vehicleType });
  return response.data;
};

// Exit API
export const exitParking = async (identifier, identifierType = 'ticketId') => {
  const response = await api.post('/exit', { identifier, identifierType });
  return response.data;
};

// Get availability
export const getAvailability = async () => {
  const response = await api.get('/availability');
  return response.data;
};

// Get slot details
export const getSlotDetails = async () => {
  const response = await api.get('/slots');
  return response.data;
};

// Get ticket details
export const getTicket = async (ticketNumber) => {
  const response = await api.get(`/tickets/${ticketNumber}`);
  return response.data;
};

// Get audit logs
export const getAuditLogs = async (limit = 50) => {
  const response = await api.get(`/audit-logs?limit=${limit}`);
  return response.data;
};

// Get analytics
export const getAnalytics = async (startDate, endDate) => {
  const params = new URLSearchParams();
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);
  const response = await api.get(`/analytics?${params}`);
  return response.data;
};

export default api;
