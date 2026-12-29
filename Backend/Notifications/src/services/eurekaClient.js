const { Eureka } = require('eureka-js-client');
const config = require('../config/env');

let client = null;

function startEureka() {
  if (!config.eureka.enabled) {
    console.log('[Eureka] Disabled via EUREKA_ENABLED=false');
    return null;
  }

  const appName = config.serviceName.toUpperCase();
  const instanceId = `${config.eureka.ip}:${config.serviceName}:${config.port}`;

  client = new Eureka({
    instance: {
      instanceId,
      app: appName,
      hostName: config.eureka.ip,
      ipAddr: config.eureka.ip,
      statusPageUrl: `http://${config.eureka.ip}:${config.port}/actuator/info`,
      healthCheckUrl: `http://${config.eureka.ip}:${config.port}/actuator/health`,
      port: {
        $: config.port,
        '@enabled': true
      },
      vipAddress: config.serviceName,
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn'
      }
    },
    eureka: {
      host: config.eureka.host,
      port: config.eureka.port,
      servicePath: '/eureka/apps/',
      maxRetries: 3,
      requestRetryDelay: 3000
    },
    logger: {
      info: (msg) => console.log(`[Eureka] ${msg}`),
      warn: (msg) => console.warn(`[Eureka] ${msg}`),
      error: (msg) => console.warn(`[Eureka] ${msg}`),
      debug: () => {}
    }
  });

  client.start((err) => {
    if (err) {
      console.warn(`[Eureka] Registration deferred (${err.message}). Service continues locally on :${config.port}.`);
    } else {
      console.log(`[Eureka] Registered ${config.serviceName} on ${config.eureka.ip}:${config.port}`);
    }
  });

  return client;
}

function stopEureka() {
  return new Promise((resolve) => {
    if (!client) return resolve();
    try {
      client.stop(() => resolve());
    } catch {
      resolve();
    }
  });
}

module.exports = { startEureka, stopEureka };

