// Homework 9: Correlation, Linear Regression and Independence
// Part 3: regression lab (both regression lines, verification of r = ±√(b_yx · b_xy))
// Part 4: independence ⇒ uncorrelation (exact discrete check + Monte Carlo)

// ============ Random generators ============

function randomNormal(mu = 0, sigma = 1) {
    let u1 = 0;
    while (u1 === 0) u1 = Math.random();
    const u2 = Math.random();
    return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function randomUniform(lo, hi) {
    return lo + (hi - lo) * Math.random();
}

function randomExponential(meanValue) {
    let u = 0;
    while (u === 0) u = Math.random();
    return -meanValue * Math.log(u);
}

// ============ Core statistics ============

/**
 * Compute all bivariate statistics needed for correlation and both regression lines.
 * Uses 1/n moments; deviations are computed in a second pass for numerical stability.
 */
function bivariateStats(xs, ys) {
    const n = xs.length;
    let sumX = 0, sumY = 0, sumX2 = 0, sumY2 = 0, sumXY = 0;
    for (let i = 0; i < n; i++) {
        sumX += xs[i];
        sumY += ys[i];
        sumX2 += xs[i] * xs[i];
        sumY2 += ys[i] * ys[i];
        sumXY += xs[i] * ys[i];
    }
    const meanX = sumX / n;
    const meanY = sumY / n;

    // Deviation sums: Sxx = Σ(x − x̄)², Syy = Σ(y − ȳ)², Sxy = Σ(x − x̄)(y − ȳ)
    let Sxx = 0, Syy = 0, Sxy = 0;
    for (let i = 0; i < n; i++) {
        const dx = xs[i] - meanX;
        const dy = ys[i] - meanY;
        Sxx += dx * dx;
        Syy += dy * dy;
        Sxy += dx * dy;
    }

    const varX = Sxx / n;
    const varY = Syy / n;
    const cov = Sxy / n;
    const sdX = Math.sqrt(varX);
    const sdY = Math.sqrt(varY);

    // Pearson correlation (direct definition)
    const r = Sxy / Math.sqrt(Sxx * Syy);

    // Regression of y on x: ŷ = a + b x
    const b = Sxy / Sxx;
    const a = meanY - b * meanX;

    // Regression of x on y: x̂ = a' + b' y
    const bp = Sxy / Syy;
    const ap = meanX - bp * meanY;

    // Geometric-mean verification
    const product = b * bp;
    const geoMean = Math.sign(Sxy) * Math.sqrt(product);

    // Residual analysis for y on x
    let SSE = 0, SSR = 0, sumRes = 0, sumXRes = 0;
    for (let i = 0; i < n; i++) {
        const yHat = a + b * xs[i];
        const e = ys[i] - yHat;
        SSE += e * e;
        SSR += (yHat - meanY) * (yHat - meanY);
        sumRes += e;
        sumXRes += xs[i] * e;
    }
    const SST = Syy;

    return {
        n, sumX, sumY, sumX2, sumY2, sumXY,
        meanX, meanY, Sxx, Syy, Sxy,
        varX, varY, cov, sdX, sdY,
        r, a, b, ap, bp, product, geoMean,
        SSE, SSR, SST, R2: SSR / SST, sumRes, sumXRes
    };
}

/** Sum of squared vertical residuals S(a, b) */
function sse(xs, ys, a, b) {
    let s = 0;
    for (let i = 0; i < xs.length; i++) {
        const e = ys[i] - a - b * xs[i];
        s += e * e;
    }
    return s;
}

/** Sample Pearson correlation (fast version for simulations) */
function pearson(xs, ys) {
    const n = xs.length;
    let mx = 0, my = 0;
    for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
    mx /= n; my /= n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
        const dx = xs[i] - mx, dy = ys[i] - my;
        sxx += dx * dx; syy += dy * dy; sxy += dx * dy;
    }
    return sxy / Math.sqrt(sxx * syy);
}

// ============ Dataset parsing & presets ============

