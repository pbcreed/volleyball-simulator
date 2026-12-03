const K = require('./kit'), lit = require('./lit');
module.exports = Array.from({ length: 24 }, (_, i) => i >= 17 ? lit(K.cell(i + 1)) : K.cell(i + 1));
