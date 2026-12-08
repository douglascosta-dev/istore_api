module.exports = function teardownDatabase() {
  globalThis.dropE2eDatabase?.();
};