function parseDataset(text) {
    const xs = [], ys = [];
    let skipped = 0;
    for (const line of text.split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith('#')) continue;
        const parts = t.split(/[,;\s]+/).filter(Boolean);
        if (parts.length < 2) { skipped++; continue; }
        const x = Number(parts[0]);
        const y = Number(parts[1]);
        if (!Number.isFinite(x) || !Number.isFinite(y)) { skipped++; continue; }
        xs.push(x);
        ys.push(y);
    }
    return { xs, ys, skipped };
}

function round(v, d = 3) {
    const f = Math.pow(10, d);
    return Math.round(v * f) / f;
}

function pairsToText(header, xs, ys, d = 3) {
    const lines = [header];
    for (let i = 0; i < xs.length; i++) lines.push(`${round(xs[i], d)}, ${round(ys[i], d)}`);
    return lines.join('\n');
}

const PRESETS = {
    logins() {
        // Synthetic: failed SSH logins per hour (x) vs IDS alerts raised (y)
        const xs = [2, 4, 5, 7, 8, 10, 12, 13, 15, 17, 18, 20, 22, 25, 28];
        const ys = [1, 2, 2, 3, 5, 4, 6, 7, 7, 9, 8, 10, 11, 12, 14];
        return pairsToText('# failed_logins_per_hour, ids_alerts', xs, ys, 0);
    },
    patch() {
        // Synthetic: days to apply a critical patch (x) vs security audit score (y)
        const xs = [1, 3, 5, 7, 10, 12, 15, 18, 21, 25, 30, 35];
        const ys = [95, 92, 90, 85, 83, 80, 74, 72, 66, 63, 55, 50];
        return pairsToText('# patch_delay_days, audit_score', xs, ys, 0);
    },
    gauss(n, rho) {
        // Bivariate normal with correlation rho: Y = rho·Z1 + √(1−rho²)·Z2
        const xs = [], ys = [];
        const c = Math.sqrt(Math.max(0, 1 - rho * rho));
        for (let i = 0; i < n; i++) {
            const z1 = randomNormal(), z2 = randomNormal();
            xs.push(50 + 10 * z1);
            ys.push(20 + 5 * (rho * z1 + c * z2));
        }
        return pairsToText(`# bivariate normal, rho = ${rho}, n = ${n}`, xs, ys, 3);
    },
    indep(n) {
        const xs = [], ys = [];
        for (let i = 0; i < n; i++) {
            xs.push(randomUniform(0, 10));
            ys.push(randomExponential(3));
        }
        return pairsToText(`# independent: X ~ U(0,10), Y ~ Exp(mean 3), n = ${n}`, xs, ys, 3);
    },
    square(n) {
        const xs = [], ys = [];
        for (let i = 0; i < n; i++) {
            const x = randomUniform(-3, 3);
            xs.push(x);
            ys.push(x * x + randomNormal(0, 0.3));
        }
        return pairsToText(`# dependent but (almost) uncorrelated: Y = X^2 + noise, n = ${n}`, xs, ys, 3);
    }
};

// ============ Formatting helpers ============

function fmt(v, d = 6) {
    if (!Number.isFinite(v)) return String(v);
    if (v !== 0 && (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e7)) return v.toExponential(3);
    return v.toFixed(d).replace(/\.?0+$/, '') || '0';
}

function tableHTML(headers, rows) {
    const th = headers.map(h => `<th>${h}</th>`).join('');
    const tr = rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
    return `<thead><tr>${th}</tr></thead><tbody>${tr}</tbody>`;
}

// ============ Visualization: scatter plot with both regression lines ============

