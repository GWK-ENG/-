import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Environment, ContactShadows, Line, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { createShapeFromPoints, createExtrudedGeometry, createCustomMathGeometry } from '../../utils/geometryConverter';

// 动画控制器：专门处理 2D 转 3D 的视角拉伸过渡
function AnimationController({ geometry, controlsRef, mode, color, isWireframe }) {
    const groupRef = useRef();
    const [animating, setAnimating] = useState(false);
    const progressRef = useRef(0);
    const startCamPos = new THREE.Vector3(0, 20, 0); // 初始俯视 2D
    const endCamPos = new THREE.Vector3(10, 10, 15); // 最终斜视 3D

    useEffect(() => {
        // 只有在自由模式画出了新模型时触发激活动画
        if (geometry && mode === 'free') {
            setAnimating(true);
            progressRef.current = 0;
            // 锁定 orbit controls 避免用户打断运镜
            if (controlsRef.current) {
                controlsRef.current.enabled = false;
            }
        } else if (geometry && mode === 'math_problem') {
            // 特殊题目模式直接展示即可
            if (controlsRef.current) controlsRef.current.object.position.copy(endCamPos);
            if (groupRef.current) groupRef.current.scale.y = 1;
        }
    }, [geometry, mode, controlsRef]);

    useFrame((state, delta) => {
        if (!animating) return;

        progressRef.current += delta * 0.8; // 动画速度，约 1.25s
        const t = Math.min(progressRef.current, 1);

        // 使用 easing function 让动画更丝滑 (easeOutCubic)
        const easeT = 1 - Math.pow(1 - t, 3);

        // 1. 摄像机球形插值移位
        state.camera.position.lerpVectors(startCamPos, endCamPos, easeT);
        state.camera.lookAt(0, 0, 0);

        // 2. 几何体 Y 轴拉伸
        if (groupRef.current) {
            groupRef.current.scale.y = 0.01 + easeT * 0.99; // 从扁平变成立体
        }

        if (t >= 1) {
            setAnimating(false);
            if (controlsRef.current) {
                controlsRef.current.enabled = true; // 恢复鼠标控制
                controlsRef.current.target.set(0, 0, 0);
            }
        }
    });

    return (
        <group ref={groupRef}>
            {geometry && (
                <mesh castShadow receiveShadow geometry={geometry}>
                    <meshStandardMaterial
                        color={mode === 'math_problem' ? '#db2777' : color}
                        roughness={0.2}
                        metalness={0.1}
                        transparent={true}
                        opacity={isWireframe ? 0.8 : 0.9}
                        wireframe={isWireframe}
                    />
                </mesh>
            )}
        </group>
    );
}

// 在绘制阶段监听鼠标与地面的交点
function DrawingPlane({ points, setPoints, cursorPos, setCursorPos }) {
    const handlePointerMove = (e) => {
        setCursorPos(e.point);
    };

    const handleClick = (e) => {
        e.stopPropagation();
        if (points.length >= 3) {
            const firstPoint = points[0];
            const dist = firstPoint.distanceTo(e.point);
            if (dist < 1.0) { // 如果点击靠近起点则闭合生成
                // 触发闭合时，由于传入的点已经够生成表面，我们其实通过父级传参直接就有了 geometry
                // 为了让转换器能开始工作，我们可以重新设置一下 points 触发重新渲染
                // 但是实际上 geometryConverter 要求 points 闭合，我们可以不增加额外的点，直接标记？
                // 修改：geometryConverter 只要检测到 >= 3 个点就会自动生成！由于我们在绘制时控制不要生成，我们可以在父组件控制
                // 真正的 "闭合" = 让父组件的 points 成为最终正式的数据并进入“已闭合”状态
                return;
            }
        }
        setPoints([...points, e.point.clone()]);
    };

    return (
        <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.01, 0]}
            onPointerMove={handlePointerMove}
            onClick={handleClick}
            onPointerOut={() => setCursorPos(null)}
            visible={false} // 隐形画布
        >
            <planeGeometry args={[100, 100]} />
            <meshBasicMaterial transparent opacity={0} />
        </mesh>
    );
}

