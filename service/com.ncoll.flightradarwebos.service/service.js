'use strict';

var Service = require('webos-service');
var opensky = require('./opensky');
var service = new Service('com.ncoll.flightradarwebos.service');
var credentials = require('./credentials');
const vault = require('./vault');
const limits = require('./limits').createLimits();
let account;
function makeClient(config) {
  return opensky.createClient({ ...(config || {}), limits });
}
var client;
try {
  account = vault.load();
  client = makeClient(account ? account.opensky : credentials.readDevice());
} catch {
  // No anonymous fallback if a credential file is present but unsafe.
  client = null;
}
var postcode = require('./postcode');
var routes = require('./routes');
function getKey() {
  // Only a confirmed absent vault permits the developer-file fallback.
  if (account === undefined) throw Error('Account unreadable');
  return account === null ? credentials.readOpenAI() : account.openai;
}
const lookupRoute = routes.createLookup(undefined, Date.now, limits);
const story = require('./stories').createStory({ getKey, lookup: lookupRoute, limits });
service.register('prepareAccount', (message) => {
  try {
    message.respond({ returnValue: true, publicKey: vault.begin() });
  } catch {
    message.respond({ returnValue: false, errorText: 'Cannot prepare account' });
  }
});
service.register('installAccount', (message) => {
  try {
    account = vault.accept(payload(message));
    client = makeClient(account.opensky);
    message.respond({ returnValue: true });
  } catch (e) {
    message.respond({ returnValue: false, failure: e.code || 'invalid' });
  }
});
function respond(message, promise) {
  promise.then(
    function (data) {
      message.respond({ returnValue: true, data: data });
    },
    function (err) {
      message.respond({
        returnValue: false,
        error: err.message,
        statusCode: err.statusCode || null,
        retryAfter: err.retryAfter || null,
      });
    },
  );
}
function payload(message) {
  return message.payload || {};
}

const methods = require('./methods').createMethods({
  getClient: () => client,
  getKey,
  lookupRoute,
  story,
  postcode: postcode.lookup,
});
for (const [name, handler] of Object.entries(methods)) {
  service.register(name, (message) =>
    respond(
      message,
      Promise.resolve().then(() => handler(payload(message))),
    ),
  );
}

service.register('ping', function (message) {
  message.respond({
    returnValue: true,
    status: client ? 'ok' : 'credential-error',
    nodeVersion: process.version,
    authenticated: !!(client && client.authenticated),
  });
});
service.activityManager.idleTimeout = 60;
