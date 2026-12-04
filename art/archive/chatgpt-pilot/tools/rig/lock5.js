const f = require('./b5.js'), g = require('./g5.js'); const out = f.slice(); out[3] = g[1]; module.exports = out; module.exports.batches = { '5-v2': out };
