import api from './api';

export const getProblems = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      if (Array.isArray(val)) {
        val.forEach(v => query.append(key, v));
      } else {
        query.append(key, val);
      }
    }
  });
  return api.get(`/problems?${query.toString()}`);
};

export const getProblem = (slugOrId) => api.get(`/problems/${slugOrId}`);

export const toggleBookmark = (problemId) => api.post(`/problems/${problemId}/bookmark`);

export const getBookmarks = () => api.get('/problems/bookmarks/list');

export const saveNote = (problemId, note) => api.post(`/problems/${problemId}/notes`, { note });

export const getTopics = () => api.get('/problems/meta/topics');
