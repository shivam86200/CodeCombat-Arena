import api from './api';

export const getConfigureInfo = () => api.get('/practice/configure-info');

export const startPractice = (config) => api.post('/practice/start', config);

export const getPracticeSession = (sessionId) => api.get(`/practice/${sessionId}`);

export const runPracticeCode = (sessionId, data) => api.post(`/practice/${sessionId}/run`, data);

export const submitPracticeCode = (sessionId, data) => api.post(`/practice/${sessionId}/submit`, data);

export const completePracticeSession = (sessionId, data) => api.post(`/practice/${sessionId}/complete`, data);

export const abandonPracticeSession = (sessionId) => api.post(`/practice/${sessionId}/abandon`);

export const getPracticeHistory = (page = 1, limit = 10) => api.get(`/practice/history?page=${page}&limit=${limit}`);

export const getUserStats = () => api.get('/practice/stats');

export const getDailyChallenge = () => api.get('/practice/daily-challenge');