function drawRegressionChart(canvas, xs, ys, st) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pad = { l: 64, r: 24, t: 24, b: 52 };
    const cw = W - pad.l - pad.r, ch = H - pad.t - pad.b;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    let minX = Math.min(...xs), maxX = Math.max(...xs);
    let minY = Math.min(...ys), maxY = Math.max(...ys);
    const mxp = (maxX - minX) * 0.08 || 1, myp = (maxY - minY) * 0.08 || 1;
    minX -= mxp; maxX += mxp; minY -= myp; maxY += myp;

    const X = x => pad.l + (x - minX) / (maxX - minX) * cw;
    const Y = y => pad.t + ch - (y - minY) / (maxY - minY) * ch;

    // Grid and ticks
    ctx.strokeStyle = '#eef0f3';
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    ctx.lineWidth = 1;
    const ticks = 6;
    for (let i = 0; i <= ticks; i++) {
        const xv = minX + (maxX - minX) * i / ticks;
        const yv = minY + (maxY - minY) * i / ticks;
        ctx.beginPath(); ctx.moveTo(X(xv), pad.t); ctx.lineTo(X(xv), pad.t + ch); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pad.l, Y(yv)); ctx.lineTo(pad.l + cw, Y(yv)); ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillText(fmt(xv, 2), X(xv), pad.t + ch + 16);
        ctx.textAlign = 'right';
        ctx.fillText(fmt(yv, 2), pad.l - 6, Y(yv) + 4);
    }

    // Axes
    ctx.strokeStyle = '#374151';
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t);
    ctx.lineTo(pad.l, pad.t + ch);
    ctx.lineTo(pad.l + cw, pad.t + ch);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', pad.l + cw / 2, H - 12);
    ctx.save();
    ctx.translate(16, pad.t + ch / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('y', 0, 0);
    ctx.restore();

    // Points
    ctx.fillStyle = 'rgba(100, 116, 139, 0.55)';
    const radius = xs.length > 500 ? 2 : 3.5;
    for (let i = 0; i < xs.length; i++) {
        ctx.beginPath();
        ctx.arc(X(xs[i]), Y(ys[i]), radius, 0, 2 * Math.PI);
        ctx.fill();
    }

    // Clip lines to plotting area
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, cw, ch);
    ctx.clip();

    // y on x: ŷ = a + b x
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(X(minX), Y(st.a + st.b * minX));
    ctx.lineTo(X(maxX), Y(st.a + st.b * maxX));
    ctx.stroke();

    // x on y: x̂ = a' + b' y  → parametrise by y so that b' = 0 (vertical line) also works
    ctx.strokeStyle = '#f59e0b';
    ctx.beginPath();
    ctx.moveTo(X(st.ap + st.bp * minY), Y(minY));
    ctx.lineTo(X(st.ap + st.bp * maxY), Y(maxY));
    ctx.stroke();
    ctx.restore();

    // Centroid
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(X(st.meanX), Y(st.meanY), 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'left';
    ctx.fillText('(x̄, ȳ)', X(st.meanX) + 8, Y(st.meanY) - 8);

    // Info box
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(pad.l + 10, pad.t + 8, 190, 48);
    ctx.strokeStyle = '#e5e7eb';
    ctx.strokeRect(pad.l + 10, pad.t + 8, 190, 48);
    ctx.fillStyle = '#111827';
    ctx.font = '12px Consolas, monospace';
    ctx.fillText(`r  = ${fmt(st.r, 4)}`, pad.l + 18, pad.t + 26);
    ctx.fillText(`r² = ${fmt(st.r * st.r, 4)}`, pad.l + 18, pad.t + 44);
}

// ============ Part 3: Regression lab ============

