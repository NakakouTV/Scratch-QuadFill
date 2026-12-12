const W = 480, H = 360;

function mulberry32(a) {
    return function() { let t = a += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function quadMetrics(pts) {
    // Returns { convexCCW, minAngleDeg, minWidth }
    let minAngle = 180;
    let minWidth = Infinity;
    for (let i = 0; i < 4; i++) {
        const prev = pts[(i + 3) & 3], cur = pts[i], next = pts[(i + 1) & 3];
        const ax = prev[0] - cur[0], ay = prev[1] - cur[1];
        const bx = next[0] - cur[0], by = next[1] - cur[1];
        const cross = bx * ay - by * ax; // wait: CCW edge cur->next is b, prev->cur is -a; cross(-a, b) = (-ax)*by - (-ay)*bx = ay*bx - ax*by > 0
        if (cross <= 1e-4) return { convexCCW: false, minAngleDeg: 0, minWidth: 0 };
        const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
        if (la < 1e-4 || lb < 1e-4) return { convexCCW: false, minAngleDeg: 0, minWidth: 0 };
        const cosA = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (la * lb)));
        const deg = Math.acos(cosA) * 180 / Math.PI;
        if (deg < minAngle) minAngle = deg;
        // Altitude from opposite vertices to edge cur->next
        const eLen = lb;
        let maxH = 0;
        for (let k = 0; k < 4; k++) {
            const dIn = (bx * (pts[k][1] - cur[1]) - by * (pts[k][0] - cur[0])) / eLen;
            if (dIn > maxH) maxH = dIn;
        }
        if (maxH < minWidth) minWidth = maxH;
    }
    return { convexCCW: true, minAngleDeg: minAngle, minWidth };
}

function makeCCW(pts) {
    let area = 0;
    for (let i = 0; i < 4; i++) {
        const a = pts[i], b = pts[(i + 1) & 3];
        area += a[0] * b[1] - b[0] * a[1];
    }
    return area < 0 ? [pts[0], pts[3], pts[2], pts[1]] : pts;
}

function genStandardSuite(rng, n, rMin, rMax) {
    const out = [];
    while (out.length < n) {
        const r = rMin + rng() * (rMax - rMin);
        const cx = (rng() - 0.5) * Math.max(20, 420 - r * 2);
        const cy = (rng() - 0.5) * Math.max(20, 300 - r * 2);
        const ang = [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2].sort((a, b) => a - b);
        const pts = ang.map(a => {
            const sc = 0.65 + rng() * 0.35;
            return [+(cx + Math.cos(a) * r * sc).toFixed(2), +(cy + Math.sin(a) * r * (0.45 + rng() * 0.55) * sc).toFixed(2)];
        });
        const m = quadMetrics(pts);
        if (m.convexCCW && m.minAngleDeg >= 10 && m.minWidth >= 2) out.push(pts);
    }
    return out;
}

function genTaperedSuite(rng, n) {
    const out = [];
    while (out.length < n) {
        const cx = (rng() - 0.5) * 200, cy = (rng() - 0.5) * 140;
        const len = 25 + rng() * 110, w1 = 15 + rng() * 60, w2 = 2.5 + rng() * 10;
        const th = rng() * Math.PI * 2;
        const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
        const pts = makeCCW([
            [+(cx - ux * len * 0.5 - vx * w1 * 0.5).toFixed(2), +(cy - uy * len * 0.5 - vy * w1 * 0.5).toFixed(2)],
            [+(cx - ux * len * 0.5 + vx * w1 * 0.5).toFixed(2), +(cy - uy * len * 0.5 + vy * w1 * 0.5).toFixed(2)],
            [+(cx + ux * len * 0.5 + vx * w2 * 0.5).toFixed(2), +(cy + uy * len * 0.5 + vy * w2 * 0.5).toFixed(2)],
            [+(cx + ux * len * 0.5 - vx * w2 * 0.5).toFixed(2), +(cy + uy * len * 0.5 - vy * w2 * 0.5).toFixed(2)],
        ]);
        const m = quadMetrics(pts);
        if (m.convexCCW && m.minAngleDeg >= 10 && m.minWidth >= 2) out.push(pts);
    }
    return out;
}

function genAxisRectSuite(rng, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
        const w = 3 + rng() * 160, h = 3 + rng() * 120;
        const x = (rng() - 0.5) * (420 - w) - w * 0.5;
        const y = (rng() - 0.5) * (300 - h) - h * 0.5;
        out.push(makeCCW([
            [+x.toFixed(2), +y.toFixed(2)],
            [+(x + w).toFixed(2), +y.toFixed(2)],
            [+(x + w).toFixed(2), +(y + h).toFixed(2)],
            [+x.toFixed(2), +(y + h).toFixed(2)],
        ]));
    }
    return out;
}

