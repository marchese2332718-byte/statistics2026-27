// Homework 8: Convergence Modes and Bayesian Inference
// Part 1: Modes of convergence (probability, a.s., L², distribution)
// Part 2: Conditional probability, Bayes' Theorem, and Bayesian inference

// ============ Part 1: Modes of Convergence ============

/**
 * Simulate convergence in probability
 * X_n → c in probability if P(|X_n - c| > ε) → 0 as n → ∞
 *
 * Example: Sample mean X̄_n → μ (Weak Law of Large Numbers)
 */
function simulateConvergenceInProbability(nValues, m, mu = 5, sigma = 2, epsilon = 0.5) {
    const results = [];

    for (const n of nValues) {
        let exceedCount = 0;
        const sampleMeans = [];

        for (let trial = 0; trial < m; trial++) {
            // Generate n samples and compute sample mean
            let sum = 0;
            for (let i = 0; i < n; i++) {
                sum += randomNormal(mu, sigma);
            }
            const sampleMean = sum / n;
            sampleMeans.push(sampleMean);

            // Count if |X̄_n - μ| > ε
            if (Math.abs(sampleMean - mu) > epsilon) {
                exceedCount++;
            }
        }

        const probability = exceedCount / m;

        results.push({
            n,
            probability,
            sampleMeans,
            epsilon
        });
    }

    return { results, mu, sigma, epsilon };
}

/**
 * Simulate almost sure convergence
 * X_n → c a.s. if P({ω : lim X_n(ω) = c}) = 1
 *
 * Example: Strong Law of Large Numbers - sample mean converges a.s.
 */
function simulateAlmostSureConvergence(maxN, numTrajectories, mu = 5, sigma = 2) {
    const trajectories = [];

    for (let traj = 0; traj < numTrajectories; traj++) {
        const cumulativeSum = [];
        const cumulativeMean = [];
        let sum = 0;

        for (let n = 1; n <= maxN; n++) {
            sum += randomNormal(mu, sigma);
            cumulativeSum.push(sum);
            cumulativeMean.push(sum / n);
        }

        trajectories.push({
            id: traj,
            cumulativeMean,
            finalMean: cumulativeMean[maxN - 1]
        });
    }

    return { trajectories, mu, sigma, maxN };
}

/**
 * Simulate L² (mean-square) convergence
 * X_n → c in L² if E[(X_n - c)²] → 0 as n → ∞
 *
 * Example: X̄_n → μ with E[(X̄_n - μ)²] = σ²/n → 0
 */
function simulateL2Convergence(nValues, m, mu = 5, sigma = 2) {
    const results = [];

    for (const n of nValues) {
        const squaredErrors = [];

        for (let trial = 0; trial < m; trial++) {
            // Generate n samples and compute sample mean
            let sum = 0;
            for (let i = 0; i < n; i++) {
                sum += randomNormal(mu, sigma);
            }
            const sampleMean = sum / n;

            // Squared error (X̄_n - μ)²
            const squaredError = Math.pow(sampleMean - mu, 2);
            squaredErrors.push(squaredError);
        }

        // E[(X̄_n - μ)²] ≈ mean of squared errors
        const meanSquaredError = mean(squaredErrors);
        const theoreticalMSE = (sigma * sigma) / n;

        results.push({
            n,
            observedMSE: meanSquaredError,
            theoreticalMSE,
            stdMSE: stdDev(squaredErrors)
        });
    }

    return { results, mu, sigma };
}

/**
 * Simulate convergence in distribution
 * X_n → X in distribution if F_n(x) → F(x) for all continuity points
 *
 * Example: Central Limit Theorem - √n(X̄_n - μ)/σ → N(0,1)
 */
function simulateConvergenceInDistribution(n, m, mu = 5, sigma = 2) {
    const standardizedMeans = [];

    for (let trial = 0; trial < m; trial++) {
        // Generate n samples
        let sum = 0;
        for (let i = 0; i < n; i++) {
            sum += randomNormal(mu, sigma);
        }
        const sampleMean = sum / n;

        // Standardize: Z_n = √n(X̄_n - μ)/σ
        const standardized = Math.sqrt(n) * (sampleMean - mu) / sigma;
        standardizedMeans.push(standardized);
    }

    return {
        n,
        standardizedMeans,
        mu,
        sigma
    };
}

