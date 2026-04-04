import React, { useState, useEffect, useRef } from 'react'

const SegmentLog = ({ logs, loading }) => {
  const containerStyle = {
    background: '#1e1e1e',
    color: '#d4d4d4',
    borderRadius: '12px',
    padding: '20px',
    marginTop: '20px',
    maxHeight: '600px',
    overflow: 'auto',
    fontFamily: 'monospace',
    fontSize: '12px',
  }

  const stepStyle = (type) => ({
    marginBottom: '12px',
    padding: '12px',
    borderRadius: '8px',
    background: 
      type === 'vlm_detect' ? '#1a237e' : 
      type === 'vlm_suggest' ? '#283593' : 
      type === 'sam3_segment' ? '#1b5e20' : 
      type === 'residual' ? '#004d40' : 
      type === 'post_process' ? '#37474f' :
      type === 'stop' ? '#5d4037' :
      '#263238',
    borderLeft: `4px solid ${
      type === 'vlm_detect' ? '#7986cb' : 
      type === 'vlm_suggest' ? '#9fa8da' : 
      type === 'sam3_segment' ? '#66bb6a' : 
      type === 'residual' ? '#26a69a' : 
      type === 'post_process' ? '#90a4ae' :
      type === 'stop' ? '#8d6e63' :
      '#78909c'
    }`,
  })

  if (loading) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>⏳</div>
          正在处理中...
        </div>
      </div>
    )
  }

  if (!logs || logs.length === 0) {
    return (
      <div style={containerStyle}>
        <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>📝</div>
          暂无分割日志<br/>
          <small>上传图片开始分割后，这里将显示完整的调用流程</small>
        </div>
      </div>
    )
  }

  return (
    <div style={containerStyle}>
      <div style={{ 
        fontSize: '16px', 
        fontWeight: 'bold', 
        marginBottom: '15px', 
        color: '#fff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span>🔬 分割调用日志 ({logs.length} 步)</span>
        <span style={{ fontSize: '12px', color: '#888' }}>
          完整流程：VLM → SAM3 → 递归
        </span>
      </div>
      
      {logs.map((log, idx) => (
        <div key={idx} style={stepStyle(log.type)}>
          <div style={{ 
            fontWeight: 'bold', 
            marginBottom: '6px', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            flexWrap: 'wrap'
          }}>
            <span style={{ 
              background: '#37474f', 
              padding: '2px 6px', 
              borderRadius: '4px',
              fontSize: '10px'
            }}>
              #{log.step}
            </span>
            <span>{log.title}</span>
            
            {log.depth !== undefined && log.depth !== null && (
              <span style={{ 
                fontSize: '10px', 
                background: '#37474f', 
                padding: '2px 6px', 
                borderRadius: '4px',
                color: '#90a4ae'
              }}>
                Depth {log.depth}
              </span>
            )}
          </div>
          
          {log.parent && (
            <div style={{ fontSize: '11px', color: '#b0bec5', marginBottom: '4px' }}>
              父物体: {log.parent}
            </div>
          )}
          
          {log.prompt && (
            <div style={{ 
              background: '#263238', 
              padding: '6px 10px', 
              borderRadius: '4px', 
              marginTop: '6px',
              fontSize: '11px',
              color: '#90a4ae'
            }}>
              <div style={{ color: '#78909c', marginBottom: '2px' }}>📝 Prompt:</div>
              {log.prompt}
            </div>
          )}
          
          {log.result && (
            <div style={{ 
              marginTop: '6px',
              padding: '6px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              background: 
                typeof log.result === 'string' && log.result.includes('No') ? '#3e2723' :
                '#1b5e20',
              color: '#81c784'
            }}>
              <div style={{ color: '#a5d6a7', marginBottom: '2px' }}>📋 Result:</div>
              {typeof log.result === 'string' ? log.result : JSON.stringify(log.result)}
            </div>
          )}
          
          {log.reason && (
            <div style={{ 
              marginTop: '6px',
              fontSize: '11px',
              color: '#ffab91'
            }}>
              🛑 原因: {log.reason}
            </div>
          )}
          
          {log.before_count !== undefined && log.after_count !== undefined && (
            <div style={{ 
              marginTop: '6px',
              fontSize: '11px',
              color: '#81c784'
            }}>
              去重: {log.before_count} → {log.after_count} 个部件
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default SegmentLog
