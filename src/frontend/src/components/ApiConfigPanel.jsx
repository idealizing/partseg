import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useApiConfig } from '../context/ApiConfigContext'

const API_BASE = '/api/v1/api-config'

const ApiConfigPanel = () => {
  const { config, loading, loadConfig, saveConfig, clearConfig, testConnection } = useApiConfig()
  
  const [providers, setProviders] = useState([])
  const [selectedProvider, setSelectedProvider] = useState('glm')
  const [localConfig, setLocalConfig] = useState({
    api_key: '',
    base_url: '',
    model: '',
    image_model: ''
  })
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showKey, setShowKey] = useState(false)

  // 加载提供商列表
  useEffect(() => {
    const loadProviders = async () => {
      try {
        const response = await axios.get(`${API_BASE}/providers`)
        setProviders(response.data.providers || [])
      } catch (err) {
        console.error('Failed to load providers:', err)
      }
    }
    loadProviders()
  }, [])

  // 同步 config 到 localConfig
  useEffect(() => {
    if (config.loaded) {
      setSelectedProvider(config.provider || 'glm')
      setLocalConfig({
        api_key: '',
        base_url: config.base_url || '',
        model: config.model || '',
        image_model: config.image_model || ''
      })
    }
  }, [config])

  const handleProviderSelect = (providerId) => {
    setSelectedProvider(providerId)
    const provider = providers.find(p => p.id === providerId)
    if (provider) {
      setLocalConfig(prev => ({
        ...prev,
        base_url: provider.base_url || '',
        model: provider.default_model || ''
      }))
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setTestResult(null)
    
    const result = await saveConfig({
      provider: selectedProvider,
      api_key: localConfig.api_key || undefined,
      base_url: localConfig.base_url || undefined,
      model: localConfig.model || undefined,
      image_model: localConfig.image_model || undefined
    })
    
    if (result.success) {
      setTestResult({ type: 'success', message: '配置保存成功！' })
      setLocalConfig(prev => ({ ...prev, api_key: '' })) // 清空输入框
    } else {
      setTestResult({ type: 'error', message: `保存失败: ${result.error}` })
    }
    
    setSaving(false)
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    
    // 先保存配置
    await saveConfig({
      provider: selectedProvider,
      api_key: localConfig.api_key || undefined,
      base_url: localConfig.base_url || undefined,
      model: localConfig.model || undefined
    })
    
    // 测试连接
    const result = await testConnection()
    
    if (result.success) {
      setTestResult({ type: 'success', message: result.message })
    } else {
      setTestResult({ type: 'error', message: result.error })
    }
    
    setTesting(false)
  }

  const handleClear = async () => {
    if (!confirm('确定要清除所有配置吗？')) return
    
    const result = await clearConfig()
    if (result.success) {
      setTestResult({ type: 'success', message: '配置已清除' })
    } else {
      setTestResult({ type: 'error', message: '清除失败' })
    }
  }

  // 样式定义
  const containerStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const titleStyle = {
    fontSize: '16px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#333',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  }

  const rowStyle = {
    marginBottom: '16px',
  }

  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    marginBottom: '6px',
    color: '#555',
  }

  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  }

  const selectStyle = {
    ...inputStyle,
    background: 'white',
    cursor: 'pointer',
  }

  const buttonStyle = (type = 'primary', disabled = false) => ({
    background: type === 'primary' 
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : type === 'test' 
        ? '#4CAF50' 
        : type === 'clear'
          ? '#f44336'
          : '#666',
    color: 'white',
    border: 'none',
    padding: '10px 20px',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    marginRight: '10px',
    opacity: disabled ? 0.6 : 1,
  })

  const resultStyle = {
    padding: '12px 16px',
    borderRadius: '8px',
    marginTop: '16px',
    fontSize: '14px',
    background: testResult?.type === 'success' ? '#e8f5e9' : '#ffebee',
    color: testResult?.type === 'success' ? '#2e7d32' : '#c62828',
    borderLeft: `4px solid ${testResult?.type === 'success' ? '#4CAF50' : '#f44336'}`,
  }

  const providerCardStyle = (isActive) => ({
    padding: '12px 16px',
    border: `2px solid ${isActive ? '#667eea' : '#e0e0e0'}`,
    borderRadius: '8px',
    cursor: 'pointer',
    marginBottom: '8px',
    background: isActive ? '#f5f0ff' : 'white',
    transition: 'all 0.2s',
  })

  const providerNameStyle = {
    fontWeight: 'bold',
    fontSize: '14px',
    marginBottom: '4px',
  }

  const providerUrlStyle = {
    fontSize: '12px',
    color: '#666',
    fontFamily: 'monospace',
    wordBreak: 'break-all',
  }

  const currentProvider = providers.find(p => p.id === selectedProvider)

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
          ⏳ 加载配置中...
        </div>
      </div>
    )
  }

  return (
    <div style={containerStyle}>
      <div style={titleStyle}>
        🔑 API 配置
        {config.has_key && (
          <span style={{ 
            fontSize: '12px', 
            background: '#4CAF50', 
            color: 'white', 
            padding: '2px 8px', 
            borderRadius: '10px' 
          }}>
            已配置
          </span>
        )}
      </div>

      {/* 提供商选择 */}
      <div style={rowStyle}>
        <label style={labelStyle}>选择 API 提供商</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
          {providers.map(provider => (
            <div 
              key={provider.id}
              style={providerCardStyle(selectedProvider === provider.id)}
              onClick={() => handleProviderSelect(provider.id)}
            >
              <div style={providerNameStyle}>{provider.name}</div>
              {provider.base_url && (
                <div style={providerUrlStyle}>{provider.base_url.substring(0, 40)}...</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* API Key */}
      <div style={rowStyle}>
        <label style={labelStyle}>API Key</label>
        <div style={{ position: 'relative' }}>
          <input
            type={showKey ? 'text' : 'password'}
            style={{ ...inputStyle, paddingRight: '80px' }}
            placeholder={config.has_key ? '已配置（输入新值覆盖）' : '输入 API Key'}
            value={localConfig.api_key}
            onChange={(e) => setLocalConfig(prev => ({ ...prev, api_key: e.target.value }))}
          />
          <button
            type="button"
            onClick={() => setShowKey(!showKey)}
            style={{
              position: 'absolute',
              right: '8px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#666',
              fontSize: '12px',
            }}
          >
            {showKey ? '🙈 隐藏' : '👁️ 显示'}
          </button>
        </div>
        {currentProvider?.website && (
          <a 
            href={currentProvider.website} 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ fontSize: '12px', color: '#667eea', marginTop: '4px', display: 'inline-block' }}
          >
            获取 API Key →
          </a>
        )}
      </div>

      {/* 模型选择 */}
      {currentProvider?.models?.length > 0 && (
        <div style={rowStyle}>
          <label style={labelStyle}>VLM 模型</label>
          <select
            style={selectStyle}
            value={localConfig.model}
            onChange={(e) => setLocalConfig(prev => ({ ...prev, model: e.target.value }))}
          >
            {currentProvider.models.map(model => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
        </div>
      )}

      {/* 高级配置 */}
      <div style={{ marginBottom: '16px' }}>
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          style={{ background: 'none', border: 'none', color: '#667eea', cursor: 'pointer', fontSize: '14px' }}
        >
          {showAdvanced ? '▼ 隐藏高级配置' : '▶ 显示高级配置'}
        </button>
      </div>

      {showAdvanced && (
        <div style={{ background: '#f9f9f9', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
          <div style={rowStyle}>
            <label style={labelStyle}>自定义 Base URL</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="可选，留空使用默认值"
              value={localConfig.base_url}
              onChange={(e) => setLocalConfig(prev => ({ ...prev, base_url: e.target.value }))}
            />
          </div>
          
          <div style={rowStyle}>
            <label style={labelStyle}>自定义模型名称</label>
            <input
              type="text"
              style={inputStyle}
              placeholder="可选，留空使用默认值"
              value={localConfig.model}
              onChange={(e) => setLocalConfig(prev => ({ ...prev, model: e.target.value }))}
            />
          </div>

          {currentProvider?.image_models?.length > 0 && (
            <div style={rowStyle}>
              <label style={labelStyle}>图像生成模型</label>
              <select
                style={selectStyle}
                value={localConfig.image_model}
                onChange={(e) => setLocalConfig(prev => ({ ...prev, image_model: e.target.value }))}
              >
                <option value="">不使用</option>
                {currentProvider.image_models.map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* 操作按钮 */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <button
          style={buttonStyle('primary', saving)}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? '⏳ 保存中...' : '💾 保存配置'}
        </button>
        
        <button
          style={buttonStyle('test', testing)}
          onClick={handleTest}
          disabled={testing}
        >
          {testing ? '⏳ 测试中...' : '🔌 测试连接'}
        </button>
        
        <button
          style={buttonStyle('clear')}
          onClick={handleClear}
        >
          🗑️ 清除配置
        </button>
      </div>

      {/* 测试结果 */}
      {testResult && (
        <div style={resultStyle}>
          {testResult.type === 'success' ? '✅ ' : '❌ '}{testResult.message}
        </div>
      )}

      {/* 帮助信息 */}
      <div style={{ marginTop: '16px', fontSize: '12px', color: '#666', lineHeight: '1.6' }}>
        <strong>使用说明：</strong>
        <ul style={{ paddingLeft: '20px', margin: '8px 0' }}>
          <li>选择一个 API 提供商，输入对应的 API Key</li>
          <li>不同提供商的模型和功能可能不同</li>
          <li>配置会保存在服务端，重启后仍然有效</li>
        </ul>
      </div>
    </div>
  )
}

export default ApiConfigPanel