function runRegression() {
    const msg = document.getElementById('reg-msg');
    const { xs, ys, skipped } = parseDataset(document.getElementById('reg-data').value);

    if (xs.length < 3) {
        msg.textContent = 'Please provide at least 3 numeric (x, y) pairs.';
        document.getElementById('reg-results').style.display = 'none';
        return;
    }

    const st = bivariateStats(xs, ys);
    if (st.Sxx === 0 || st.Syy === 0) {
        msg.textContent = 'x or y is constant: its variance is 0, so r and one of the regression lines are undefined.';
        document.getElementById('reg-results').style.display = 'none';
        return;
    }

    msg.textContent = `Parsed ${st.n} pairs` + (skipped ? ` (${skipped} non-numeric line(s) ignored).` : '.');
    document.getElementById('reg-results').style.display = 'block';

    drawRegressionChart(document.getElementById('reg-chart'), xs, ys, st);

    // Step 1: summary statistics
    document.getElementById('reg-stats-table').innerHTML = tableHTML(
        ['Quantity', 'Value', 'Quantity', 'Value'],
        [
            ['n', st.n, 'Σxy', fmt(st.sumXY)],
            ['Σx', fmt(st.sumX), 'Σy', fmt(st.sumY)],
            ['Σx²', fmt(st.sumX2), 'Σy²', fmt(st.sumY2)],
            ['x̄', fmt(st.meanX), 'ȳ', fmt(st.meanY)],
            ['s²ₓ', fmt(st.varX), 's²ᵧ', fmt(st.varY)],
            ['sₓ', fmt(st.sdX), 'sᵧ', fmt(st.sdY)],
            ['sₓᵧ (covariance)', fmt(st.cov), '<strong>r = sₓᵧ/(sₓsᵧ)</strong>', `<strong>${fmt(st.r, 8)}</strong>`]
        ]
    );

    // Step 2: regression lines
    const sgn = v => (v < 0 ? '−' : '+');
    document.getElementById('reg-lines-table').innerHTML = tableHTML(
        ['Line', 'Slope', 'Intercept', 'Equation'],
        [
            ['<strong>y on x</strong> (min vertical errors)',
             `b<sub>yx</sub> = sₓᵧ/s²ₓ = ${fmt(st.b)}`,
             `a = ȳ − b·x̄ = ${fmt(st.a)}`,
             `<code>ŷ = ${fmt(st.a, 4)} ${sgn(st.b)} ${fmt(Math.abs(st.b), 4)}·x</code>`],
            ['<strong>x on y</strong> (min horizontal errors)',
             `b<sub>xy</sub> = sₓᵧ/s²ᵧ = ${fmt(st.bp)}`,
             `a' = x̄ − b'·ȳ = ${fmt(st.ap)}`,
             `<code>x̂ = ${fmt(st.ap, 4)} ${sgn(st.bp)} ${fmt(Math.abs(st.bp), 4)}·y</code>`]
        ]
    );

    // Step 3: verification
    const diff = Math.abs(st.r - st.geoMean);
    document.getElementById('reg-verify-table').innerHTML = tableHTML(
        ['Quantity', 'Value'],
        [
            ['b<sub>yx</sub>', fmt(st.b, 10)],
            ['b<sub>xy</sub>', fmt(st.bp, 10)],
            ['b<sub>yx</sub> · b<sub>xy</sub>', fmt(st.product, 12)],
            ['r² (from definition)', fmt(st.r * st.r, 12)],
            ['sign(sₓᵧ) · √(b<sub>yx</sub> · b<sub>xy</sub>)', `<strong>${fmt(st.geoMean, 12)}</strong>`],
            ['r (from definition)', `<strong>${fmt(st.r, 12)}</strong>`],
            ['|difference|', diff.toExponential(2)],
            ['Check with b = r·sᵧ/sₓ', `${fmt(st.r * st.sdY / st.sdX, 10)} (vs b<sub>yx</sub> = ${fmt(st.b, 10)})`],
            ['Check with b\' = r·sₓ/sᵧ', `${fmt(st.r * st.sdX / st.sdY, 10)} (vs b<sub>xy</sub> = ${fmt(st.bp, 10)})`]
        ]
    );
    const ok = diff < 1e-9 * Math.max(1, Math.abs(st.r));
    const vmsg = document.getElementById('reg-verify-msg');
    vmsg.innerHTML = ok
        ? `<span class="ok">✓ Verified:</span> r = ${fmt(st.r, 6)} equals the signed geometric mean of the regression coefficients (difference ${diff.toExponential(1)}, floating-point error only).`
        : `<span class="bad">✗ Mismatch</span> of ${diff.toExponential(2)} — unexpected; check the data.`;

    // Step 4: least-squares checks
    const delta = 0.01 * Math.max(Math.abs(st.a), 1);
    const deltaB = 0.01 * Math.max(Math.abs(st.b), 1);
    const S0 = sse(xs, ys, st.a, st.b);
    const perturbations = [
        ['(a, b) optimal', S0],
        [`(a + ${fmt(delta, 4)}, b)`, sse(xs, ys, st.a + delta, st.b)],
        [`(a − ${fmt(delta, 4)}, b)`, sse(xs, ys, st.a - delta, st.b)],
        [`(a, b + ${fmt(deltaB, 4)})`, sse(xs, ys, st.a, st.b + deltaB)],
        [`(a, b − ${fmt(deltaB, 4)})`, sse(xs, ys, st.a, st.b - deltaB)]
    ];
    const scale = Math.max(1, Math.abs(st.sumX) + Math.abs(st.sumY));
    const rows = [
        ['Σ eᵢ (normal eq. 1)', fmt(st.sumRes), Math.abs(st.sumRes) < 1e-8 * scale * 10 ? '<span class="ok">≈ 0 ✓</span>' : '<span class="bad">≠ 0</span>'],
        ['Σ xᵢ eᵢ (normal eq. 2)', fmt(st.sumXRes), Math.abs(st.sumXRes) < 1e-8 * scale * scale ? '<span class="ok">≈ 0 ✓</span>' : '<span class="bad">≠ 0</span>']
    ];
    perturbations.forEach(([label, val], i) => {
        rows.push([`S${label}`, fmt(val), i === 0 ? 'minimum' : (val > S0 ? '<span class="ok">larger ✓</span>' : '<span class="bad">not larger</span>')]);
    });
    rows.push(['SST = Σ(yᵢ − ȳ)²', fmt(st.SST), '']);
    rows.push(['SSR + SSE', fmt(st.SSR + st.SSE), Math.abs(st.SST - st.SSR - st.SSE) < 1e-8 * st.SST ? '<span class="ok">= SST ✓</span>' : '']);
    rows.push(['n·s²ᵧ·(1 − r²)', fmt(st.n * st.varY * (1 - st.r * st.r)), `vs SSE = ${fmt(st.SSE)}`]);
    rows.push(['R² = SSR/SST', fmt(st.R2, 10), `vs r² = ${fmt(st.r * st.r, 10)}`]);
    document.getElementById('reg-checks-table').innerHTML = tableHTML(['Check', 'Value', 'Result'], rows);

    // Step 5: detailed calculation table (only for small datasets)
    const detailWrap = document.getElementById('reg-detail-wrap');
    if (st.n <= 30) {
        detailWrap.style.display = 'block';
        const drows = xs.map((x, i) => {
            const dx = x - st.meanX, dy = ys[i] - st.meanY;
            const yHat = st.a + st.b * x;
            return [i + 1, fmt(x, 4), fmt(ys[i], 4), fmt(dx, 4), fmt(dy, 4), fmt(dx * dx, 4), fmt(dy * dy, 4), fmt(dx * dy, 4), fmt(yHat, 4), fmt(ys[i] - yHat, 4)];
        });
        drows.push(['<strong>Σ</strong>', fmt(st.sumX, 4), fmt(st.sumY, 4), '0', '0',
            `<strong>${fmt(st.Sxx, 4)}</strong>`, `<strong>${fmt(st.Syy, 4)}</strong>`, `<strong>${fmt(st.Sxy, 4)}</strong>`, '', fmt(st.sumRes, 4)]);
        document.getElementById('reg-detail-table').innerHTML = tableHTML(
            ['i', 'xᵢ', 'yᵢ', 'xᵢ − x̄', 'yᵢ − ȳ', '(xᵢ − x̄)²', '(yᵢ − ȳ)²', '(xᵢ − x̄)(yᵢ − ȳ)', 'ŷᵢ', 'eᵢ = yᵢ − ŷᵢ'],
            drows
        );
    } else {
        detailWrap.style.display = 'none';
    }
}

