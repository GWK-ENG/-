import { useState, useRef, useEffect } from 'react';

export default function DrawingBoard({ points, onChange }) {
    const svgRef = useRef(null);
    const [cursorPos, setCursorPos] = useState(null);
    const [isClosed, setIsClosed] = useState(false);

    // 如果父级传入的points被清空，重置闭合状态
    useEffect(() => {
        if (points.length === 0) {
            setIsClosed(false);
            setCursorPos(null);
        }
    }, [points]);

    const getCoordinates = (e) => {
        if (!svgRef.current) return null;
        const rect = svgRef.current.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const handlePointerMove = (e) => {
        if (isClosed) return;
        setCursorPos(getCoordinates(e));
    };

    const handlePointerDown = (e) => {
        if (isClosed) return;
        const currentCoords = getCoordinates(e);
        if (!currentCoords) return;

        // 检查是否靠近起点（距离小于20px），且至少有3个点，可以闭合
        if (points.length >= 3) {
            const firstPoint = points[0];
            const dist = Math.hypot(firstPoint.x - currentCoords.x, firstPoint.y - currentCoords.y);
            if (dist < 20) {
                setIsClosed(true);
                setCursorPos(null);
                return;
            }
        }

        onChange([...points, currentCoords]);
    };

    const handlePointerLeave = () => {
        setCursorPos(null);
    };

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative', cursor: isClosed ? 'default' : 'crosshair' }}>
            <svg
                ref={svgRef}
                style={{ width: '100%', height: '100%', display: 'block' }}
                onPointerMove={handlePointerMove}
                onPointerDown={handlePointerDown}
                onPointerLeave={handlePointerLeave}
            >
                {/* 已绘制的多边形或折线 */}
                {points.length > 0 && (
                    <polyline
                        points={points.map(p => `${p.x},${p.y}`).join(' ')}
                        fill={isClosed ? "rgba(99, 102, 241, 0.2)" : "none"}
                        stroke="#6366f1"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                )}

                {/* 闭合的最后一条边 */}
                {isClosed && points.length > 2 && (
                    <line
                        x1={points[points.length - 1].x}
                        y1={points[points.length - 1].y}
                        x2={points[0].x}
                        y2={points[0].y}
                        stroke="#6366f1"
                        strokeWidth="3"
                        strokeLinecap="round"
                    />
                )}

                {/* 预览线条 */}
                {!isClosed && points.length > 0 && cursorPos && (
                    <line
                        x1={points[points.length - 1].x}
                        y1={points[points.length - 1].y}
                        x2={cursorPos.x}
                        y2={cursorPos.y}
                        stroke="rgba(99, 102, 241, 0.5)"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                    />
                )}

                {/* 绘制点 */}
                {points.map((p, i) => (
                    <circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={i === 0 && !isClosed && points.length >= 3 ? 6 : 4} /* 提示起始点可点击闭合 */
                        fill={i === 0 && !isClosed && points.length >= 3 ? "#ef4444" : "#ffffff"}
                        stroke="#6366f1"
                        strokeWidth="2"
                        style={{ transition: 'all 0.2s' }}
                    />
                ))}

                {/* 提示光标 */}
                {!isClosed && cursorPos && (
                    <circle cx={cursorPos.x} cy={cursorPos.y} r={3} fill="#64748b" />
                )}
            </svg>

            {/* 状态提示文字 */}
            {points.length === 0 && (
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none', color: '#94a2b8', fontSize: '0.9rem' }}>
                    点击开始绘制多边形
                </div>
            )}
            {isClosed && (
                <div style={{ position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(34, 197, 94, 0.15)', color: '#15803d', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', border: '1px solid rgba(34, 197, 94, 0.3)' }}>
                    ✓ 已闭合，正在生成 3D
                </div>
            )}
        </div>
    );
}
