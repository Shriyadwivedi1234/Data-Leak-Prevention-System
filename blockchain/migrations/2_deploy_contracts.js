const DLPSystem = artifacts.require("DLPSystem");

module.exports = function (deployer) {
  deployer.deploy(DLPSystem);
};