function loadPreset(name) {
    const n = Math.max(3, Math.min(5000, parseInt(document.getElementById('reg-n').value, 10) || 60));
    let rho = parseFloat(document.getElementById('reg-rho').value);
    if (!Number.isFinite(rho)) rho = 0.7;
    rho = Math.max(-1, Math.min(1, rho));
    document.getElementById('reg-data').value = PRESETS[name](n, rho);
    runRegression();
}

// ============ Part 4.1: Exact discrete check ============

function parseList(str) {
    return str.split(/[,;\s]+/).filter(Boolean).map(Number);
}

/**
 * Analyse a discrete joint distribution given as matrix joint[i][j] = P(X = xv[i], Y = yv[j]).
 */
function analyseJoint(xv, yv, joint) {
    const px = xv.map((_, i) => joint[i].reduce((s, p) => s + p, 0));
    const py = yv.map((_, j) => joint.reduce((s, row) => s + row[j], 0));
    const EX = xv.reduce((s, x, i) => s + x * px[i], 0);
    const EY = yv.reduce((s, y, j) => s + y * py[j], 0);
    let EXY = 0, maxGap = 0, gapCell = null;
    for (let i = 0; i < xv.length; i++) {
        for (let j = 0; j < yv.length; j++) {
            EXY += xv[i] * yv[j] * joint[i][j];
            const gap = Math.abs(joint[i][j] - px[i] * py[j]);
            if (gap > maxGap) { maxGap = gap; gapCell = [i, j]; }
        }
    }
    const VX = xv.reduce((s, x, i) => s + (x - EX) ** 2 * px[i], 0);
    const VY = yv.reduce((s, y, j) => s + (y - EY) ** 2 * py[j], 0);
    const cov = EXY - EX * EY;
    return { px, py, EX, EY, EXY, cov, VX, VY, rho: cov / Math.sqrt(VX * VY), maxGap, gapCell };
}

