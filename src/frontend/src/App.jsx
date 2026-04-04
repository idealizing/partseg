import React, { useState, useEffect, useRef } from 'react'
import Header from './components/Header'
import ApiConfigPanel from './components/ApiConfigPanel'
import VLMChat from './components/VLMChat'
import SegmentLog from './components/SegmentLog'
import UploadSection from './components/UploadSection'
import ProgressDisplay from './components/ProgressDisplay'
import ResultDisplay from './components/ResultDisplay'
import ImageGenerator from './components/ImageGenerator'
import FullGranularitySegmentation from './components/FullGranularitySegmentation'
import SAM3TestPanel from './components/SAM3TestPanel'
import DatasetGenerator from './components/DatasetGenerator'
import { ApiConfigProvider, useApiConfig } from './context/ApiConfigContext'
import { apiService } from './services/api'

// 主应用内容（在 Provider 内部）
const AppContent = () => {
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [taskId, setTaskId] = useState(null)
  const [taskStatus, setTaskStatus] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [serviceReady, setServiceReady] = useState(false)
  const [activeTab, setActiveTab] = useState('segment')
  const [segmentLogs, setSegmentLogs] = useState([])
  const [isProcessing, setIsProcessing] = useState(false)

  const { getApiKey, config } = useApiConfig()

  useEffect(() => {
    checkServiceHealth()
  }, [])

  const checkServiceHealth = async () => {
    try {
      const health = await apiService.healthCheck()
      setServiceReady(health.status === 'ok')
    } catch (err) {
      setError('无法连接到后端服务，请确保后端已启动')
    }
  }

  // 轮询任务状态和日志
  useEffect(() => {
    let intervalId = null

    if (taskId && taskStatus && taskStatus.status !== 'completed' && taskStatus.status !== 'failed') {
      setIsProcessing(true)
      intervalId = setInterval(async () => {
        try {
          const status = await apiService.getTaskStatus(taskId)
          setTaskStatus(status)

          try {
            const logRes = await fetch('http://localhost:8000/api/v1/segment/logs')
            const logData = await logRes.json()
            if (logData.logs && logData.logs.length > 0) {
              setSegmentLogs(logData.logs)
            }
          } catch (e) {
            console.log('Log fetch error:', e)
          }

          if (status.status === 'completed') {
            const taskResult = await apiService.getTaskResult(taskId)
            setResult(taskResult)
            setLoading(false)
            setIsProcessing(false)
            clearInterval(intervalId)
          } else if (status.status === 'failed') {
            setError(status.error || '任务失败')
            setLoading(false)
            setIsProcessing(false)
            clearInterval(intervalId)
          }
        } catch (err) {
          setError('获取任务状态失败')
          setLoading(false)
          setIsProcessing(false)
          clearInterval(intervalId)
        }
      }, 2000)
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
    }
  }, [taskId, taskStatus])

  const handleFileSelect = async (file) => {
    setSelectedFile(file)
    setError(null)
    setResult(null)
    setTaskId(null)
    setTaskStatus(null)
    setSegmentLogs([])
    setIsProcessing(false)

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
  }

  const handleStartSegmentation = async () => {
    if (!selectedFile) {
      setError('请先选择图像')
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setTaskStatus(null)
    setSegmentLogs([])
    setIsProcessing(true)

    try {
      const uploadResult = await apiService.uploadImage(selectedFile)

      const segResult = await apiService.startSegmentation(
        uploadResult.file_id,
        null,
        getApiKey()
      )

      setTaskId(segResult.task_id)
      setTaskStatus({
        task_id: segResult.task_id,
        status: segResult.status,
        progress: 0,
        message: segResult.message
      })
    } catch (err) {
      setError(err.response?.data?.detail || '启动分割失败')
      setLoading(false)
      setIsProcessing(false)
    }
  }

  const handleCancel = async () => {
    if (taskId) {
      try {
        await apiService.cancelTask(taskId)
        setTaskStatus({ ...taskStatus, status: 'failed', message: '已取消' })
        setLoading(false)
        setIsProcessing(false)
      } catch (err) {}
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setTaskId(null)
    setTaskStatus(null)
    setResult(null)
    setLoading(false)
    setError(null)
    setSegmentLogs([])
    setIsProcessing(false)
  }

  const mainStyle = {
    maxWidth: '1400px',
    margin: '0 auto',
    padding: '20px',
  }

  const sectionStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const previewStyle = {
    maxWidth: '100%',
    maxHeight: '400px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '1px solid #ddd',
  }

  const buttonStyle = (disabled, type = 'primary') => ({
    background: type === 'primary'
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : '#f44336',
    color: 'white',
    border: 'none',
    padding: '12px 30px',
    borderRadius: '25px',
    fontSize: '16px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    marginRight: '10px',
  })

  const errorStyle = {
    background: '#ffebee',
    color: '#f44336',
    padding: '15px',
    borderRadius: '8px',
    marginTop: '20px',
    borderLeft: '4px solid #f44336',
  }

  const serviceWarningStyle = {
    background: '#fff3e0',
    color: '#e65100',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '20px',
    borderLeft: '4px solid #e65100',
  }

  const tabStyle = (tab) => ({
    padding: '12px 24px',
    border: 'none',
    borderBottom: activeTab === tab ? '3px solid #667eea' : '3px solid transparent',
    background: activeTab === tab ? '#f5f7fa' : 'transparent',
    color: activeTab === tab ? '#667eea' : '#666',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: activeTab === tab ? 'bold' : 'normal',
    marginRight: '10px',
    borderRadius: '8px 8px 0 0',
  })

  return (
    <div style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <Header />
      
      <div style={mainStyle}>
        {!serviceReady && (
          <div style={serviceWarningStyle}>
            <strong>⚠️ 警告:</strong> 后端服务未就绪。请确保先启动后端服务。
          </div>
        )}

        {error && (
          <div style={errorStyle}>
            <strong>错误:</strong> {error}
          </div>
        )}

        {/* 状态栏 */}
        <div style={{
          background: 'white',
          borderRadius: '8px',
          padding: '10px 15px',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '14px', color: '#666' }}>
              🤖 {config.model || 'GLM-4V-Flash'}
            </span>
            {config.has_key ? (
              <span style={{ 
                fontSize: '12px', 
                background: '#e8f5e9', 
                color: '#2e7d32',
                padding: '2px 8px', 
                borderRadius: '10px' 
              }}>
                API Key 已配置
              </span>
            ) : (
              <span style={{ 
                fontSize: '12px', 
                background: '#fff3e0', 
                color: '#e65100',
                padding: '2px 8px', 
                borderRadius: '10px' 
              }}>
                使用默认配置
              </span>
            )}
          </div>
          <button
            onClick={() => setActiveTab('api-config')}
            style={{
              background: 'none',
              border: '1px solid #667eea',
              color: '#667eea',
              padding: '5px 12px',
              borderRadius: '15px',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            ⚙️ API 设置
          </button>
        </div>

        {/* Tab 导航 */}
        <div style={{ borderBottom: '1px solid #e0e0e0' }}>
          <button style={tabStyle('segment')} onClick={() => setActiveTab('segment')}>
            🔬 主体分割
          </button>
          <button style={tabStyle('full-granularity')} onClick={() => setActiveTab('full-granularity')}>
            🔍 全粒度分割
          </button>
          <button style={tabStyle('dataset')} onClick={() => setActiveTab('dataset')}>
            📊 数据集生成
          </button>
          <button style={tabStyle('sam3-test')} onClick={() => setActiveTab('sam3-test')}>
            🧪 SAM3 测试
          </button>
          <button style={tabStyle('generate')} onClick={() => setActiveTab('generate')}>
            🎨 图像生成
          </button>
          <button style={tabStyle('chat')} onClick={() => setActiveTab('chat')}>
            💬 VLM 对话
          </button>
        </div>

        {/* Tab 内容 */}
        {activeTab === 'api-config' && (
          <ApiConfigPanel />
        )}

        {activeTab === 'segment' && (
          <div style={{ display: 'flex', gap: '20px', marginTop: '20px' }}>
            <div style={{ flex: '0 0 400px' }}>
              <div style={sectionStyle}>
                {!selectedFile ? (
                  <UploadSection
                    onFileSelect={handleFileSelect}
                    disabled={loading || !serviceReady}
                    loading={loading}
                  />
                ) : (
                  <div>
                    <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                      <img src={previewUrl} alt="Preview" style={previewStyle} />
                      <div style={{ fontSize: '16px', color: '#666', marginBottom: '20px' }}>
                        {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </div>
                    </div>

                    <div style={{ textAlign: 'center' }}>
                      {!taskId ? (
                        <button
                          style={buttonStyle(loading || !serviceReady)}
                          onClick={handleStartSegmentation}
                          disabled={loading || !serviceReady}
                        >
                          {loading ? '⏳ 处理中...' : '🚀 开始分割'}
                        </button>
                      ) : (
                        <>
                          <button
                            style={buttonStyle(loading, 'cancel')}
                            onClick={handleCancel}
                            disabled={loading}
                          >
                            ❌ 取消
                          </button>
                        </>
                      )}
                      
                      <button
                        style={{ ...buttonStyle(loading), background: '#666', marginRight: '0' }}
                        onClick={handleReset}
                        disabled={loading}
                      >
                        🔄 重新选择
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {taskStatus && (
                <ProgressDisplay
                  progress={taskStatus.progress || 0}
                  message={taskStatus.message || ''}
                  status={taskStatus.status}
                />
              )}

              {result && (
                <ResultDisplay result={result} taskId={taskId} />
              )}
            </div>

            <div style={{ flex: '1', minWidth: '0' }}>
              <SegmentLog logs={segmentLogs} loading={isProcessing} />
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <VLMChat />
        )}

        {activeTab === 'generate' && (
          <ImageGenerator />
        )}

        {activeTab === 'full-granularity' && (
          <FullGranularitySegmentation />
        )}

        {activeTab === 'dataset' && (
          <DatasetGenerator />
        )}

        {activeTab === 'sam3-test' && (
          <SAM3TestPanel />
        )}
      </div>
    </div>
  )
}

// 根组件，包含 Provider
const App = () => {
  return (
    <ApiConfigProvider>
      <AppContent />
    </ApiConfigProvider>
  )
}

export default App
