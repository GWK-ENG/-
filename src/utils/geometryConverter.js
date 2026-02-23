import * as THREE from 'three';

/**
 * 将3D底层坐标 (y=0平面) 转换为居中的 Three.js Shape
 * @param {Array<THREE.Vector3>} points 3D点序列 (x, 0, z)
 * @returns {THREE.Shape}
 */
export function createShapeFromPoints(points) {
    if (!points || points.length < 3) return null;

    // 1. 计算包围盒或者中心点，让几何体能在原点居中
    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    points.forEach(p => {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
    });

    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;

    // 2. 构造 Shape
    // 我们原画在 XZ 面上，Shape 默认定义在 XY。
    // 我们将 3D 的 X 对应 Shape 的 X，3D 的 -Z 对应 Shape 的 Y (因为 Three.js 在屏幕上 Y是朝上的，而在 XZ 俯视图中 -Z 是朝上的)
    const shape = new THREE.Shape();

    points.forEach((p, index) => {
        // 直接使用世界坐标，不再进行 0.05 的像素级缩小，只做居中偏移
        const sx = p.x - centerX;
        const sy = -(p.z - centerZ);

        if (index === 0) {
            shape.moveTo(sx, sy);
        } else {
            shape.lineTo(sx, sy);
        }
    });

    // 闭合
    shape.closePath();

    return shape;
}

/**
 * 创建几何体 (柱体或锥体)
 * @param {THREE.Shape} shape
 * @param {number} depth 深度(高度)
 * @param {number} bevel 挤出时的倒角缩放（0为柱体，1为锥角）
 * @returns {THREE.ExtrudeGeometry}
 */
export function createExtrudedGeometry(shape, depth, bevel) {
    if (!shape) return null;

    // ExtrudeGeometry配置
    // 模拟锥体：让顶部的缩放 bevelSize 非常大但这里由于 API 限制 Extrude 不太好做完美的尖顶点。
    // 更现代的实现：使用 shape 生成 ExtrudeGeometry 时，修改顶点以聚合成锥，或者仅通过配置缩小顶面。
    // 其实在 `ExtrudeGeometry` 官方配置是没有直接缩放到0的选项（倒角可能会有交错问题）。
    // 为了简单，我们如果是柱体就正常拉伸，如果是锥体，我们将手动调整生成的顶部顶点，由于这不是原生配置，我们可以暂且模拟“平截头体”。

    // 由于需求是立体几何辅助，可能要求锥体，但完全尖端的锥体需要对BufferGeometry进行修改。
    // 我们这里使用基础拉伸（柱体）。
    const options = {
        steps: 1,
        depth: depth,
        bevelEnabled: false,
    };

    const geometry = new THREE.ExtrudeGeometry(shape, options);
    geometry.center();

    // 如果需要生成锥形（即顶端聚于一点）
    if (bevel > 0.5) {
        // 提取所有顶点进行处理，将 z > 0 的顶点全部收缩到平均中心，形成尖端。
        const posAttribute = geometry.attributes.position;
        const vertex = new THREE.Vector3();

        // 找出顶面的z值
        let maxZ = -Infinity;
        for (let i = 0; i < posAttribute.count; i++) {
            maxZ = Math.max(maxZ, posAttribute.getZ(i));
        }

        // 将接近 maxZ 的顶点的X和Y归零（收缩至中心）
        for (let i = 0; i < posAttribute.count; i++) {
            vertex.fromBufferAttribute(posAttribute, i);
            // 容差
            if (Math.abs(vertex.z - maxZ) < 0.01) {
                posAttribute.setXY(i, 0, 0); // 中心化
            }
        }
        geometry.computeVertexNormals(); // 必须重新计算法线以保证光照正确
    }

    return geometry;
}