function genThinDegen(rng, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
        const cx = (rng() - 0.5) * 200, cy = (rng() - 0.5) * 140;
        const len = 25 + rng() * 120, w = 0.8 + rng() * 1.2;
        const th = rng() * Math.PI * 2;
        const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
        out.push(makeCCW([
            [+(cx - ux * len * 0.5 - vx * w * 0.5).toFixed(2), +(cy - uy * len * 0.5 - vy * w * 0.5).toFixed(2)],
            [+(cx + ux * len * 0.5 - vx * w * 0.5).toFixed(2), +(cy + uy * len * 0.5 - vy * w * 0.5).toFixed(2)],
            [+(cx + ux * len * 0.5 + vx * w * 0.5).toFixed(2), +(cy + uy * len * 0.5 + vy * w * 0.5).toFixed(2)],
            [+(cx - ux * len * 0.5 + vx * w * 0.5).toFixed(2), +(cy - uy * len * 0.5 + vy * w * 0.5).toFixed(2)],
        ]));
    }
    return out;
}

function genSharpDegen(rng, n) {
    const out = [];
    while (out.length < n) {
        const cx = (rng() - 0.5) * 180, cy = (rng() - 0.5) * 120;
        const len = 60 + rng() * 80, w = 6 + rng() * 12;
        const th = rng() * Math.PI * 2;
        const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
        const pts = makeCCW([
            [+(cx - ux * len * 0.75).toFixed(2), +(cy - uy * len * 0.75).toFixed(2)],
            [+(cx + ux * len * 0.1 - vx * w * 0.5).toFixed(2), +(cy + uy * len * 0.1 - vy * w * 0.5).toFixed(2)],
            [+(cx + ux * len * 0.25).toFixed(2), +(cy + uy * len * 0.25).toFixed(2)],
            [+(cx + ux * len * 0.1 + vx * w * 0.5).toFixed(2), +(cy + uy * len * 0.1 + vy * w * 0.5).toFixed(2)],
        ]);
        const m = quadMetrics(pts);
        if (m.convexCCW && m.minAngleDeg >= 5 && m.minAngleDeg < 10) out.push(pts);
    }
    return out;
}

function rasterizeStrokes(strokes, mask) {
    let drawn = 0;
    for (let s = 0; s < strokes.length; s++) {
        const [d, x0, y0, x1, y1] = strokes[s];
        const off = (d === 1 || d === 3) ? 0.5 : 0;
        const fx0 = x0 + off + 240, fy0 = 180 - (y0 + off);
        const fx1 = x1 + off + 240, fy1 = 180 - (y1 + off);
        const r = d * 0.5, r2 = r * r;
        const minX = Math.max(0, Math.floor(Math.min(fx0, fx1) - r));
        const maxX = Math.min(W - 1, Math.ceil(Math.max(fx0, fx1) + r));
        const minY = Math.max(0, Math.floor(Math.min(fy0, fy1) - r));
        const maxY = Math.min(H - 1, Math.ceil(Math.max(fy0, fy1) + r));
        const fdx = fx1 - fx0, fdy = fy1 - fy0;
        const len2 = fdx * fdx + fdy * fdy;
        const invLen2 = len2 > 1e-12 ? 1 / len2 : 0;
        for (let py = minY; py <= maxY; py++) {
            const wy = py + 0.5 - fy0;
            const row = py * W;
            for (let px = minX; px <= maxX; px++) {
                const wx = px + 0.5 - fx0;
                let t = invLen2 > 0 ? (wx * fdx + wy * fdy) * invLen2 : 0;
                if (t < 0) t = 0; else if (t > 1) t = 1;
                const ex = wx - t * fdx, ey = wy - t * fdy;
                if (ex * ex + ey * ey <= r2) {
                    mask[row + px] = 1;
                    drawn++;
                }
            }
        }
    }
    return drawn;
}

