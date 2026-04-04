import React from 'react'
import { apiService } from '../services/api'

const ResultDisplay = ({ result, taskId }) => {
  const [imageError, setImageError] = React.useState(false)
  const [expandedParts, setExpandedParts] = React.useState({})

  const toggleExpand = (index) => {
    setExpandedParts(prev => ({
      ...prev,
      [index]: !prev[index]
    }))
  }

  const containerStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
    marginTop: '20px',
  }

  const titleStyle = {
    fontSize: '20px',
    fontWeight: 'bold',
    marginBottom: '20px',
    color: '#333',
  }

  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
    gap: '20px',
    marginBottom: '30px',
  }

  const cardStyle = {
    background: '#fafafa',
    borderRadius: '8px',
    padding: '15px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  }

  const cardTitleStyle = {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#666',
    marginBottom: '10px',
  }

  const imageStyle = {
    width: '100%',
    borderRadius: '8px',
    border: '1px solid #ddd',
  }

  const errorStyle = {
    color: '#f44336',
    fontSize: '14px',
    padding: '20px',
    textAlign: 'center',
  }

  const partsListStyle = {
    maxHeight: '400px',
    overflowY: 'auto',
  }

  const partItemStyle = (depth) => ({
    padding: '8px 12px',
    marginLeft: `${depth * 20}px`,
    borderLeft: depth > 0 ? '2px solid #667eea' : 'none',
    marginBottom: '5px',
    cursor: 'pointer',
    transition: 'background 0.2s ease',
  })

  const getPartIndent = (depth) => {
    return '│ '.repeat(depth) + (depth > 0 ? '└─ ' : '')
  }

  return (
    <div style={containerStyle}>
      <div style={titleStyle}>📊 分割结果</div>
      
      <div style={gridStyle}>
        {/* 可视化结果 */}
        <div style={cardStyle}>
          <div style={cardTitleStyle}>可视化结果</div>
          {result.visualization && !imageError ? (
            <img
              src={`/api/v1/output/${result.visualization.split('/').pop()}`}
              alt="Visualization"
              style={imageStyle}
              onError={() => setImageError(true)}
            />
          ) : (
            <div style={errorStyle}>无法加载图像</div>
          )}
        </div>

        {/* 统计信息 */}
        <div style={cardStyle}>
          <div style={cardTitleStyle}>统计信息</div>
          <div style={{ fontSize: '14px', lineHeight: '2' }}>
            <div><strong>部件总数:</strong> {result.total_parts}</div>
            <div><strong>任务ID:</strong> {taskId}</div>
            {result.processing_time && (
              <div><strong>处理时间:</strong> {result.processing_time.toFixed(2)} 秒</div>
            )}
          </div>
        </div>
      </div>

      {/* {result.parts && result.parts.length > 0 && (
        <div style={cardTitleStyle}>部件列表</div>
      )}
      <div style={partsListStyle}>
        {result.parts && result.parts.map((part, index) => (
          <div
            key={index}
            style={partItemStyle(part.depth)}
            onClick={() => toggleExpand(index)}
            onMouseEnter={(e) => e.target.style.background = '#f0f4ff'}
            onMouseLeave={(e) => e.target.style.background = 'transparent'}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>
                {getPartIndent(part.depth)}
                <strong>{part.name}</strong>
                {part.is_residual && <span style={{ marginLeft: '5px', color: '#999' }}>[Auto-Fill]</span>}
              </span>
              <span style={{ fontSize: '12px', color: '#666' }}>
                置信度: {part.score.toFixed(2)}
              </span>
            </div>
          </div>
        ))}
      </div> */}
    </div>
  )
}

export default ResultDisplay
