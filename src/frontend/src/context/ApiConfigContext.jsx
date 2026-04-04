import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import axios from 'axios'

const API_BASE = '/api/v1/api-config'

const ApiConfigContext = createContext(null)

export const useApiConfig = () => {
  const context = useContext(ApiConfigContext)
  if (!context) {
    throw new Error('useApiConfig must be used within ApiConfigProvider')
  }
  return context
}

export const ApiConfigProvider = ({ children }) => {
  const [config, setConfig] = useState({
    provider: 'glm',
    api_key: '',
    base_url: '',
    model: '',
    image_model: '',
    has_key: false,
    loaded: false
  })
  const [loading, setLoading] = useState(true)

  // 加载配置
  const loadConfig = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}/current`)
      setConfig({
        ...response.data,
        loaded: true
      })
    } catch (err) {
      console.error('Failed to load API config:', err)
      setConfig(prev => ({ ...prev, loaded: true }))
    } finally {
      setLoading(false)
    }
  }, [])

  // 保存配置
  const saveConfig = useCallback(async (newConfig) => {
    try {
      const response = await axios.post(`${API_BASE}/save`, newConfig)
      setConfig({
        ...response.data,
        loaded: true
      })
      return { success: true, data: response.data }
    } catch (err) {
      console.error('Failed to save API config:', err)
      return { success: false, error: err.response?.data?.detail || err.message }
    }
  }, [])

  // 清除配置
  const clearConfig = useCallback(async () => {
    try {
      await axios.post(`${API_BASE}/clear`)
      await loadConfig()
      return { success: true }
    } catch (err) {
      console.error('Failed to clear API config:', err)
      return { success: false, error: err.message }
    }
  }, [loadConfig])

  // 测试连接
  const testConnection = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}/test`)
      return response.data
    } catch (err) {
      return { success: false, error: err.response?.data?.detail || err.message }
    }
  }, [])

  // 获取 API Key（用于调用 API）
  const getApiKey = useCallback(() => {
    return config.api_key || null
  }, [config.api_key])

  // 获取完整配置
  const getFullConfig = useCallback(() => {
    return {
      api_key: config.api_key,
      base_url: config.base_url,
      model: config.model,
      image_model: config.image_model,
      provider: config.provider
    }
  }, [config])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const value = {
    config,
    loading,
    loadConfig,
    saveConfig,
    clearConfig,
    testConnection,
    getApiKey,
    getFullConfig
  }

  return (
    <ApiConfigContext.Provider value={value}>
      {children}
    </ApiConfigContext.Provider>
  )
}

export default ApiConfigContext
