import React, { useState, useCallback, useEffect, useRef } from 'react'
import axios from 'axios'
import { useApiConfig } from '../context/ApiConfigContext'

const API_BASE = '/api/v1/dataset'

const DatasetGenerator = () => {
  const { config } = useApiConfig()
  
  // 模式：single 或 batch
  const [mode, setMode] = useState('single')
  
  // 分割词配置
  const [prompts, setPrompts] = useState('')
  const [useVlm, setUseVlm] = useState(false)
  const [category, setCategory] = useState('dog')
  
  // 输出配置
  const [scoreThreshold, setScoreThreshold] = useState(0.35)
  const [minArea, setMinArea] = useState(100)
  
  // 单图测试
  const [singleFile, setSingleFile] = useState(null)
  const [singlePreview, setSinglePreview] = useState(null)
  const [singleResult, setSingleResult] = useState(null)
  
  // 批量生成
  const [inputFolder, setInputFolder] = useState('')
  const [outputFolder, setOutputFolder] = useState('')
  const [batchTaskId, setBatchTaskId] = useState(null)
  const [batchStatus, setBatchStatus] = useState(null)
  
  // 状态
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // 预设模板
  const [templates, setTemplates] = useState({})
  
  // 文件夹浏览
  const [browsePath, setBrowsePath] = useState('')
  const [browseResult, setBrowseResult] = useState(null)
  const [showFolderBrowser, setShowFolderBrowser] = useState(false)
  const [browserTarget, setBrowserTarget] = useState(null) // 'input' 或 'output'
  
  // 加载模板
  useEffect(() => {
    axios.get(`${API_BASE}/templates`)
      .then(res => setTemplates(res.data.templates || {}))
      .catch(err => console.error('Failed to load templates:', err))
  }, [])
  
  // 轮询批量任务状态
  useEffect(() => {
    if (!batchTaskId) return
    
    const interval = setInterval(async () => {
      try {
        const res = await axios.get(`${API_BASE}/batch/${batchTaskId}/status`)
        setBatchStatus(res.data)
        
        if (res.data.status === 'completed' || res.data.status === 'failed' || res.data.status === 'stopped') {
          clearInterval(interval)
        }
      } catch (err) {
        console.error('Failed to get batch status:', err)
      }
    }, 2000)
    
    return () => clearInterval(interval)
  }, [batchTaskId])
  
  // 文件选择
  const handleSingleFileSelect = useCallback((file) => {
    setSingleFile(file)
    setSinglePreview(URL.createObjectURL(file))
    setSingleResult(null)
    setError(null)
  }, [])
  
  const handleDrop = useCallback((e) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    if (files.length > 0 && files[0].type.startsWith('image/')) {
      handleSingleFileSelect(files[0])
    }
  }, [handleSingleFileSelect])
  
  // 单图测试
  const handleSingleTest = async () => {
    if (!singleFile) {
      setError('请先选择图片')
      return
    }
    
    setLoading(true)
    setError(null)
    
    try {
      const formData = new FormData()
      formData.append('file', singleFile)
      formData.append('prompts', prompts)
      formData.append('use_vlm', useVlm.toString())
      formData.append('category', category)
      formData.append('score_threshold', scoreThreshold.toString())
      formData.append('min_area', minArea.toString())
      
      const res = await axios.post(`${API_BASE}/single-test`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 1800000  // 30 分钟
      })
      
      setSingleResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || err.message || '测试失败')
    } finally {
      setLoading(false)
    }
  }
  
  // 扫描文件夹
  const handleScanFolder = async () => {
    if (!inputFolder) {
      setError('请输入文件夹路径')
      return
    }
    
    setLoading(true)
    setError(null)
    
    try {
      const formData = new FormData()
      formData.append('folder_path', inputFolder)
      
      const res = await axios.post(`${API_BASE}/scan-folder`, formData)
      setBrowseResult(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || '扫描失败')
    } finally {
      setLoading(false)
    }
  }
  
  // 浏览文件夹
  const handleBrowseFolders = async (target) => {
    setBrowserTarget(target)
    setShowFolderBrowser(true)
    
    try {
      const res = await axios.get(`${API_BASE}/browse-folders`, {
        params: { base_path: browsePath || '' }
      })
      setBrowseResult(res.data)
      setBrowsePath(res.data.current_path)
    } catch (err) {
      console.error('Browse error:', err)
    }
  }
  
  const selectFolder = (path) => {
    if (browserTarget === 'input') {
      setInputFolder(path)
    } else {
      setOutputFolder(path)
    }
    setShowFolderBrowser(false)
    setBrowsePath(path)
  }
  
  // 开始批量生成
  const handleStartBatch = async () => {
    if (!inputFolder || !outputFolder) {
      setError('请选择输入和输出文件夹')
      return
    }
    
    setLoading(true)
    setError(null)
    
    try {
      const res = await axios.post(`${API_BASE}/batch/create`, {
        input_dir: inputFolder,
        output_dir: outputFolder,
        prompts: prompts ? prompts.split(',').map(p => p.trim()).filter(p => p) : null,
        use_vlm: useVlm,
        default_category: category,
        output_format: 'coco',
        score_threshold: scoreThreshold,
        min_area: minArea
      })
      
      setBatchTaskId(res.data.task_id)
      setBatchStatus(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || '启动失败')
    } finally {
      setLoading(false)
    }
  }
  
  // 控制批量任务
  const handlePauseBatch = () => {
    axios.post(`${API_BASE}/batch/${batchTaskId}/pause`)
  }
  
  const handleResumeBatch = () => {
    axios.post(`${API_BASE}/batch/${batchTaskId}/resume`)
  }
  
  const handleStopBatch = () => {
    axios.post(`${API_BASE}/batch/${batchTaskId}/stop`)
  }
  
  // 下载结果
  const handleDownload = () => {
    window.open(`${API_BASE}/batch/${batchTaskId}/download`, '_blank')
  }
  
  // 快速填充模板
  const applyTemplate = (templateKey) => {
    const template = templates[templateKey]
    if (template) {
      setPrompts(template.prompts.join(', '))
      setCategory(templateKey)
    }
  }
  
  // 样式
  const containerStyle = {
    padding: '24px',
    background: 'white',
    borderRadius: '12px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }
  
  const rowStyle = { marginBottom: '20px' }
  
  const labelStyle = {
    display: 'block',
    fontSize: '14px',
    fontWeight: 'bold',
    marginBottom: '8px',
    color: '#333',
  }
  
  const inputStyle = {
    width: '100%',
    padding: '10px 12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '14px',
    boxSizing: 'border-box',
  }
  
  const textareaStyle = {
    ...inputStyle,
    minHeight: '80px',
    resize: 'vertical',
  }
  
  const buttonStyle = (type = 'primary', disabled = false) => ({
    background: type === 'primary' 
      ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      : type === 'secondary'
        ? '#666'
        : '#f44336',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    fontSize: '14px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    marginRight: '10px',
    opacity: disabled ? 0.6 : 1,
  })
  
  const tabStyle = (isActive) => ({
    padding: '10px 20px',
    border: 'none',
    borderBottom: isActive ? '3px solid #667eea' : '3px solid transparent',
    background: isActive ? '#f5f7fa' : 'transparent',
    color: isActive ? '#667eea' : '#666',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: isActive ? 'bold' : 'normal',
  })
  
  const quickButtonStyle = {
    background: '#f0f0f0',
    border: '1px solid #ddd',
    borderRadius: '15px',
    padding: '5px 12px',
    fontSize: '13px',
    cursor: 'pointer',
    marginRight: '8px',
    marginBottom: '8px',
  }
  
  const errorStyle = {
    background: '#ffebee',
    color: '#f44336',
    padding: '12px',
    borderRadius: '8px',
    marginTop: '15px',
    borderLeft: '4px solid #f44336',
  }
  
  const uploadStyle = {
    border: '3px dashed #ddd',
    borderRadius: '12px',
    padding: '40px',
    textAlign: 'center',
    background: '#fafafa',
    cursor: 'pointer',
    marginBottom: '20px',
  }
  
  return (
    <div style={containerStyle}>
      <h3 style={{ marginTop: 0, marginBottom: '8px' }}>📊 数据集分割生成</h3>
      <p style={{ color: '#666', marginBottom: '20px' }}>
        自动分割图片生成训练数据集。支持单图测试验证效果，批量生成完整数据集。
      </p>
      
      {/* 模式切换 */}
      <div style={{ borderBottom: '1px solid #e0e0e0', marginBottom: '20px' }}>
        <button style={tabStyle(mode === 'single')} onClick={() => setMode('single')}>
          🧪 单图测试
        </button>
        <button style={tabStyle(mode === 'batch')} onClick={() => setMode('batch')}>
          📦 批量生成
        </button>
      </div>
      
      {/* 单图测试模式 */}
      {mode === 'single' && (
        <div>
          {/* 图片上传 */}
          <div 
            style={uploadStyle}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => document.getElementById('single-file-input').click()}
          >
            {singlePreview ? (
              <div>
                <img src={singlePreview} alt="预览" style={{ maxWidth: '100%', maxHeight: '200px', borderRadius: '8px' }} />
                <p style={{ marginTop: '10px', color: '#666' }}>{singleFile?.name}</p>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>📷</div>
                <div style={{ color: '#666' }}>拖拽图片或点击选择</div>
              </div>
            )}
            <input
              id="single-file-input"
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => e.target.files[0] && handleSingleFileSelect(e.target.files[0])}
            />
          </div>
        </div>
      )}
      
      {/* 批量生成模式 */}
      {mode === 'batch' && (
        <div>
          {/* 输入文件夹 */}
          <div style={rowStyle}>
            <label style={labelStyle}>输入文件夹</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                style={{ ...inputStyle, flex: 1 }}
                placeholder="选择包含图片的文件夹"
                value={inputFolder}
                onChange={(e) => setInputFolder(e.target.value)}
              />
              <button style={buttonStyle('secondary')} onClick={() => handleBrowseFolders('input')}>
                📁 浏览
              </button>
              <button style={buttonStyle('secondary')} onClick={handleScanFolder}>
                🔍 扫描
              </button>
            </div>
            {browseResult && mode === 'batch' && (
              <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
                发现 {browseResult.total_images} 张图片
              </div>
            )}
          </div>
          
          {/* 输出文件夹 */}
          <div style={rowStyle}>
            <label style={labelStyle}>输出文件夹</label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <input
                type="text"
                style={{ ...inputStyle, flex: 1 }}
                placeholder="数据集输出位置"
                value={outputFolder}
                onChange={(e) => setOutputFolder(e.target.value)}
              />
              <button style={buttonStyle('secondary')} onClick={() => handleBrowseFolders('output')}>
                📁 浏览
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* 分割词配置（共用） */}
      <div style={rowStyle}>
        <label style={labelStyle}>部件分解方式</label>
        <div style={{ marginBottom: '10px' }}>
          <label style={{ marginRight: '20px', cursor: 'pointer' }}>
            <input
              type="radio"
              checked={!useVlm}
              onChange={() => setUseVlm(false)}
              style={{ marginRight: '5px' }}
            />
            手动指定分割词
          </label>
          <label style={{ cursor: 'pointer' }}>
            <input
              type="radio"
              checked={useVlm}
              onChange={() => setUseVlm(true)}
              style={{ marginRight: '5px' }}
            />
            VLM 自动分解
          </label>
        </div>
        
        {/* 手动输入 */}
        {!useVlm && (
          <div>
            <textarea
              style={textareaStyle}
              placeholder="输入分割词，用逗号分隔，例如：head, body, leg, tail"
              value={prompts}
              onChange={(e) => setPrompts(e.target.value)}
            />
            <div style={{ marginTop: '10px' }}>
              <span style={{ fontSize: '12px', color: '#888' }}>快速选择：</span>
              {Object.entries(templates).map(([key, template]) => (
                <button key={key} style={quickButtonStyle} onClick={() => applyTemplate(key)}>
                  {template.icon} {template.name}
                </button>
              ))}
            </div>
          </div>
        )}
        
        {/* VLM 模式 */}
        {useVlm && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <span style={{ fontSize: '14px' }}>默认类别：</span>
              <select 
                style={{ ...inputStyle, width: '150px' }}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {Object.entries(templates).map(([key, template]) => (
                  <option key={key} value={key}>{template.icon} {template.name}</option>
                ))}
                <option value="auto">自动识别</option>
              </select>
            </div>
            <div style={{ fontSize: '13px', color: '#888' }}>
              VLM 会自动识别图片中的物体并建议合适的部件
            </div>
          </div>
        )}
      </div>
      
      {/* 输出配置 */}
      <div style={rowStyle}>
        <label style={labelStyle}>分割阈值: {scoreThreshold.toFixed(2)}</label>
        <input
          type="range"
          min="0.1"
          max="0.9"
          step="0.05"
          value={scoreThreshold}
          onChange={(e) => setScoreThreshold(parseFloat(e.target.value))}
          style={{ width: '100%' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#888' }}>
          <span>低阈值（更多结果）</span>
          <span>高阈值（更精准）</span>
        </div>
      </div>
      
      {/* 操作按钮 */}
      <div style={{ marginBottom: '20px' }}>
        {mode === 'single' ? (
          <button style={buttonStyle('primary', loading || !singleFile)} onClick={handleSingleTest} disabled={loading || !singleFile}>
            {loading ? '⏳ 分割中...' : '🔬 开始测试'}
          </button>
        ) : (
          <button style={buttonStyle('primary', loading || !inputFolder || !outputFolder)} onClick={handleStartBatch} disabled={loading || !inputFolder || !outputFolder}>
            {loading ? '⏳ 启动中...' : '🚀 开始批量生成'}
          </button>
        )}
      </div>
      
      {/* 错误提示 */}
      {error && <div style={errorStyle}>{error}</div>}
      
      {/* 单图测试结果 */}
      {mode === 'single' && singleResult && (
        <div style={{ marginTop: '20px', background: '#e8f5e9', padding: '15px', borderRadius: '8px' }}>
          <h4 style={{ margin: '0 0 10px 0' }}>✅ 分割完成</h4>
          
          {singleResult.visualization_url && (
            <div style={{ textAlign: 'center', marginBottom: '15px' }}>
              <img 
                src={`http://localhost:8000${singleResult.visualization_url}`} 
                alt="分割结果" 
                style={{ maxWidth: '100%', maxHeight: '400px', borderRadius: '8px' }} 
              />
            </div>
          )}
          
          {singleResult.masks && singleResult.masks.length > 0 && (
            <div>
              <h5 style={{ margin: '0 0 8px 0' }}>分割结果 ({singleResult.masks.length} 个区域):</h5>
              <div style={{ maxHeight: '150px', overflow: 'auto', background: '#fff', borderRadius: '6px', padding: '8px' }}>
                {singleResult.masks.map((m, idx) => (
                  <div key={idx} style={{ padding: '6px 10px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ fontWeight: 500 }}>{m.label}</span>
                    <span style={{ color: '#666', fontSize: '13px' }}>Score: {m.score.toFixed(2)} | Area: {m.area.toLocaleString()} px</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {singleResult.vlm_suggested_prompts && (
            <div style={{ marginTop: '10px', fontSize: '13px', color: '#666' }}>
              <strong>VLM 建议分割词:</strong> {singleResult.vlm_suggested_prompts.join(', ')}
            </div>
          )}
        </div>
      )}
      
      {/* 批量生成进度 */}
      {mode === 'batch' && batchStatus && (
        <div style={{ marginTop: '20px', background: '#f5f7fa', padding: '15px', borderRadius: '8px' }}>
          <h4 style={{ margin: '0 0 15px 0' }}>
            {batchStatus.status === 'completed' && '✅ '}
            {batchStatus.status === 'processing' && '⏳ '}
            {batchStatus.status === 'failed' && '❌ '}
            {batchStatus.status === 'stopped' && '⏹️ '}
            批量生成 {batchStatus.status === 'processing' ? '进行中' : batchStatus.status === 'completed' ? '完成' : ''}
          </h4>
          
          {/* 进度条 */}
          <div style={{ marginBottom: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '5px' }}>
              <span>进度: {batchStatus.processed} / {batchStatus.total}</span>
              <span>{Math.round((batchStatus.progress || 0) * 100)}%</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${(batchStatus.progress || 0) * 100}%`, height: '100%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', transition: 'width 0.3s' }} />
            </div>
          </div>
          
          {/* 统计 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '15px' }}>
            <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#4CAF50' }}>{batchStatus.success}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>成功</div>
            </div>
            <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#f44336' }}>{batchStatus.failed}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>失败</div>
            </div>
            <div style={{ background: '#fff', padding: '10px', borderRadius: '6px', textAlign: 'center' }}>
              <div style={{ fontSize: '14px', fontWeight: 'bold' }}>{batchStatus.estimated_remaining ? `${Math.round(batchStatus.estimated_remaining / 60)}分` : '--'}</div>
              <div style={{ fontSize: '12px', color: '#666' }}>剩余时间</div>
            </div>
          </div>
          
          {/* 当前文件 */}
          {batchStatus.current_file && batchStatus.status === 'processing' && (
            <div style={{ fontSize: '13px', color: '#666', marginBottom: '15px' }}>
              当前处理: {batchStatus.current_file}
            </div>
          )}
          
          {/* 操作按钮 */}
          <div>
            {batchStatus.status === 'processing' && (
              <>
                <button style={buttonStyle('secondary')} onClick={handlePauseBatch}>⏸️ 暂停</button>
                <button style={buttonStyle('danger')} onClick={handleStopBatch}>⏹️ 停止</button>
              </>
            )}
            {batchStatus.status === 'completed' && (
              <button style={buttonStyle('primary')} onClick={handleDownload}>📥 下载数据集</button>
            )}
          </div>
          
          {/* 输出目录 */}
          {batchStatus.output_dir && (
            <div style={{ marginTop: '10px', fontSize: '13px', color: '#666' }}>
              输出目录: {batchStatus.output_dir}
            </div>
          )}
        </div>
      )}
      
      {/* 文件夹浏览器弹窗 */}
      {showFolderBrowser && browseResult && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            width: '500px',
            maxHeight: '70vh',
            overflow: 'auto',
          }}>
            <h4 style={{ margin: '0 0 15px 0' }}>选择文件夹</h4>
            
            <div style={{ marginBottom: '15px', padding: '10px', background: '#f5f5f5', borderRadius: '6px' }}>
              当前: {browseResult.current_path}
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <button style={buttonStyle('primary')} onClick={() => selectFolder(browseResult.current_path)}>
                选择当前文件夹
              </button>
              {browseResult.parent_path && (
                <button style={buttonStyle('secondary')} onClick={() => {
                  axios.get(`${API_BASE}/browse-folders`, { params: { base_path: browseResult.parent_path } })
                    .then(res => setBrowseResult(res.data))
                }}>
                  ⬆️ 上级
                </button>
              )}
              <button style={buttonStyle('secondary')} onClick={() => setShowFolderBrowser(false)}>
                取消
              </button>
            </div>
            
            <div style={{ maxHeight: '300px', overflow: 'auto' }}>
              {browseResult.folders.map((folder, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    axios.get(`${API_BASE}/browse-folders`, { params: { base_path: folder.path } })
                      .then(res => setBrowseResult(res.data))
                  }}
                  style={{
                    padding: '10px',
                    cursor: 'pointer',
                    borderRadius: '6px',
                    marginBottom: '5px',
                    background: '#f9f9f9',
                  }}
                >
                  📁 {folder.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DatasetGenerator
