const K = require('./kit'), tone = require('./tone');
module.exports = Array.from({ length: 24 }, (_, i) => (i === 5 || i === 6) ? tone(K.cell(i + 1)) : K.cell(i + 1));
