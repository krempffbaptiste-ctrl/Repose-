// Command-line scripts are server code: let them import modules guarded by "server-only".
const id = require.resolve("server-only"); require.cache[id] = { id, filename: id, loaded: true, exports: {} };