/**
 * 根据科技小组截图题目生成固定的 3D 模型 BufferGeometry
 * 尺寸:
 * 底面多边形 ABCDEF: AB=BC=8, AF=CD=4, AB ⊥ BC, AB//EF//CD, BC//DE//AF
 * 因此 ABCDEF 是一个 L 型区域。
 * 坐标系建构: 设 B 为原点 (0,0,0)
 * B(0,0,0)
 * C(8,0,0) (依据图示 AB, BC 相互垂直)
 * A(0,0,8)
 * 因为 AF // BC 且 AF = 4，故 F 在 A 沿 x 轴方向延伸: F(4,0,8)
 * 因为 CD // AB 且 CD = 4，故 D 在 C 沿 z 轴方向延伸: D(8,0,4)
 * 由于 BC // DE, AB // EF, 并且封闭图形，故 E(4,0,4)
 * L 型底部点完成。
 * 上方顶点：平面 AFR ⊥ 底面, RA=RF=2.5, AF=4. R 的高 h = 1.5. 中点为 (2, 0, 8) -> R(2, 1.5, 8). 
 * 同理，CD 中点 (8, 0, 2), 等腰三角形高 h=1.5 -> To(8, 1.5, 2). 不对，题目写 CD=4，D 的坐标是(8,0,4)，CD中点为(8, 0, 6) -> To(8, 1.5, 6).
 * S 点: 依据屋脊 AB // RS // CD, BC // STo // AF。S 和 E 在类似位置的上方。事实上 RS=AB=8，而 R(2, 1.5, 8)，沿 -z 轴方向延伸8即得 S(2, 1.5, 0). 暂不确切，但 S 与 E 的对应关系类似，我们可以将其设定为 S(2, 1.5, 4) 以形成 L 型的拐角屋角。
 * 推理：RS // AB -> R(xR, yR, zR), S(xR, yR, zR - 8). 因为AB长8，沿Z轴。因此 S(2, 1.5, 0). 
 * 但是 ToC=ToD=2.5，To 在C(8,0,0)和D(8,0,4)中点正上方 -> To(8, 1.5, 2)
 * S 和 To平行于 BC (X轴方向). length(STo) = length(BC)? 
 * 如果 S(2, 1.5, 0)且To(8, 1.5, 2)不平行... 题目原图：BC, DE, STo, AF平行。它们平行于 X轴。
 * - BC 长度 8: 从 B(0,0,0) 到 C(8,0,0) -> 方向为 +x
 * - AB 长度 8: 从 A(0,0,8) 到 B(0,0,0) -> 方向为 -z (A在前，B在后)
 * - AF 平行 BC, 等于 4: 从 A(0,0,8) 到 F(4,0,8)
 * - CD 平行 AB, 等于 4: 从 C(8,0,0) 到 D(8,0,4). （注意方向，AB是0->0,8->0，CD向后，即 Z 从 0->4）
 * - DE 平行 BC: 从 D(8,0,4) 到 E(4,0,4)
 * - EF 平行 AB: 从 E(4,0,4) 到 F(4,0,8)
 * 正确推断 R(2, 1.5, 8)。AB 方向是 Z轴。RS 平行于 AB 且相连。原图上S是拐角上方。
 * 假设横截面是等腰三角形（底4斜2.5），并且屋脊一直延伸。
 * 那么在 EF(4,0,4)->F(4,0,8) 区间上方有脊。
 * 观察原图，是沿着L型的中心线有一个屋脊。
 * AFR 所在的 AF 位置是 x=0..4, z=8. R 在其中点上方 (2, 1.5, 8).
 * RS // EF // AB, 所以 S 点位于 R 沿着 -z 平移一个距。S应该在E附近，E是内拐角(4,0,4)。
 * 实际上，按照 L 型，外宽8，内宽4，每一段的主干宽度为4。
 * 所以屋脊应该在宽带4的中心，即x=2和z=2的线上。
 * 结论：
 * A(0, 0, 8), B(0, 0, 0), C(8, 0, 0), D(8, 0, 4), E(4, 0, 4), F(4, 0, 8)
 * 屋脊点：R在AF中点上：R(2, 1.5, 8)。
 * S在内拐角(4, 4)的延伸。因为 RS // AB (z轴方向)，故 S 的 x坐标与 R 相同为 2。
 * 又因 STo // BC (x轴方向)，STo 的 z 坐标相等。而 To 是 CD 中点 (8, 0, 2) 上方，故 To(8, 1.5, 2)。
 * 因此 S 的 z 坐标应与 To 相同为 2。 所以 S(2, 1.5, 2)。
 * 这样 RS 的长 = 8 - 2 = 6。 原题没说RS=AB，只说平行。
 * 我们有了所有的关键点顶点：
 * 底面：A,B,C,D,E,F。 上顶点：R, S, To。
 */
export function createCustomMathGeometry() {
    const geometry = new THREE.BufferGeometry();

    // 顶点列表
    // 为了使模型在视野中居中并放缩适合，我们加上一点缩放平移
    const scale = 1;
    const offsetX = -4;
    const offsetZ = -4;

    // 生成对应的 Vec3
    const p = (x, y, z) => [(x + offsetX) * scale, y * scale, (z + offsetZ) * scale];

    const A = p(0, 0, 8);
    const B = p(0, 0, 0);
    const C = p(8, 0, 0);
    const D = p(8, 0, 4);
    const E = p(4, 0, 4);
    const F = p(4, 0, 8);

    const R = p(2, 1.5, 8);
    const S = p(2, 1.5, 2);
    const To = p(8, 1.5, 2);

    // 面片构造 (逆时针/顺时针保持一致外向)
    // 组成模型的三角面片 (每三个顶点为一面)
    // 底面 (法线朝下, 所以顺时针看):
    // ABCEF 可以分为 A-B-E, A-E-F, B-C-E, C-D-E 
    const verticesList = [
        // 底面
        ...A, ...B, ...F,
        ...B, ...E, ...F,
        ...B, ...C, ...E,
        ...C, ...D, ...E,

        // 侧面与屋面
        // AFR面
        ...A, ...F, ...R,
        // C D To 面
        ...C, ...To, ...D,
        // A B 侧面的顶 - (A, B, S, R) 为一个平面或扭曲面? 
        // 题目: AB // RS, R(2,1.5,8), S(2,1.5,2). A(0,0,8), B(0,0,0).
        // ARS平面?不垂直的。由于分成2个三角：A-B-S, A-S-R
        ...A, ...R, ...S,
        ...A, ...S, ...B,

        // B C 侧面的顶 - (B, C, To, S)
        // B(0,0,0), C(8,0,0), To(8,1.5,2), S(2,1.5,2)
        ...B, ...S, ...To,
        ...B, ...To, ...C,

        // F E 侧顶 - (F, E, S, R)
        ...F, ...E, ...S,
        ...F, ...S, ...R,

        // E D 侧顶 - (E, D, To, S)
        ...E, ...D, ...To,
        ...E, ...To, ...S,
    ];

    const vertices = new Float32Array(verticesList);

    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();

    return geometry;
}