/**
 * Demonstrate √n scaling in CLT
 * Shows why √n appears in convergence theorems
 */
function demonstrateSqrtNScaling(nValues, m, mu = 5, sigma = 2) {
    const results = [];

    for (const n of nValues) {
        const sampleMeans = [];
        const standardizedMeans = [];

        for (let trial = 0; trial < m; trial++) {
            let sum = 0;
            for (let i = 0; i < n; i++) {
                sum += randomNormal(mu, sigma);
            }
            const sampleMean = sum / n;
            sampleMeans.push(sampleMean);

            // √n(X̄_n - μ)
            const scaled = Math.sqrt(n) * (sampleMean - mu);
            standardizedMeans.push(scaled);
        }

        results.push({
            n,
            varSampleMean: variance(sampleMeans),
            theoreticalVar: (sigma * sigma) / n,
            varScaled: variance(standardizedMeans),
            theoreticalScaledVar: sigma * sigma,
            stdSampleMean: stdDev(sampleMeans),
            theoreticalStd: sigma / Math.sqrt(n)
        });
    }

    return { results, mu, sigma };
}

// ============ Part 2: Bayesian Inference ============

/**
 * Bayes' Theorem: P(H|E) = P(E|H) × P(H) / P(E)
 *
 * @param {number} priorH - Prior probability P(H)
 * @param {number} likelihoodE_givenH - Likelihood P(E|H)
 * @param {number} likelihoodE_givenNotH - Likelihood P(E|¬H)
 * @returns {Object} Posterior probability and components
 */
function bayesTheorem(priorH, likelihoodE_givenH, likelihoodE_givenNotH) {
    const priorNotH = 1 - priorH;

    // P(E) = P(E|H)P(H) + P(E|¬H)P(¬H) [Law of Total Probability]
    const evidenceE = likelihoodE_givenH * priorH + likelihoodE_givenNotH * priorNotH;

    // P(H|E) = P(E|H) × P(H) / P(E)
    const posteriorH = (likelihoodE_givenH * priorH) / evidenceE;
    const posteriorNotH = (likelihoodE_givenNotH * priorNotH) / evidenceE;

    return {
        prior: priorH,
        likelihood: likelihoodE_givenH,
        evidence: evidenceE,
        posterior: posteriorH,
        priorNotH,
        posteriorNotH
    };
}

/**
 * Sequential Bayesian updating
 * Shows how posterior becomes prior for next observation
 */
function sequentialBayesianUpdate(observations, initialPrior, likelihoodTrue, likelihoodFalse) {
    const updates = [];
    let currentPrior = initialPrior;

    for (let i = 0; i < observations.length; i++) {
        const obs = observations[i];
        const likelihood = obs ? likelihoodTrue : likelihoodFalse;
        const likelihoodNeg = obs ? likelihoodFalse : likelihoodTrue;

        const result = bayesTheorem(currentPrior, likelihood, likelihoodNeg);

        updates.push({
            step: i + 1,
            observation: obs,
            prior: currentPrior,
            likelihood,
            posterior: result.posterior
        });

        // Posterior becomes prior for next step
        currentPrior = result.posterior;
    }

    return updates;
}

/**
 * Beta-Binomial Conjugate Prior Example
 * Prior: Beta(α, β)
 * Likelihood: Binomial(n, p)
 * Posterior: Beta(α + successes, β + failures)
 */