function checkQuadV2(mask, pts, opts = {}) {
    const innerMargin = opts.innerMargin ?? 0.5;
    const overThr = opts.overThreshold ?? 1.05;
    const maxOverLimit = opts.maxOverLimit ?? 1.50;
    const overRatioLimit = opts.overAreaRatioLimit ?? 0.005;

    const ex = [], ey = [], elen = [];
    let area2 = 0;
    for (let i = 0; i < 4; i++) {
        const j = (i + 1) & 3;
        const dx = pts[j][0] - pts[i][0];
        const dy = pts[j][1] - pts[i][1];
        ex.push(dx); ey.push(dy); elen.push(Math.hypot(dx, dy) || 1);
        area2 += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
    }
    const polyArea = Math.max(1, Math.abs(area2) * 0.5);

    const fx = pts.map(p => p[0] + 240);
    const fy = pts.map(p => 180 - p[1]);
    const minX = Math.max(0, Math.floor(Math.min(...fx)) - 6);
    const maxX = Math.min(W - 1, Math.ceil(Math.max(...fx)) + 6);
    const minY = Math.max(0, Math.floor(Math.min(...fy)) - 6);
    const maxY = Math.min(H - 1, Math.ceil(Math.max(...fy)) + 6);

    let missInner = 0, overCount = 0, maxOver = 0;
    for (let py = minY; py <= maxY; py++) {
        const sy = 180 - (py + 0.5);
        const row = py * W;
        for (let px = minX; px <= maxX; px++) {
            const sx = px + 0.5 - 240;
            const drawn = mask[row + px] > 0;
            let minSignedIn = Infinity;
            for (let i = 0; i < 4; i++) {
                const dIn = (ex[i] * (sy - pts[i][1]) - ey[i] * (sx - pts[i][0])) / elen[i];
                if (dIn < minSignedIn) minSignedIn = dIn;
            }
            if (minSignedIn >= innerMargin) {
                if (!drawn) missInner++;
            } else if (minSignedIn < 0 && drawn) {
                let minD2 = Infinity;
                for (let i = 0; i < 4; i++) {
                    const vx = sx - pts[i][0], vy = sy - pts[i][1];
                    const l2 = ex[i] * ex[i] + ey[i] * ey[i];
                    let t = l2 > 1e-12 ? (vx * ex[i] + vy * ey[i]) / l2 : 0;
                    if (t < 0) t = 0; else if (t > 1) t = 1;
                    const dx = vx - t * ex[i], dy = vy - t * ey[i];
                    const d2 = dx * dx + dy * dy;
                    if (d2 < minD2) minD2 = d2;
                }
                const dist = Math.sqrt(minD2);
                if (dist > maxOver) maxOver = dist;
                if (dist > overThr) overCount++;
            }
        }
    }

    const pass =
        missInner === 0 &&
        maxOver <= maxOverLimit &&
        overCount <= Math.floor(polyArea * overRatioLimit);

    return { pass, missInner, overCount, maxOver, polyArea };
}


