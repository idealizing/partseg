import React, { useState, useCallback, useEffect } from 'react'
import * as api from '../services/api'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '20px', background: '#ffebee', borderRadius: '8px', color: '#c62828' }}>
          <h4>渲染错误</h4>
          <p>{this.state.error?.message || '未知错误'}</p>
          <button onClick={() => window.location.reload()}>刷新页面</button>
        </div>
      )
    }
    return this.props.children
  }
}

// 获取 API 基础 URL
const getApiBaseUrl = () => {
  // Vite 使用 import.meta.env
  return import.meta.env?.VITE_API_URL || 'http://localhost:8000'
}

const FullGranularitySegmentation = () => {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [taskId, setTaskId] = useState(null)
  const [status, setStatus] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [logs, setLogs] = useState([])
  const [dragOver, setDragOver] = useState(false)

  // 清理轮询
  useEffect(() => {
    return () => {
      // Cleanup if needed
    }
  }, [])

  // 轮询任务状态
  useEffect(() => {
    if (!taskId || status === 'completed' || status === 'error') return

    const interval = setInterval(async () => {
      try {
        const statusData = await api.apiService.getFullGranularityTaskStatus(taskId)
        setProgress(statusData.progress || 0)

        // 获取日志
        const logsData = await api.apiService.getFullGranularityLogs()
        setLogs(logsData.logs || [])

        if (statusData.status === 'completed') {
          clearInterval(interval)
          setStatus('completed')
          setProgress(100)
          const resultData = await api.apiService.getFullGranularityTaskResult(taskId)
          setResult(resultData)
        } else if (statusData.status === 'failed') {
          clearInterval(interval)
          setStatus('error')
        }
      } catch (err) {
        console.error('Polling error:', err)
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [taskId, status])

  // 文件选择
  const handleFileSelect = useCallback((selectedFile) => {
    setFile(selectedFile)
    setPreview(URL.createObjectURL(selectedFile))
    setStatus('idle')
    setResult(null)
    setTaskId(null)
    setLogs([])
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setDragOver(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setDragOver(false)
  }, [])

  const handleFileInput = useCallback((e) => {
    const files = Array.from(e.target.files)
    if (files.length > 0) {
      handleFileSelect(files[0])
    }
  }, [handleFileSelect])

  // 开始分割
  const startSegmentation = useCallback(async () => {
    if (!file) return

    setStatus('uploading')
    setProgress(0)
    setLogs([])
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('max_depth', '2')

      const response = await api.apiService.startFullGranularitySegmentation(formData)
      setTaskId(response.task_id)
      setStatus('processing')
    } catch (err) {
      console.error('Start error:', err)
      setStatus('error')
    }
  }, [file])

  // 重置
  const handleReset = useCallback(() => {
    setFile(null)
    setPreview(null)
    setTaskId(null)
    setStatus('idle')
    setProgress(0)
    setResult(null)
    setLogs([])
  }, [])

  // 样式
  const containerStyle = {
    padding: '24px',
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const uploadStyle = {
    border: `3px dashed ${dragOver ? '#667eea' : '#ddd'}`,
    borderRadius: '12px',
    padding: preview ? '20px' : '40px',
    textAlign: 'center',
    background: dragOver ? '#f0f4ff' : '#fafafa',
    cursor: 'pointer',
    transition: 'all 0.3s ease',
    marginBottom: '20px',
  }

  const buttonStyle = (disabled, type = 'primary') => ({
    background: type === 'primary'
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : type === 'reset' ? '#666' : '#f44336',
    color: 'white',
    border: 'none',
    padding: '12px 30px',
    borderRadius: '25px',
    fontSize: '16px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    marginRight: '10px',
    opacity: disabled ? 0.6 : 1,
  })

  const statusStepStyle = (isActive, isCompleted) => ({
    padding: '10px 20px',
    background: isCompleted ? '#4caf50' : isActive ? '#667eea' : '#e0e0e0',
    color: isCompleted || isActive ? 'white' : '#666',
    borderRadius: '20px',
    marginRight: '10px',
    fontSize: '14px',
    fontWeight: isActive || isCompleted ? 'bold' : 'normal',
  })

  const progressBarStyle = {
    width: '100%',
    height: '8px',
    background: '#e0e0e0',
    borderRadius: '4px',
    overflow: 'hidden',
    marginTop: '16px',
  }

  const progressFillStyle = {
    width: `${progress}%`,
    height: '100%',
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    transition: 'width 0.3s ease',
  }

  const logContainerStyle = {
    background: '#f5f5f5',
    borderRadius: '8px',
    padding: '16px',
    marginTop: '20px',
    maxHeight: '300px',
    overflow: 'auto',
  }

  const logItemStyle = (type) => ({
    padding: '8px 12px',
    marginBottom: '8px',
    borderRadius: '6px',
    background: type === 'vlm_detect' ? '#e3f2fd' :
                type === 'vlm_parts' ? '#e0f7fa' :
                type === 'sam3_detect' ? '#e8f5e9' :
                type === 'sam3_segment' ? '#f1f8e9' :
                type === 'process_root' ? '#fff3e0' :
                type === 'refine' ? '#f3e5f5' : '#fff',
    fontSize: '14px',
  })

  const tagStyle = (type) => ({
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    fontWeight: 'bold',
    marginRight: '8px',
    background: type === 'vlm_detect' ? '#2196f3' :
                type === 'vlm_parts' ? '#00bcd4' :
                type === 'sam3_detect' ? '#4caf50' :
                type === 'sam3_segment' ? '#8bc34a' :
                type === 'process_root' ? '#ff9800' :
                type === 'refine' ? '#9c27b0' : '#9e9e9e',
    color: 'white',
  })

  // 渲染状态步骤
  const renderStatusSteps = () => {
    const steps = [
      { key: 'upload', label: '上传图片', completed: file !== null },
      { key: 'submit', label: '提交任务', completed: taskId !== null },
      { key: 'process', label: '分割处理', completed: status === 'completed' },
      { key: 'done', label: '完成', completed: status === 'completed' },
    ]

    // 找到当前活跃步骤
    let activeIdx = steps.findIndex(s => !s.completed)
    if (activeIdx === -1) activeIdx = steps.length - 1

    return (
      <div style={{ display: 'flex', marginBottom: '24px', flexWrap: 'wrap' }}>
        {steps.map((step, idx) => (
          <div key={step.key} style={statusStepStyle(
            idx === activeIdx && status !== 'idle',
            step.completed
          )}>
            {step.completed ? '✓ ' : `${idx + 1}. `}{step.label}
          </div>
        ))}
      </div>
    )
  }

  // 渲染日志
  const renderLogs = () => {
    if (!logs || logs.length === 0) return null

    try {
      return (
        <div style={logContainerStyle}>
          <h4 style={{ margin: '0 0 12px 0' }}>📋 处理日志</h4>
          {logs.slice(0, 30).map((log, idx) => (
            <div key={idx} style={logItemStyle(log?.type)}>
              <span style={tagStyle(log?.type)}>
                {(log?.type || 'unknown').replace('_', ' ')}
              </span>
              <span style={{ fontWeight: 500 }}>{log?.title || ''}</span>
              {log?.result && (
                <span style={{ marginLeft: '8px', color: '#666' }}>{log.result}</span>
              )}
            </div>
          ))}
        </div>
      )
    } catch (err) {
      console.error('Render logs error:', err)
      return null
    }
  }

  // 渲染结果
  const renderResult = () => {
    if (!result) return null

    try {
      return (
        <div style={{ marginTop: '20px' }}>
          <h4 style={{ margin: '0 0 12px 0' }}>🎯 分割结果 ({result.total_parts || 0} 个部件)</h4>
          
          {result.result_image && (
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <img
                src={`${getApiBaseUrl()}${result.result_image}`}
                alt="分割结果"
                style={{ maxWidth: '100%', maxHeight: '500px', borderRadius: '8px', border: '1px solid #ddd' }}
                onError={(e) => { e.target.style.display = 'none' }}
              />
            </div>
          )}

          {result.parts && result.parts.length > 0 && (
            <div style={{ background: '#f5f5f5', borderRadius: '8px', padding: '16px' }}>
              <h5 style={{ margin: '0 0 12px 0' }}>部件列表:</h5>
              <div style={{ maxHeight: '300px', overflow: 'auto' }}>
                {result.parts.map((part, idx) => (
                  <div key={idx} style={{
                    padding: '8px 12px',
                    marginBottom: '6px',
                    background: 'white',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}>
                    <span style={{
                      ...tagStyle(part.depth === 0 ? 'sam3_detect' : 'sam3_segment'),
                      minWidth: '50px',
                      textAlign: 'center',
                    }}>
                      {part.depth === 0 ? 'Root' : `L${part.depth}`}
                    </span>
                    <span style={{ fontWeight: 500, marginLeft: '8px' }}>{part.name || 'unknown'}</span>
                    <span style={{ marginLeft: 'auto', color: '#666', fontSize: '13px' }}>
                      Score: {(part.score || 0).toFixed(2)} | Area: {part.area || 0} px
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )
    } catch (err) {
      console.error('Render result error:', err)
      return <div style={{ color: 'red' }}>渲染结果出错: {err.message}</div>
    }
  }

  return (
    <div style={containerStyle}>
      <h3 style={{ margin: '0 0 8px 0' }}>🔍 全粒度分割</h3>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        分割图像中<strong>所有物体</strong>及其部件。与主体分割不同，全粒度分割会检测多个物体实例并分别分解。
      </p>

      {renderStatusSteps()}

      <div
        style={uploadStyle}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => document.getElementById('fg-file-input').click()}
      >
        {preview ? (
          <div>
            <img
              src={preview}
              alt="预览"
              style={{ maxWidth: '100%', maxHeight: '200px', objectFit: 'contain', borderRadius: '8px' }}
            />
            <p style={{ marginTop: '12px', color: '#666' }}>{file?.name}</p>
          </div>
        ) : (
          <div>
            <div style={{ fontSize: '48px', marginBottom: '15px' }}>📷</div>
            <div style={{ fontSize: '16px', color: '#666', marginBottom: '10px' }}>
              拖拽图片到这里，或点击选择
            </div>
            <div style={{ fontSize: '14px', color: '#999' }}>
              支持 JPG, PNG 格式
            </div>
          </div>
        )}
        <input
          id="fg-file-input"
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <button
          style={buttonStyle(!file || status === 'uploading' || status === 'processing')}
          onClick={startSegmentation}
          disabled={!file || status === 'uploading' || status === 'processing'}
        >
          {status === 'uploading' || status === 'processing' ? '⏳ 处理中...' : '🚀 开始全粒度分割'}
        </button>

        {(file || result) && (
          <button
            style={buttonStyle(status === 'processing', 'reset')}
            onClick={handleReset}
            disabled={status === 'processing'}
          >
            🔄 重新选择
          </button>
        )}
      </div>

      {status === 'processing' && (
        <div style={progressBarStyle}>
          <div style={progressFillStyle}></div>
        </div>
      )}

      {renderLogs()}
      {renderResult()}
    </div>
  )
}

// 带 ErrorBoundary 的导出
const FullGranularitySegmentationWithErrorBoundary = (props) => (
  <ErrorBoundary>
    <FullGranularitySegmentation {...props} />
  </ErrorBoundary>
)

export default FullGranularitySegmentationWithErrorBoundary
