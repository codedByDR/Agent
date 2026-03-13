import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nila_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('nila_token')
      localStorage.removeItem('nila_user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// AUTH
export const login = (data) => api.post('/auth/login', data)
export const register = (data) => api.post('/auth/register', data)
export const getMe = () => api.get('/auth/me')
export const getUsers = () => api.get('/auth/users')

// REQUEST TYPES
export const getRequestTypes = () => api.get('/requests/types')
export const updateRequestType = (id, data) => api.put(`/requests/types/${id}`, data)

// REQUESTS
export const createRequest = (data) => api.post('/requests', data)
export const listRequests = (params) => api.get('/requests', { params })
export const getRequest = (id) => api.get(`/requests/${id}`)
export const updateRequest = (id, data) => api.put(`/requests/${id}`, data)

// ACTIONS
export const moveToReview = (id) => api.post(`/requests/${id}/review`)
export const approveRequest = (id, comment) => api.post(`/requests/${id}/approve`, { comment })
export const rejectRequest = (id, comment) => api.post(`/requests/${id}/reject`, { comment })
export const fulfillRequest = (id, comment) => api.post(`/requests/${id}/fulfill`, { comment })
export const closeRequest = (id) => api.post(`/requests/${id}/close`)
export const addComment = (id, comment) => api.post(`/requests/${id}/comment`, { comment })

// EXPORT
export const exportRequestPDF = (id) => `/api/export/request/${id}/pdf`
export const exportRegisterCSV = (params) => {
  const token = localStorage.getItem('nila_token')
  const qs = new URLSearchParams(params).toString()
  return `/api/export/register/csv?${qs}`
}
export const exportRegisterExcel = (params) => {
  const token = localStorage.getItem('nila_token')
  const qs = new URLSearchParams(params).toString()
  return `/api/export/register/excel?${qs}`
}

// AGENT
export const sendAgentMessage = (text, language = 'en') =>
  api.post('/agent', { text, language })

export default api