export default function GeometryViewer({ points, depth, bevel, color, mode, isWireframe, isDrawingLine, lineType, auxLines, setAuxLines, setPoints, setMode }) {
    const orbitRef = useRef();
    const [selectedNodes, setSelectedNodes] = useState([]); // 存储当前选中的 0-2 个坐标点

    // 3D 绘图模式交互状态
    const [isClosed, setIsClosed] = useState(false);
    const [cursorPos, setCursorPos] = useState(null);

    // 同步重置状态
    useEffect(() => {
        if (points.length === 0) setIsClosed(false);
    }, [points]);

    // 生成几何体 (仅在非绘图模式，或者已经闭合时生成)
    const geometry = useMemo(() => {
        if (mode === 'math_problem') return createCustomMathGeometry();
        if (!isClosed || !points || points.length < 3) return null;
        const shape = createShapeFromPoints(points);
        if (!shape) return null;
        return createExtrudedGeometry(shape, depth, bevel);
    }, [points, depth, bevel, mode, isClosed]);

    // 提取模型特征顶点作为拾取热区
    const interactableVertices = useMemo(() => {
        if (!geometry) return [];
        const positions = geometry.attributes.position.array;
        const pts = [];
        // 去重逻辑：寻找不重复的空间点
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            const z = positions[i + 2];
            // 剔除非常相近的点
            const isDuplicate = pts.some(p => Math.abs(p[0] - x) < 0.01 && Math.abs(p[1] - y) < 0.01 && Math.abs(p[2] - z) < 0.01);
            if (!isDuplicate) {
                pts.push([x, y, z]);
            }
        }
        return pts;
    }, [geometry]);

    // 处理连线模式切换：清理当前暂存点
    useEffect(() => {
        if (!isDrawingLine) setSelectedNodes([]);
    }, [isDrawingLine]);

    const handleVertexClick = (e, vertexPos) => {
        if (!isDrawingLine) return;
        e.stopPropagation(); // 阻止点击穿透到 OrbitControls

        const newSelected = [...selectedNodes, vertexPos];
        if (newSelected.length === 2) {
            // 两点成线
            setAuxLines(prev => [...prev, {
                start: newSelected[0],
                end: newSelected[1],
                type: lineType
            }]);
            setSelectedNodes([]); // 画完清空当前选区
        } else {
            setSelectedNodes(newSelected);
        }
    };

    const yOffset = mode === 'math_problem' ? 0 : depth / 2;
    const isDrawingBase = mode === 'free' && !isClosed;

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>

            {/* 操作提示层 */}
            <div style={{ position: 'absolute', top: 16, right: 16, zIndex: 10, color: '#475569', fontSize: '0.8rem', pointerEvents: 'none', textAlign: 'right' }}>
                {isDrawingBase ? (
                    <p style={{ color: '#ef4444' }}>正在网格上点击绘制底面...</p>
                ) : (
                    <>
                        <p>鼠标左键：旋转</p>
                        <p>鼠标右键：平移</p>
                        <p>滚轮：缩放</p>
                    </>
                )}
            </div>

            {/* 如果正在全屏绘图，强制把相机挂载到正上方 */}
            <Canvas camera={{ position: isDrawingBase ? [0, 20, 0] : [10, 10, 15], fov: 45 }} shadows>
                {/* 灯光配置 */}
                <ambientLight intensity={0.5} />
                <directionalLight
                    position={[10, 20, 10]}
                    intensity={1}
                    castShadow
                    shadow-mapSize={[1024, 1024]}
                />
                <pointLight position={[-10, -10, -10]} intensity={0.5} />

                {/* 核心物体绘制及入场动画 */}
                <group position={[0, yOffset, 0]}>
                    <AnimationController geometry={geometry} controlsRef={orbitRef} mode={mode} color={color} isWireframe={isWireframe} />

                    {/* 渲染可交互顶点热区 */}
                    {isDrawingLine && interactableVertices.map((v, idx) => {
                        const isSelected = selectedNodes.some(s => s[0] === v[0] && s[1] === v[1] && s[2] === v[2]);
                        return (
                            <Sphere
                                args={[0.3, 16, 16]}
                                position={v}
                                key={idx}
                                onClick={(e) => handleVertexClick(e, v)}
                                onPointerOver={() => { document.body.style.cursor = 'crosshair'; }}
                                onPointerOut={() => { document.body.style.cursor = 'default'; }}
                            >
                                <meshBasicMaterial color={isSelected ? "#10b981" : "#fcd34d"} transparent opacity={isSelected ? 0.9 : 0.5} />
                            </Sphere>
                        )
                    })}

                    {/* 渲染辅助线 */}
                    {auxLines.map((line, idx) => (
                        <Line
                            key={`line-${idx}`}
                            points={[line.start, line.end]}
                            color="#10b981"
                            lineWidth={3}
                            dashed={line.type === 'dashed'}
                            dashSize={0.5}
                            gapSize={0.5}
                        />
                    ))}
                </group>

                {/* 进行中的底部画板图纸反馈 */}
                {isDrawingBase && (
                    <group>
                        <DrawingPlane points={points} setPoints={setPoints} cursorPos={cursorPos} setCursorPos={setCursorPos} />

                        {/* 已追踪的点与线 */}
                        {points.map((p, idx) => (
                            <Sphere args={[0.15, 16, 16]} position={p} key={`pt-${idx}`}>
                                <meshBasicMaterial color={idx === 0 && points.length >= 3 ? "#ef4444" : "#6366f1"} />
                            </Sphere>
                        ))}
                        {points.length > 1 && (
                            <Line points={points} color="#6366f1" lineWidth={3} />
                        )}

                        {/* 动态光标连线 (如果接近闭合给绿色提示) */}
                        {cursorPos && points.length > 0 && (
                            <Line
                                points={[points[points.length - 1], cursorPos]}
                                color={points.length >= 3 && points[0].distanceTo(cursorPos) < 1.0 ? "#10b981" : "#6366f1"}
                                lineWidth={2} dashed dashSize={0.2} gapSize={0.2}
                            />
                        )}
                        {/* 用户正在画点击点，如果距离第一个点特别近，绘制闭合的热区 */}
                        {isDrawingBase && points.length >= 3 && (
                            <Sphere
                                args={[0.8, 16, 16]}
                                position={points[0]}
                                onClick={(e) => { e.stopPropagation(); setIsClosed(true); setCursorPos(null); }}
                                onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
                                onPointerOut={() => { document.body.style.cursor = 'crosshair'; }}
                            >
                                <meshBasicMaterial color="#ef4444" transparent opacity={0.3} />
                            </Sphere>
                        )}
                    </group>
                )}

                {/* 网格辅助与地面阴影 */}
                <Grid
                    infiniteGrid
                    fadeDistance={50}
                    sectionColor="#cbd5e1"
                    cellColor="#f1f5f9"
                    position={[0, -0.01, 0]}
                />

                <ContactShadows position={[0, 0, 0]} opacity={0.2} scale={20} blur={2} far={10} />

                {/* 刚开始处于画图状态时关闭轨道控制防止捣乱 */}
                <OrbitControls ref={orbitRef} makeDefault enableRotate={!isDrawingLine && !isDrawingBase} enablePan={!isDrawingLine && !isDrawingBase} />
            </Canvas>

            {isDrawingBase && points.length === 0 && (
                <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none', color: '#94a2b8', textAlign: 'center' }}>
                    <h3>开始绘制底面多边形</h3>
                    <p style={{ fontSize: '0.9rem', marginTop: 8 }}>请在 3D 网格中心区域点击描点（至少 3 个点，最后点击红点闭合）</p>
                </div>
            )}

            {mode === 'math_problem' && (
                <div style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 10, color: '#db2777', fontSize: '0.9rem', pointerEvents: 'none', background: 'rgba(253, 242, 248, 0.9)', padding: '8px 16px', borderRadius: '8px', border: '1px solid #fbcfe8', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
                    科技兴趣小组 3D 打印多面体零件
                </div>
            )}
        </div>
    );
}