function betaBinomialInference(successes, failures, priorAlpha = 1, priorBeta = 1) {
    // Prior parameters
    const prior = {
        alpha: priorAlpha,
        beta: priorBeta,
        mean: priorAlpha / (priorAlpha + priorBeta),
        variance: (priorAlpha * priorBeta) / (Math.pow(priorAlpha + priorBeta, 2) * (priorAlpha + priorBeta + 1))
    };

    // Posterior parameters (conjugate update)
    const posteriorAlpha = priorAlpha + successes;
    const posteriorBeta = priorBeta + failures;

    const posterior = {
        alpha: posteriorAlpha,
        beta: posteriorBeta,
        mean: posteriorAlpha / (posteriorAlpha + posteriorBeta),
        variance: (posteriorAlpha * posteriorBeta) / (Math.pow(posteriorAlpha + posteriorBeta, 2) * (posteriorAlpha + posteriorBeta + 1))
    };

    // Credible interval (95%)
    const credibleInterval = betaCredibleInterval(posteriorAlpha, posteriorBeta, 0.95);

    return {
        prior,
        posterior,
        successes,
        failures,
        credibleInterval
    };
}

/**
 * Calculate Beta distribution credible interval
 */
function betaCredibleInterval(alpha, beta, credibility = 0.95) {
    const tail = (1 - credibility) / 2;
    // Approximate using normal approximation for simplicity
    const mean = alpha / (alpha + beta);
    const variance = (alpha * beta) / (Math.pow(alpha + beta, 2) * (alpha + beta + 1));
    const std = Math.sqrt(variance);
    const z = 1.96; // 95% CI

    return {
        lower: Math.max(0, mean - z * std),
        upper: Math.min(1, mean + z * std),
        mean
    };
}

/**
 * Generate Beta PDF points for visualization
 */
function betaPDF(alpha, beta, numPoints = 200) {
    const points = [];
    for (let i = 0; i <= numPoints; i++) {
        const p = i / numPoints;
        const pdf = betaPDFValue(p, alpha, beta);
        points.push({ p, pdf });
    }
    return points;
}

/**
 * Beta PDF value at point x
 */
function betaPDFValue(x, alpha, beta) {
    if (x <= 0 || x >= 1) return 0;

    // Beta(x; α, β) = x^(α-1) × (1-x)^(β-1) / B(α, β)
    // B(α, β) = Γ(α)Γ(β) / Γ(α+β)
    const logPDF = (alpha - 1) * Math.log(x) + (beta - 1) * Math.log(1 - x)
                   - (logGamma(alpha) + logGamma(beta) - logGamma(alpha + beta));

    return Math.exp(logPDF);
}

/**
 * Log-Gamma function (Lanczos approximation)
 */
function logGamma(z) {
    if (z < 0.5) {
        return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
    }

    z -= 1;
    const g = 7;
    const coef = [
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.9843695780195716e-6,
        1.5056327351493116e-7
    ];

    let x = coef[0];
    for (let i = 1; i < g + 2; i++) {
        x += coef[i] / (z + i);
    }

    const t = z + g + 0.5;
    return Math.log(Math.sqrt(2 * Math.PI)) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

// ============ Utility Functions ============

/**
 * Generate random normal variable (Box-Muller)
 */
function randomNormal(mu = 0, sigma = 1) {
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mu + sigma * z;
}

/**
 * Calculate mean
 */
function mean(arr) {
    return arr.reduce((sum, x) => sum + x, 0) / arr.length;
}

/**
 * Calculate variance
 */
function variance(arr) {
    const m = mean(arr);
    return arr.reduce((sum, x) => sum + Math.pow(x - m, 2), 0) / arr.length;
}

/**
 * Calculate standard deviation
 */
function stdDev(arr) {
    return Math.sqrt(variance(arr));
}

/**
 * Normal PDF
 */
function normalPDF(x, mu = 0, sigma = 1) {
    return (1 / (sigma * Math.sqrt(2 * Math.PI))) *
           Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));
}

/**
 * Create histogram
 */
function createHistogram(data, numBins) {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const binWidth = (max - min) / numBins;

    const bins = new Array(numBins).fill(0);
    const binCenters = [];

    for (let i = 0; i < numBins; i++) {
        binCenters.push(min + (i + 0.5) * binWidth);
    }

    for (const value of data) {
        const binIndex = Math.min(
            Math.floor((value - min) / binWidth),
            numBins - 1
        );
        bins[binIndex]++;
    }

    const total = data.length;
    const density = bins.map(count => count / (total * binWidth));

    return { bins: density, centers: binCenters, binWidth };
}

