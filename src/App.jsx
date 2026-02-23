import { useState } from 'react';
import GeometryViewer from './components/Scene3D/GeometryViewer';
import ControlPanel from './components/UI/ControlPanel';

function App() {
  // 共享状态：顶点集合，高度，挤出比例（用于锥体）
  const [points, setPoints] = useState([]);
  const [depth, setDepth] = useState(5);
  const [bevel, setBevel] = useState(0); // 0 = 柱体，1 = 尖顶(锥体)
  const [color, setColor] = useState('#6366f1');
  const [mode, setMode] = useState('free'); // 'free' 或 'math_problem'
  const [isWireframe, setIsWireframe] = useState(false);

  // 辅助线状态
  const [isDrawingLine, setIsDrawingLine] = useState(false);
  const [lineType, setLineType] = useState('dashed'); // 'solid' or 'dashed'
  const [auxLines, setAuxLines] = useState([]); // [{start: [x,y,z], end: [x,y,z], type}]

  const handleClear = () => {
    if (mode === 'math_problem') setMode('free');
    setPoints([]);
  };

  const handleLoadMathProblem = () => {
    setMode('math_problem');
  };

  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column' }}>

      {/* 顶部标题栏 */}
      <header className="glass-panel" style={{ padding: '16px 24px', margin: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h1 style={{ fontSize: '1.2rem', fontWeight: 600 }}>立体几何辅助生成器</h1>
        <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>3D 实时转换预览</div>
      </header>

      {/* 主工作区 - 全屏 3D */}
      <main style={{ position: 'relative', flex: 1, margin: '0 16px 16px', overflow: 'hidden', borderRadius: '16px' }}>

        {/* 悬浮控制面板 (靠左) */}
        <div className="glass-panel animate-fade-in" style={{
          position: 'absolute', top: 16, left: 16, width: '320px', zIndex: 20,
          background: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(16px)'
        }}>
          <ControlPanel
            depth={depth}
            setDepth={setDepth}
            bevel={bevel}
            setBevel={setBevel}
            color={color}
            setColor={setColor}
            onClear={handleClear}
            mode={mode}
            onLoadMathProblem={handleLoadMathProblem}
            isWireframe={isWireframe}
            setIsWireframe={setIsWireframe}
            isDrawingLine={isDrawingLine}
            setIsDrawingLine={setIsDrawingLine}
            lineType={lineType}
            setLineType={setLineType}
            auxLines={auxLines}
            onClearLines={() => setAuxLines([])}
          />
        </div>

        {/* 全屏 3D 视图层 */}
        <div style={{ width: '100%', height: '100%' }}>
          <GeometryViewer
            points={points} depth={depth} bevel={bevel} color={color} mode={mode} isWireframe={isWireframe}
            isDrawingLine={isDrawingLine} lineType={lineType}
            auxLines={auxLines} setAuxLines={setAuxLines}
            setPoints={setPoints} setMode={setMode}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
