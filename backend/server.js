// server.js
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const { spawn } = require('child_process');
const bodyParser = require('body-parser');

const app = express();
app.use(helmet());
app.use(bodyParser.json({ limit: '1mb' }));
app.use(bodyParser.urlencoded({ extended: true }));

app.use(cors({
    origin: 'http://localhost:5173', // allow only your frontend origin
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(sqliGuardMiddleware);

// Simple rate limiter
app.use(rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 200
}));

/**
 * SQLi detection regex:
 * - looks for SQL keywords, comment tokens, inline queries, tautologies
 * - NOTE: regex detection is heuristic — it helps but is not foolproof.
 */
// stronger SQLi detection regex (drop-in replacement)
// Keep this as a single RegExp to be used the same way as before.
const sqliRegex = new RegExp(
    [
        // common SQL keywords (word boundaries)
        "\\b(select|insert|update|delete|drop|truncate|replace|alter|create|grant|revoke|union|exec|execute|declare|cast|convert|load_file|into outfile|information_schema)\\b",

        // union variants (union all select, union select)
        "\\bunion\\b\\s+(all\\s+)?\\bselect\\b",

        // tautologies: numeric and quoted e.g. or 1=1, or '1'='1', or 'a'='a'
        "\\b(or|and)\\b\\s+\\d+\\s*=\\s*\\d+",
        "\\b(or|and)\\b\\s+'?\\d+'?\\s*=\\s*'?\\d+'?",
        "\\b(or|and)\\b\\s+'[^']+'\\s*=\\s*'[^']+'",

        // stacked query / statement terminator patterns
        ";",                         // semicolon (stacked queries)
        "--",                        // SQL line comment
        "/\\*", "\\*\\/",            // block comments /* ... */

        // string terminator followed by SQL punctuation e.g. ' ; --
        "('|\")\\s*;\\s*(--)?",

        // time-based / heavy functions used in blind SQLi
        "\\bsleep\\s*\\(",           // sleep(10)
        "\\bbenchmark\\s*\\(",
        "\\bload_file\\s*\\(",

        // exec/execute/sp_/xp_ style T-SQL calls
        "\\b(exec|execute)\\b",
        "\\bsp_\\w+\\b",             // stored proc like sp_help
        "\\bxp_\\w+\\b",             // xp_cmdshell etc.

        // hex/char tricks and CHAR()/CHR()
        "\\b0x[0-9a-f]{2,}\\b",      // hex encoded like 0x616263
        "\\bchar\\s*\\(|\\bchr\\s*\\(",

        // SELECT ... FROM short-distance (avoid matching huge innocuous text)
        "\\bselect\\b[^;]{0,200}\\bfrom\\b",

        // file / export patterns
        "\\binto\\b\\s+outfile\\b",
        "\\binto\\b\\s+dumpfile\\b",

        // information_schema exfil patterns and group_concat
        "\\binformation_schema\\b",
        "\\bgroup_concat\\b",
        "\\bconcat\\s*\\(",

        // typical injection shortcuts
        "'or'\\s+'1'='1'",           // literal patterns sometimes obfuscated
        "\"or\"\\s+\"1\"=\"1\""
    ].join('|'),
    'i'
);


/**
 * Middleware to scan all incoming string fields in query, params, body.
 * If suspicious content found, either reject or mark.
 */
function sqliGuardMiddleware(req, res, next) {
    const suspicious = [];

    function scanObject(obj, path = '') {
        if (!obj) return;
        if (typeof obj === 'string') {
            if (sqliRegex.test(obj)) suspicious.push({ path, value: obj });
        } else if (Array.isArray(obj)) {
            obj.forEach((v, i) => scanObject(v, `${path}[${i}]`));
        } else if (typeof obj === 'object') {
            Object.entries(obj).forEach(([k, v]) => scanObject(v, path ? `${path}.${k}` : k));
        } else if (typeof obj === 'number' || typeof obj === 'boolean') {
            // ignore
        }
    }

    scanObject(req.query, 'query');
    scanObject(req.params, 'params');
    scanObject(req.body, 'body');

    if (suspicious.length > 0) {
        // Option A: reject the request
        return res.status(400).json({
            ok: false,
            error: 'Potential SQL injection or suspicious input detected.',
            suspicious
        });

        // Option B (alternative): mark the request and continue
        // req.suspicious = suspicious; next();
    }

    next();
}




// Example endpoint: receive arbitrary input fields, pass to model
app.post('/predict', async (req, res) => {
    console.log('=== /predict incoming body ===');
    try { console.log(JSON.stringify(req.body)); } catch (e) { console.log('could not stringify body', req.body); }
    console.log('================================');

    const payload = {
        input: req.body,
        meta: {
            ip: req.ip,
            userAgent: req.get('User-Agent') || null,
            ts: Date.now()
        }
    };

    const pythonPath = "C:\\Users\\91866\\Downloads\\devdas-pay-app (2)\\backend\\.venv\\Scripts\\python.exe";

    const py = spawn(pythonPath, ["inference.py"], {
        cwd: __dirname,
        stdio: ['pipe', 'pipe', 'pipe']
    });

    let stdout = '';
    let stderr = '';

    // Ensure we only send one response
    let responded = false;
    const safeSend = (fn) => {
        if (responded || res.headersSent) return;
        responded = true;
        try { fn(); } catch (e) { console.error('safeSend error:', e); }
    };

    py.stdout.on('data', (data) => { stdout += data.toString(); });
    py.stderr.on('data', (data) => {
        stderr += data.toString();
        console.error('PY STDERR:', data.toString());
    });

    py.on('error', (err) => {
        console.error('Failed to start python process:', err);
        safeSend(() => res.status(500).json({ ok: false, error: 'Failed to run inference', details: String(err) }));
    });

    py.on('close', (code, signal) => {
        // If we already responded in the error handler, don't respond again
        if (code !== 0) {
            console.error('Python process exited with non-zero code:', code, 'stderr:', stderr);
            safeSend(() => res.status(500).json({ ok: false, error: 'Inference failed', code, details: stderr }));
            return;
        }

        // Normal successful exit: parse stdout
        try {
            const result = JSON.parse(stdout);
            safeSend(() => res.json({ ok: true, result }));
        } catch (e) {
            console.error('Invalid JSON from python:', stdout, stderr);
            safeSend(() => res.status(500).json({ ok: false, error: 'Invalid inference response', stdout, stderr }));
        }
    });

    // Protect stdin write errors (wrap in try/catch)
    try {
        py.stdin.write(JSON.stringify(payload));
        py.stdin.end();
    } catch (e) {
        console.error('Failed writing to python stdin:', e);
        safeSend(() => res.status(500).json({ ok: false, error: 'Failed to send payload to inference process' }));
    }

    // Optional: set a max timeout in case child hangs
    const killTimeout = setTimeout(() => {
        if (!responded && !res.headersSent) {
            console.warn('Inference timed out, killing process');
            try { py.kill('SIGKILL'); } catch (e) { /* ignore */ }
            safeSend(() => res.status(504).json({ ok: false, error: 'Inference timed out' }));
        }
    }, 30_000); // 30s timeout

    // Clear timeout once process ends (but do not send another response)
    py.on('exit', () => clearTimeout(killTimeout));
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
});