function renderJoint(xv, yv, joint, title, res) {
    const head = ['X \\ Y', ...yv.map(y => `y = ${fmt(y, 4)}`), 'p<sub>X</sub>(x)'];
    const rows = xv.map((x, i) => [`<strong>x = ${fmt(x, 4)}</strong>`, ...joint[i].map(p => fmt(p, 6)), fmt(res.px[i], 6)]);
    rows.push(['<strong>p<sub>Y</sub>(y)</strong>', ...res.py.map(p => fmt(p, 6)), '1']);

    const indep = res.maxGap < 1e-12;
    let gapText = '';
    if (!indep && res.gapCell) {
        const [i, j] = res.gapCell;
        gapText = `<p>Factorisation fails, e.g. at (x, y) = (${fmt(xv[i])}, ${fmt(yv[j])}): p(x, y) = ${fmt(joint[i][j], 6)} but p<sub>X</sub>(x)·p<sub>Y</sub>(y) = ${fmt(res.px[i] * res.py[j], 6)}.</p>`;
    }

    return `
        <h3>${title}</h3>
        <div class="table-wrap"><table>${tableHTML(head, rows)}</table></div>
        <table>${tableHTML(['Quantity', 'Value'], [
            ['E[X]', fmt(res.EX, 10)],
            ['E[Y]', fmt(res.EY, 10)],
            ['E[X]·E[Y]', fmt(res.EX * res.EY, 10)],
            ['E[XY] = Σ Σ x·y·p(x, y)', fmt(res.EXY, 10)],
            ['<strong>Cov(X, Y) = E[XY] − E[X]E[Y]</strong>', `<strong>${Math.abs(res.cov) < 1e-12 ? '0' : fmt(res.cov, 10)}</strong>`],
            ['ρ(X, Y)', Number.isFinite(res.rho) ? (Math.abs(res.rho) < 1e-12 ? '0' : fmt(res.rho, 10)) : 'undefined (zero variance)'],
            ['max |p(x, y) − p<sub>X</sub>(x)p<sub>Y</sub>(y)|', res.maxGap < 1e-12 ? '0' : fmt(res.maxGap, 6)]
        ])}</table>
        <p class="result">${indep ? '<span class="ok">Independent</span>' : '<span class="bad">Not independent</span>'}
           &nbsp;·&nbsp; ${Math.abs(res.cov) < 1e-12 ? '<span class="ok">Uncorrelated (Cov = 0)</span>' : '<span class="bad">Correlated</span>'}</p>
        ${gapText}`;
}