// ============ Visualization Functions ============

/**
 * Draw convergence in probability plot
 */
function drawConvergenceInProbabilityPlot(canvas, results, epsilon) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const padding = 60;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    const nValues = results.map(r => r.n);
    const probabilities = results.map(r => r.probability);

    const maxN = Math.max(...nValues);
    const minN = Math.min(...nValues);
    const maxProb = Math.max(...probabilities, 0.5);

    // Draw axes
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#000';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Sample Size (n)', width / 2, height - 10);

    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(`P(|X̄ₙ - μ| > ${epsilon})`, 0, 0);
    ctx.restore();

    // Helper functions
    function xPos(n) {
        const logMin = Math.log(minN);
        const logMax = Math.log(maxN);
        return padding + ((Math.log(n) - logMin) / (logMax - logMin)) * chartWidth;
    }

    function yPos(prob) {
        return height - padding - (prob / maxProb) * chartHeight;
    }

    // Draw zero line
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding, yPos(0));
    ctx.lineTo(width - padding, yPos(0));
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw observed probabilities
    ctx.strokeStyle = '#3b82f6';
    ctx.fillStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < nValues.length; i++) {
        const x = xPos(nValues[i]);
        const y = yPos(probabilities[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Draw points
    for (let i = 0; i < nValues.length; i++) {
        ctx.beginPath();
        ctx.arc(xPos(nValues[i]), yPos(probabilities[i]), 4, 0, 2 * Math.PI);
        ctx.fill();
    }

    // X-axis labels
    ctx.textAlign = 'center';
    ctx.fillStyle = '#666';
    ctx.font = '10px sans-serif';
    for (const n of nValues) {
        ctx.fillText(n, xPos(n), height - padding + 20);
    }
}

/**
 * Draw almost sure convergence trajectories
 */
function drawAlmostSureTrajectories(canvas, trajectories, mu, maxN) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const padding = 60;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Find y-axis range
    let minY = Infinity, maxY = -Infinity;
    for (const traj of trajectories) {
        for (const val of traj.cumulativeMean) {
            minY = Math.min(minY, val);
            maxY = Math.max(maxY, val);
        }
    }
    const yRange = maxY - minY;
    minY -= yRange * 0.1;
    maxY += yRange * 0.1;

    // Draw axes
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#000';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('n', width / 2, height - 10);

    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('X̄ₙ', 0, 0);
    ctx.restore();

    // Helper functions
    function xPos(n) {
        return padding + (n / maxN) * chartWidth;
    }

    function yPos(val) {
        return height - padding - ((val - minY) / (maxY - minY)) * chartHeight;
    }

    // Draw true mean line
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding, yPos(mu));
    ctx.lineTo(width - padding, yPos(mu));
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw trajectories
    ctx.lineWidth = 1;
    for (const traj of trajectories) {
        ctx.strokeStyle = `rgba(59, 130, 246, ${0.3})`;
        ctx.beginPath();
        for (let n = 0; n < traj.cumulativeMean.length; n++) {
            const x = xPos(n + 1);
            const y = yPos(traj.cumulativeMean[n]);
            if (n === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // Legend
    ctx.fillStyle = '#000';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`True mean μ = ${mu}`, padding + 10, padding + 20);
}

/**
 * Draw histogram with normal overlay
 */
function drawHistogramWithNormal(canvas, data, mu, sigma, title) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const padding = 50;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    const numBins = 40;
    const hist = createHistogram(data, numBins);

    const minX = Math.min(...data) - 1;
    const maxX = Math.max(...data) + 1;
    const maxDensity = Math.max(...hist.bins) * 1.2;

    // Draw axes
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Helper
    function xPos(val) {
        return padding + ((val - minX) / (maxX - minX)) * chartWidth;
    }

    function yPos(density) {
        return height - padding - (density / maxDensity) * chartHeight;
    }

    // Draw histogram
    ctx.fillStyle = '#3b82f6';
    ctx.globalAlpha = 0.6;
    const barWidth = chartWidth / numBins;
    for (let i = 0; i < numBins; i++) {
        const x = xPos(hist.centers[i] - hist.binWidth / 2);
        const barHeight = (hist.bins[i] / maxDensity) * chartHeight;
        ctx.fillRect(x, height - padding - barHeight, barWidth * 0.9, barHeight);
    }

    // Draw normal curve
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
        const x = minX + (maxX - minX) * i / 200;
        const y = normalPDF(x, mu, sigma);
        const px = xPos(x);
        const py = yPos(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Title
    ctx.fillStyle = '#000';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, width / 2, padding - 20);
}

/**
 * Draw Beta distribution comparison (prior vs posterior)
 */
function drawBetaComparison(canvas, priorAlpha, priorBeta, posteriorAlpha, posteriorBeta) {
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const padding = 60;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    // Generate PDFs
    const priorPDF = betaPDF(priorAlpha, priorBeta);
    const posteriorPDF = betaPDF(posteriorAlpha, posteriorBeta);

    const maxDensity = Math.max(
        ...priorPDF.map(d => d.pdf),
        ...posteriorPDF.map(d => d.pdf)
    ) * 1.1;

    // Draw axes
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#000';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('p (success probability)', width / 2, height - 10);

    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Density', 0, 0);
    ctx.restore();

    // Helper
    function xPos(p) {
        return padding + p * chartWidth;
    }

    function yPos(density) {
        return height - padding - (density / maxDensity) * chartHeight;
    }

    // Draw prior (blue dashed)
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let i = 0; i < priorPDF.length; i++) {
        const x = xPos(priorPDF[i].p);
        const y = yPos(priorPDF[i].pdf);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw posterior (red solid)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < posteriorPDF.length; i++) {
        const x = xPos(posteriorPDF[i].p);
        const y = yPos(posteriorPDF[i].pdf);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(padding + 10, padding + 15);
    ctx.lineTo(padding + 40, padding + 15);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#000';
    ctx.fillText(`Prior: Beta(${priorAlpha}, ${priorBeta})`, padding + 45, padding + 19);

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding + 10, padding + 35);
    ctx.lineTo(padding + 40, padding + 35);
    ctx.stroke();
    ctx.fillText(`Posterior: Beta(${posteriorAlpha}, ${posteriorBeta})`, padding + 45, padding + 39);
}

