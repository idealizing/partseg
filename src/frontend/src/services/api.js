import axios from 'axios'

const API_BASE = '/api/v1'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 1800000,  // 30 分钟超时
})

export const apiService = {
  async healthCheck() {
    const response = await api.get('/health')
    return response.data
  },

  async getConfig() {
    const response = await api.get('/config')
    return response.data
  },

  async loadModels(vlmApiKey = null) {
    const data = vlmApiKey ? { vlm_api_key: vlmApiKey } : {}
    const response = await api.post('/models/load', data)
    return response.data
  },

  async uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async startSegmentation(fileId = null, imagePath = null, vlmApiKey = null) {
    const params = {}
    if (fileId) params.file_id = fileId
    if (imagePath) params.image_path = imagePath
    if (vlmApiKey) params.vlm_api_key = vlmApiKey
    
    console.log('[API] Starting segmentation with:', { fileId, vlmApiKey: vlmApiKey?.substring(0, 10) + '...' })
    
    const response = await api.post('/segment', null, { params })
    return response.data
  },

  async getTaskStatus(taskId) {
    const response = await api.get(`/tasks/${taskId}`)
    return response.data
  },

  async getTaskResult(taskId) {
    const response = await api.get(`/tasks/${taskId}/result`)
    return response.data
  },

  async cancelTask(taskId) {
    const response = await api.delete(`/tasks/${taskId}`)
    return response.data
  },

  getOutputUrl(filename) {
    return `${API_BASE}/output/${filename}`
  },

  getUploadUrl(filename) {
    return `${API_BASE}/uploads/${filename}`
  },

  // 图像生成 API
  async generateImage(prompt, size = '1024x1024', apiKey = null) {
    const response = await api.post('/image/generate', {
      prompt,
      size,
      api_key: apiKey,
    })
    return response.data
  },

  async getImageModels() {
    const response = await api.get('/image/models')
    return response.data
  },

  // 全粒度分割 API
  async startFullGranularitySegmentation(formData) {
    const response = await api.post('/full-granularity/start', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async getFullGranularityTaskStatus(taskId) {
    const response = await api.get(`/full-granularity/tasks/${taskId}`)
    return response.data
  },

  async getFullGranularityTaskResult(taskId) {
    const response = await api.get(`/full-granularity/tasks/${taskId}/result`)
    return response.data
  },

  async getFullGranularityLogs() {
    const response = await api.get('/full-granularity/logs')
    return response.data
  },

  // API 配置接口
  async getApiProviders() {
    const response = await api.get('/api-config/providers')
    return response.data
  },

  async getApiConfig() {
    const response = await api.get('/api-config/current')
    return response.data
  },

  async saveApiConfig(config) {
    const response = await api.post('/api-config/save', config)
    return response.data
  },

  async clearApiConfig() {
    const response = await api.post('/api-config/clear')
    return response.data
  },

  async testApiConnection() {
    const response = await api.get('/api-config/test')
    return response.data
  },

  // SAM3 测试接口
  async sam3TestUpload(file) {
    const formData = new FormData()
    formData.append('file', file)
    const response = await api.post('/sam3-test/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async sam3TestSegment(fileId, prompts, scoreThreshold = 0.3) {
    const formData = new FormData()
    formData.append('file_id', fileId)
    formData.append('prompts', prompts)
    formData.append('score_threshold', scoreThreshold.toString())
    const response = await api.post('/sam3-test/segment', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },

  async sam3TestSegmentDirect(file, prompts, scoreThreshold = 0.3) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('prompts', prompts)
    formData.append('score_threshold', scoreThreshold.toString())
    const response = await api.post('/sam3-test/segment-direct', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 1800000,  // 30 分钟
    })
    return response.data
  },

  // 数据集生成接口
  async getDatasetTemplates() {
    const response = await api.get('/dataset/templates')
    return response.data
  },

  async datasetSingleTest(file, prompts, useVlm, category, scoreThreshold, minArea) {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('prompts', prompts || '')
    formData.append('use_vlm', useVlm.toString())
    formData.append('category', category || '')
    formData.append('score_threshold', scoreThreshold.toString())
    formData.append('min_area', minArea.toString())
    const response = await api.post('/dataset/single-test', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 1800000,  // 30 分钟
    })
    return response.data
  },

  async createDatasetBatch(config) {
    const response = await api.post('/dataset/batch/create', config)
    return response.data
  },

  async getDatasetBatchStatus(taskId) {
    const response = await api.get(`/dataset/batch/${taskId}/status`)
    return response.data
  },

  async pauseDatasetBatch(taskId) {
    const response = await api.post(`/dataset/batch/${taskId}/pause`)
    return response.data
  },

  async resumeDatasetBatch(taskId) {
    const response = await api.post(`/dataset/batch/${taskId}/resume`)
    return response.data
  },

  async stopDatasetBatch(taskId) {
    const response = await api.post(`/dataset/batch/${taskId}/stop`)
    return response.data
  },

  async scanFolder(folderPath) {
    const formData = new FormData()
    formData.append('folder_path', folderPath)
    const response = await api.post('/dataset/scan-folder', formData)
    return response.data
  },

  async browseFolders(basePath = '') {
    const response = await api.get('/dataset/browse-folders', {
      params: { base_path: basePath }
    })
    return response.data
  },
}

export default api