function runExactIndependent() {
    const msg = document.getElementById('exact-msg');
    const xv = parseList(document.getElementById('exact-xv').value);
    const xp = parseList(document.getElementById('exact-xp').value);
    const yv = parseList(document.getElementById('exact-yv').value);
    const yp = parseList(document.getElementById('exact-yp').value);

    const bad = arr => arr.length === 0 || arr.some(v => !Number.isFinite(v));
    if (bad(xv) || bad(xp) || bad(yv) || bad(yp)) { msg.textContent = 'All fields must contain numeric lists.'; return; }
    if (xv.length !== xp.length || yv.length !== yp.length) { msg.textContent = 'Each list of values must have the same length as its list of probabilities.'; return; }
    if (xp.some(p => p < 0) || yp.some(p => p < 0)) { msg.textContent = 'Probabilities must be non-negative.'; return; }
    const sx = xp.reduce((s, p) => s + p, 0), sy = yp.reduce((s, p) => s + p, 0);
    if (sx <= 0 || sy <= 0) { msg.textContent = 'Probabilities must not all be zero.'; return; }

    const nx = xp.map(p => p / sx), ny = yp.map(p => p / sy);
    msg.textContent = (Math.abs(sx - 1) > 1e-9 || Math.abs(sy - 1) > 1e-9)
        ? `Probabilities normalised (sums were ${fmt(sx)} and ${fmt(sy)}).`
        : '';

    // Independence: joint = product of marginals
    const joint = nx.map(p => ny.map(q => p * q));
    const res = analyseJoint(xv, yv, joint);
    document.getElementById('exact-output').innerHTML =
        renderJoint(xv, yv, joint, 'Independent joint: p(x, y) = p<sub>X</sub>(x)·p<sub>Y</sub>(y)', res) +
        `<p class="note">As the theorem predicts, E[XY] equals E[X]·E[Y] exactly, so the covariance is 0.</p>`;
}

function runExactCounterexample() {
    document.getElementById('exact-msg').textContent = '';
    // X uniform on {−1, 0, 1}, Y = X² ∈ {0, 1}
    const xv = [-1, 0, 1], yv = [0, 1];
    const joint = [
        [0, 1 / 3],   // X = −1 → Y = 1
        [1 / 3, 0],   // X =  0 → Y = 0
        [0, 1 / 3]    // X =  1 → Y = 1
    ];
    const res = analyseJoint(xv, yv, joint);
    document.getElementById('exact-output').innerHTML =
        renderJoint(xv, yv, joint, 'Counterexample: X ~ Uniform{−1, 0, 1}, Y = X²', res) +
        `<p class="note">Cov(X, Y) = 0 but the joint distribution does not factorise: uncorrelated ⇏ independent.</p>`;
}

// ============ Part 4.2: Monte Carlo ============

function simulateCorrelations(nValues, m) {
    const results = [];
    for (const n of nValues) {
        const rIndep = [], rSquare = [];
        const xs = new Array(n), ys = new Array(n), us = new Array(n), vs = new Array(n);
        for (let t = 0; t < m; t++) {
            for (let i = 0; i < n; i++) {
                xs[i] = randomUniform(0, 10);
                ys[i] = randomExponential(3);
                const u = randomUniform(-1, 1);
                us[i] = u;
                vs[i] = u * u;
            }
            const r1 = pearson(xs, ys);
            const r2 = pearson(us, vs);
            if (Number.isFinite(r1)) rIndep.push(r1);
            if (Number.isFinite(r2)) rSquare.push(r2);
        }
        const summary = arr => {
            const mu = arr.reduce((s, v) => s + v, 0) / arr.length;
            const sd = Math.sqrt(arr.reduce((s, v) => s + (v - mu) ** 2, 0) / arr.length);
            const big = arr.filter(v => Math.abs(v) > 0.2).length / arr.length;
            return { mean: mu, sd, big };
        };
        results.push({ n, indep: summary(rIndep), square: summary(rSquare), theorySd: 1 / Math.sqrt(n - 1) });
    }
    return results;
}