// Scratch VM 15.2.0: inject a call with eight variable reporters into the in-memory copy.
function measure(vm,renderer,bench) {
    const rt=vm.runtime, target=rt.targets.find(t=>t.getName()==='quadFiller');
    const blocks=target.blocks, blockCount=Object.keys(blocks._blocks).length;
 const quadProto=Object.values(blocks._blocks).find(b=>b.opcode==='procedures_prototype'&&b.mutation.proccode.startsWith('四角形 '));
    const argIds = JSON.parse(quadProto.mutation.argumentids);
    const callId = 'bench_call_quad';
    const inputs = {}, varObjs = [];
    for (let k = 0; k < 8; k++) {
        const vid = 'bench_var_' + k;
        const vname = '__bq_' + k;
        const vObj = target.lookupOrCreateVariable(vid, vname);
        varObjs.push(vObj);
        const bid = 'bench_vget_' + k;
        blocks.createBlock({
            id: bid, opcode: 'data_variable', inputs: {},
            fields: { VARIABLE: { name: 'VARIABLE', value: vname, id: vObj.id } },
            next: null, parent: callId, shadow: false, topLevel: false
        });
        inputs[argIds[k]] = { name: argIds[k], block: bid, shadow: bid };
    }
    blocks.createBlock({ id: callId, opcode: 'procedures_call', inputs, fields: {}, next: null, parent: null, shadow: false, topLevel: true, mutation: Object.assign({}, quadProto.mutation) });
    rt.currentStepTime = 100000;


    if (bench) {
        const faces=genStandardSuite(mulberry32(20261212),250,6,140).map(q=>q.flat());
        const gl=renderer.gl, util={target};
        function batch() {
            const start=performance.now();
            rt._primitives.pen_clear({},util);
            for(const coords of faces) {
                for(let k=0;k<8;k++) varObjs[k].value=coords[k];
                const thread=rt._pushThread(callId,target);
                thread.stackFrames[0].warpMode=true;
                rt.sequencer.stepThread(thread);
                rt.threads=rt.threads.filter(t=>t!==thread);
                if(thread.stack.length) throw Error('unfinished');
            }
            const submitted=performance.now()-start;
            renderer.draw();
            gl.finish();
            return [submitted,performance.now()-start];
        }
        for(let i=0;i<10;i++) batch();
        return Array.from({length:50},batch);
    }
    let log=[];
    const traces={};
    renderer.getFencedPositionOfDrawable=(_,pos)=>pos;
    renderer.penLine=(_,a,...xy)=>log.push([a.diameter,...xy]);
    renderer.penPoint=(_,a,x,y)=>log.push([a.diameter,x,y,x,y]);
    const rng = mulberry32(20261212);
    const N = 500;
    const stdSuites = {
        Mixed:    genStandardSuite(rng, N, 6, 140),
        Small:    genStandardSuite(rng, N, 5, 22),
        Large:    genStandardSuite(rng, N, 70, 150),
        Tapered:  genTaperedSuite(rng, N),
        AxisRect: genAxisRectSuite(rng, N),
    };
    const degenSuites = {
        Thin:       genThinDegen(rng, 250),
        SharpSpike: genSharpDegen(rng, 250),
    };

    const mask = new Uint8Array(W * H);
    const rots = [0, 1, 2, 3];

    let stdFail = 0, stdTotal = 0, stdMissPx = 0, stdOverPx = 0, stdMaxOver = 0;
    let degFail = 0, degTotal = 0, degMissPx = 0, degMaxOver = 0;
    const suiteStats = {};

    function evalSuite(name, quads, isDegen) {
        let fails = 0, missPx = 0, overPx = 0, maxOv = 0, stSum = 0, pxSum = 0;
        for (const rot of rots) {
            for (let i = 0; i < quads.length; i++) {
                const q = quads[i];
                const rq = [q[rot], q[(rot + 1) & 3], q[(rot + 2) & 3], q[(rot + 3) & 3]];
                log = [];
                for (let k = 0; k < 4; k++) {
                    varObjs[k * 2].value = rq[k][0];
                    varObjs[k * 2 + 1].value = rq[k][1];
                }
                const thread = rt._pushThread(callId, target);
                thread.stackFrames[0].warpMode = true;
                rt.sequencer.stepThread(thread);
                rt.threads = rt.threads.filter(t => t !== thread);

                if(thread.stack.length||!log.length||!log.every(l=>l.every(Number.isFinite)))throw Error('invalid');
                if (rot === 0 && i === 0) traces[name] = {points: rq, strokes: log};
                mask.fill(0);
                pxSum += rasterizeStrokes(log, mask);
                stSum += log.length;

                const c = checkQuadV2(mask, rq, isDegen
                    ? { overThreshold: 1.05, maxOverLimit: 2.50, overAreaRatioLimit: 1.0 }
                    : { overThreshold: 1.05, maxOverLimit: 1.50, overAreaRatioLimit: 0.005 }
                );
                missPx += c.missInner;
                overPx += c.overCount;
                if (c.maxOver > maxOv) maxOv = c.maxOver;
                const ok = isDegen ? (c.maxOver <= 2.50 && log.length < 500) : c.pass;
                if (!ok) fails++;
            }
        }
        const tot = quads.length * rots.length;
        suiteStats[name] = {
            tier: isDegen ? 'Degen' : 'Std',
            tot, fails, missPx, overPx,
            maxOver: +maxOv.toFixed(2),
            stPerQ: +(stSum / tot).toFixed(2),
            pxPerQ: Math.round(pxSum / tot),
        };
        if (isDegen) { degFail += fails; degTotal += tot; degMissPx += missPx; if (maxOv > degMaxOver) degMaxOver = maxOv; }
        else { stdFail += fails; stdTotal += tot; stdMissPx += missPx; stdOverPx += overPx; if (maxOv > stdMaxOver) stdMaxOver = maxOv; }
    }

    for (const [n, q] of Object.entries(stdSuites)) evalSuite(n, q, false);
    for (const [n, q] of Object.entries(degenSuites)) evalSuite(n, q, true);


    return {
        vmBlocks: blockCount, traces,
        stdPass: stdFail === 0, stdFail, stdTotal, stdMissPx, stdOverPx, stdMaxOver: +stdMaxOver.toFixed(2),
        degPass: degFail === 0, degFail, degTotal, degMissPx, degMaxOver: +degMaxOver.toFixed(2),
        suiteStats,
    };
}
