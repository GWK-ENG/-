import { Trash2, Cuboid, Cone } from 'lucide-react';

export default function ControlPanel({ depth, setDepth, bevel, setBevel, color, setColor, onClear, mode, onLoadMathProblem, isWireframe, setIsWireframe, isDrawingLine, setIsDrawingLine, lineType, setLineType, auxLines, onClearLines }) {
    // 预设高亮色盘
    const presetColors = ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#8b5cf6', '#ef4444'];

    return (
        <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {/* 形状选择 */}
            <div>
                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '12px' }}>目标几何体类型</div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        className={`btn ${bevel === 0 ? 'primary' : ''}`}
                        style={{ flex: 1 }}
                        onClick={() => setBevel(0)}
                    >
                        <Cuboid size={16} /> 直柱体
                    </button>
                    <button
                        className={`btn ${bevel > 0.5 ? 'primary' : ''}`}
                        style={{ flex: 1 }}
                        onClick={() => setBevel(1)}
                    >
                        <Cone size={16} /> 锥体
                    </button>
                </div>
            </div>

            {/* 高度调节 */}
            <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '0.9rem', color: '#64748b' }}>拉伸高度 (Depth)</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155' }}>{depth.toFixed(1)}</span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="20"
                    step="0.5"
                    value={depth}
                    onChange={(e) => setDepth(Number(e.target.value))}
                    style={{ width: '100%', cursor: 'pointer', accentColor: 'var(--primary-color)' }}
                />
            </div>

            {/* 颜色选择 */}
            <div>
                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '12px' }}>材质颜色</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {presetColors.map(c => (
                        <button
                            key={c}
                            onClick={() => setColor(c)}
                            style={{
                                width: '32px', height: '32px', borderRadius: '50%', backgroundColor: c,
                                border: color === c ? '2px solid white' : '2px solid transparent',
                                cursor: 'pointer', outline: 'none', transition: 'transform 0.2s',
                                transform: color === c ? 'scale(1.1)' : 'scale(1)',
                                boxShadow: color === c ? `0 0 10px ${c}` : 'none'
                            }}
                        />
                    ))}
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        style={{
                            width: '32px', height: '32px', border: 'none', background: 'transparent',
                            cursor: 'pointer', outline: 'none', padding: 0
                        }}
                        title="自定义颜色"
                    />
                </div>
            </div>

            {/* 渲染模式 (实心 / 线框) */}
            <div>
                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '12px' }}>渲染材质</div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        className={`btn ${!isWireframe ? 'primary' : ''}`}
                        onClick={() => setIsWireframe(false)}
                        style={{ flex: 1 }}
                    >
                        实心填充
                    </button>
                    <button
                        className={`btn ${isWireframe ? 'primary' : ''}`}
                        onClick={() => setIsWireframe(true)}
                        style={{ flex: 1 }}
                    >
                        透明线框
                    </button>
                </div>
            </div>

            {/* 辅助线控制 */}
            <div>
                <div style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '12px' }}>3D 模型连线辅助</div>

                <button
                    className="btn"
                    onClick={() => setIsDrawingLine(!isDrawingLine)}
                    style={{
                        width: '100%', marginBottom: '8px',
                        backgroundColor: isDrawingLine ? 'rgba(34, 197, 94, 0.15)' : 'rgba(0,0,0,0.02)',
                        borderColor: isDrawingLine ? '#22c55e' : '#e2e8f0',
                        color: isDrawingLine ? '#15803d' : '#475569'
                    }}
                >
                    {isDrawingLine ? '✓ 连线模式已开启' : '启用空间连线模式'}
                </button>

                {isDrawingLine && (
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', fontSize: '0.85rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                            <input type="radio" name="lineType" checked={lineType === 'dashed'} onChange={() => setLineType('dashed')} /> 虚线
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                            <input type="radio" name="lineType" checked={lineType === 'solid'} onChange={() => setLineType('solid')} /> 实线
                        </label>
                    </div>
                )}

                {auxLines && auxLines.length > 0 && (
                    <button
                        className="btn"
                        onClick={onClearLines}
                        style={{ width: '100%', fontSize: '0.8rem', padding: '4px', color: '#fb923c', borderColor: 'rgba(251, 146, 60, 0.4)' }}
                    >
                        清除所有连线 ({auxLines.length})
                    </button>
                )}
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--glass-border)', margin: '4px 0' }} />

            {/* 操作按钮 */}
            {mode === 'math_problem' && (
                <div style={{ color: '#94a2b8', fontSize: '0.85rem', textAlign: 'center', marginBottom: '8px' }}>
                    当前为特定图片题型范例模式
                </div>
            )}

            {mode !== 'math_problem' && (
                <button
                    className="btn"
                    onClick={onClear}
                    style={{ width: '100%', color: '#ef4444', borderColor: 'rgba(239, 68, 68, 0.3)', backgroundColor: 'rgba(239, 68, 68, 0.05)' }}
                >
                    <Trash2 size={16} /> 重新绘制图形
                </button>
            )}

            <button
                className="btn"
                onClick={onLoadMathProblem}
                style={{ width: '100%', marginTop: '8px', color: '#db2777', borderColor: '#fbcfe8', backgroundColor: mode === 'math_problem' ? '#fdf2f8' : 'rgba(0,0,0,0.02)' }}
            >
                生成: 科技几何零件题
            </button>

        </div>
    );
}
