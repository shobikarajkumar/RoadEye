import { api } from './api';

export const authService = {
  async login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    return data;
  },
  async register(payload) {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  async getMe() {
    const { data } = await api.get('/auth/me');
    return data;
  },
  async updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    return data;
  },
};

export const eventService = {
  async list(params = {}) {
    const { data } = await api.get('/events', { params });
    return data;
  },
  async get(id) {
    const { data } = await api.get(`/events/${id}`);
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/events', payload);
    return data;
  },
  async review(id, payload) {
    const { data } = await api.patch(`/events/${id}/review`, payload);
    return data;
  },
  async uploadImage(id, file) {
    const formData = new FormData();
    formData.append('image', file);
    const { data } = await api.post(`/events/${id}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async delete(id) {
    const { data } = await api.delete(`/events/${id}`);
    return data;
  },
  getExportUrl(format = 'csv', params = {}) {
    const base = import.meta.env.VITE_API_BASE_URL || '/api';
    const qs = new URLSearchParams({ format, ...params }).toString();
    return `${base}/events/export?${qs}`;
  },
};

export const analyticsService = {
  async getSummary() {
    const { data } = await api.get('/analytics/summary');
    return data;
  },
};

export const telemetryService = {
  async getStatus() {
    const { data } = await api.get('/telemetry/status');
    return data;
  },
  async simulate(spikeType = 'normal', recordEvent = true) {
    const { data } = await api.post('/telemetry/simulate', {
      spike_type: spikeType,
      record_event: recordEvent,
    });
    return data;
  },
};

export const validationService = {
  async list() {
    const { data } = await api.get('/validation');
    return data;
  },
  async create(payload) {
    const { data } = await api.post('/validation', payload);
    return data;
  },
  async update(id, payload) {
    const { data } = await api.put(`/validation/${id}`, payload);
    return data;
  },
};

export const adminService = {
  async overview() {
    const { data } = await api.get('/admin/overview');
    return data;
  },
  async updateRole(userId, role) {
    const { data } = await api.patch(`/admin/users/${userId}/role`, { role });
    return data;
  },
  async updateDevice(deviceId, payload) {
    const { data } = await api.patch(`/admin/devices/${deviceId}`, payload);
    return data;
  },
};