// ============ UI Event Handlers ============

document.addEventListener('DOMContentLoaded', () => {

    // Convergence in Probability
    document.getElementById('conv-prob-run-btn')?.addEventListener('click', () => {
        const nValuesStr = document.getElementById('conv-prob-n').value;
        const m = parseInt(document.getElementById('conv-prob-m').value);
        const epsilon = parseFloat(document.getElementById('conv-prob-epsilon').value);
        const msgEl = document.getElementById('conv-prob-msg');

        const nValues = nValuesStr.split(',').map(s => parseInt(s.trim()));

        msgEl.textContent = 'Running simulation...';

        setTimeout(() => {
            const result = simulateConvergenceInProbability(nValues, m, 5, 2, epsilon);

            const canvas = document.getElementById('conv-prob-chart');
            drawConvergenceInProbabilityPlot(canvas, result.results, epsilon);

            document.getElementById('conv-prob-results').style.display = 'block';
            msgEl.textContent = '✓ Simulation complete';
        }, 10);
    });

    // Almost Sure Convergence
    document.getElementById('conv-as-run-btn')?.addEventListener('click', () => {
        const maxN = parseInt(document.getElementById('conv-as-n').value);
        const numTraj = parseInt(document.getElementById('conv-as-traj').value);
        const msgEl = document.getElementById('conv-as-msg');

        msgEl.textContent = 'Running simulation...';

        setTimeout(() => {
            const result = simulateAlmostSureConvergence(maxN, numTraj, 5, 2);

            const canvas = document.getElementById('conv-as-chart');
            drawAlmostSureTrajectories(canvas, result.trajectories.slice(0, 20), result.mu, result.maxN);

            document.getElementById('conv-as-results').style.display = 'block';
            msgEl.textContent = '✓ Simulation complete';
        }, 10);
    });

    // L² Convergence
    document.getElementById('conv-l2-run-btn')?.addEventListener('click', () => {
        const nValuesStr = document.getElementById('conv-l2-n').value;
        const m = parseInt(document.getElementById('conv-l2-m').value);
        const msgEl = document.getElementById('conv-l2-msg');

        const nValues = nValuesStr.split(',').map(s => parseInt(s.trim()));

        msgEl.textContent = 'Running simulation...';

        setTimeout(() => {
            const result = simulateL2Convergence(nValues, m, 5, 2);

            // Display table
            let html = '<table><thead><tr><th>n</th><th>Observed MSE</th><th>Theoretical σ²/n</th></tr></thead><tbody>';
            for (const r of result.results) {
                html += `<tr><td>${r.n}</td><td>${r.observedMSE.toFixed(6)}</td><td>${r.theoreticalMSE.toFixed(6)}</td></tr>`;
            }
            html += '</tbody></table>';
            document.getElementById('conv-l2-table').innerHTML = html;

            document.getElementById('conv-l2-results').style.display = 'block';
            msgEl.textContent = '✓ Simulation complete';
        }, 10);
    });

    // Convergence in Distribution (CLT)
    document.getElementById('conv-dist-run-btn')?.addEventListener('click', () => {
        const n = parseInt(document.getElementById('conv-dist-n').value);
        const m = parseInt(document.getElementById('conv-dist-m').value);
        const msgEl = document.getElementById('conv-dist-msg');

        msgEl.textContent = 'Running simulation...';

        setTimeout(() => {
            const result = simulateConvergenceInDistribution(n, m, 5, 2);

            const canvas = document.getElementById('conv-dist-chart');
            drawHistogramWithNormal(canvas, result.standardizedMeans, 0, 1, `CLT: √n(X̄ₙ - μ)/σ → N(0,1), n=${n}`);

            document.getElementById('conv-dist-results').style.display = 'block';
            msgEl.textContent = '✓ Simulation complete';
        }, 10);
    });

    // Bayes Theorem Calculator
    document.getElementById('bayes-calc-btn')?.addEventListener('click', () => {
        const prior = parseFloat(document.getElementById('bayes-prior').value);
        const likelihood = parseFloat(document.getElementById('bayes-likelihood').value);
        const likelihoodNeg = parseFloat(document.getElementById('bayes-likelihood-neg').value);

        const result = bayesTheorem(prior, likelihood, likelihoodNeg);

        document.getElementById('bayes-evidence').textContent = result.evidence.toFixed(6);
        document.getElementById('bayes-posterior').textContent = result.posterior.toFixed(6);

        document.getElementById('bayes-results').style.display = 'block';
    });

    // Beta-Binomial Inference
    document.getElementById('beta-binom-run-btn')?.addEventListener('click', () => {
        const successes = parseInt(document.getElementById('beta-successes').value);
        const failures = parseInt(document.getElementById('beta-failures').value);
        const priorAlpha = parseFloat(document.getElementById('beta-prior-alpha').value);
        const priorBeta = parseFloat(document.getElementById('beta-prior-beta').value);
        const msgEl = document.getElementById('beta-binom-msg');

        msgEl.textContent = 'Computing...';

        setTimeout(() => {
            const result = betaBinomialInference(successes, failures, priorAlpha, priorBeta);

            document.getElementById('beta-prior-mean').textContent = result.prior.mean.toFixed(4);
            document.getElementById('beta-posterior-mean').textContent = result.posterior.mean.toFixed(4);
            document.getElementById('beta-ci-lower').textContent = result.credibleInterval.lower.toFixed(4);
            document.getElementById('beta-ci-upper').textContent = result.credibleInterval.upper.toFixed(4);

            const canvas = document.getElementById('beta-chart');
            drawBetaComparison(canvas, result.prior.alpha, result.prior.beta,
                             result.posterior.alpha, result.posterior.beta);

            document.getElementById('beta-binom-results').style.display = 'block';
            msgEl.textContent = '✓ Complete';
        }, 10);
    });
});