function drawMCChart(canvas, results) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const pad = { l: 64, r: 24, t: 24, b: 52 };
    const cw = W - pad.l - pad.r, ch = H - pad.t - pad.b;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    const ns = results.map(r => r.n);
    const logMin = Math.log(Math.min(...ns)), logMax = Math.log(Math.max(...ns));
    const span = logMax - logMin || 1;
    const X = n => pad.l + (Math.log(n) - logMin) / span * cw * 0.9 + cw * 0.05;
    const yMax = Math.min(1, Math.max(...results.map(r => Math.max(2 * r.theorySd, Math.abs(r.indep.mean) + 2 * r.indep.sd, Math.abs(r.square.mean) + 2 * r.square.sd))) * 1.1);
    const Y = v => pad.t + ch / 2 - (v / yMax) * (ch / 2);

    // Grid
    ctx.strokeStyle = '#eef0f3';
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px sans-serif';
    for (let k = -4; k <= 4; k++) {
        const v = yMax * k / 4;
        ctx.beginPath(); ctx.moveTo(pad.l, Y(v)); ctx.lineTo(pad.l + cw, Y(v)); ctx.stroke();
        ctx.textAlign = 'right';
        ctx.fillText(v.toFixed(2), pad.l - 6, Y(v) + 4);
    }
    ns.forEach(n => {
        ctx.textAlign = 'center';
        ctx.fillText(String(n), X(n), pad.t + ch + 16);
    });

    // Axes and zero line
    ctx.strokeStyle = '#374151';
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ch); ctx.lineTo(pad.l + cw, pad.t + ch); ctx.stroke();
    ctx.strokeStyle = '#9ca3af';
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + cw, Y(0)); ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sample size n (log scale)', pad.l + cw / 2, H - 12);
    ctx.save(); ctx.translate(16, pad.t + ch / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('sample correlation r', 0, 0); ctx.restore();

    // Theoretical ±2/√(n−1) envelope (continuous)
    ctx.strokeStyle = '#ef4444';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    [1, -1].forEach(sgn => {
        ctx.beginPath();
        const nMin = Math.min(...ns), nMax = Math.max(...ns);
        for (let k = 0; k <= 100; k++) {
            const n = Math.exp(Math.log(nMin) + (Math.log(nMax) - Math.log(nMin)) * k / 100);
            const v = sgn * 2 / Math.sqrt(n - 1);
            const px = X(n), py = Y(Math.max(-yMax, Math.min(yMax, v)));
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
    });
    ctx.setLineDash([]);

    // Error bars
    const series = [['indep', '#2563eb', -7], ['square', '#f59e0b', 7]];
    series.forEach(([key, color, off]) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2;
        results.forEach(r => {
            const s = r[key];
            const x = X(r.n) + off;
            ctx.beginPath();
            ctx.moveTo(x, Y(Math.min(yMax, s.mean + 2 * s.sd)));
            ctx.lineTo(x, Y(Math.max(-yMax, s.mean - 2 * s.sd)));
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, Y(s.mean), 4, 0, 2 * Math.PI);
            ctx.fill();
        });
    });
}

function runMonteCarlo() {
    const msg = document.getElementById('mc-msg');
    const nValues = parseList(document.getElementById('mc-n').value).map(v => Math.round(v)).filter(v => v >= 3);
    const m = Math.max(100, Math.min(20000, parseInt(document.getElementById('mc-m').value, 10) || 2000));
    if (nValues.length === 0) { msg.textContent = 'Provide at least one n ≥ 3.'; return; }
    if (nValues.reduce((s, n) => s + n, 0) * m > 3e7) { msg.textContent = 'Too much work: reduce n or m.'; return; }
    nValues.sort((p, q) => p - q);

    msg.textContent = 'Simulating…';
    const btn = document.getElementById('mc-run-btn');
    btn.disabled = true;

    setTimeout(() => {
        const results = simulateCorrelations(nValues, m);
        document.getElementById('mc-results').style.display = 'block';
        drawMCChart(document.getElementById('mc-chart'), results);
        document.getElementById('mc-table').innerHTML = tableHTML(
            ['n', 'Indep.: mean r', 'Indep.: SD(r)', '1/√(n−1)', 'Indep.: P(|r| > 0.2)', 'Y = X²: mean r', 'Y = X²: SD(r)'],
            results.map(r => [
                r.n,
                fmt(r.indep.mean, 4), fmt(r.indep.sd, 4), fmt(r.theorySd, 4),
                (100 * r.indep.big).toFixed(1) + '%',
                fmt(r.square.mean, 4), fmt(r.square.sd, 4)
            ])
        );
        msg.textContent = `Done: ${m} samples for each of ${nValues.length} sample sizes.`;
        btn.disabled = false;
    }, 20);
}

// ============ Wiring ============

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-preset]').forEach(btn => {
        btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
    });
    document.getElementById('reg-run-btn').addEventListener('click', runRegression);
    document.getElementById('exact-indep-btn').addEventListener('click', runExactIndependent);
    document.getElementById('exact-counter-btn').addEventListener('click', runExactCounterexample);
    document.getElementById('mc-run-btn').addEventListener('click', runMonteCarlo);

    // Initial state: first preset computed, exact check shown
    loadPreset('logins');
    runExactIndependent();
});
