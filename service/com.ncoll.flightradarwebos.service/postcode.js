'use strict';

const https = require('https');
const agent = new https.Agent({ keepAlive: true, maxSockets: 2 });

async function lookup(postcode) {
  const code = typeof postcode === 'string' ? postcode.replace(/\s/g, '').toUpperCase() : '';
  if (!/^(?:GIR|[A-Z]{1,2}\d[A-Z\d]?)\d[A-Z]{2}$/.test(code)) {
    throw new Error('Enter a full UK postcode');
  }

  const response = await new Promise((resolve, reject) => {
    const request = https.get('https://api.postcodes.io/postcodes/' + code, { agent }, resolve);
    request.on('error', reject);
    request.setTimeout(10000, () => request.destroy(new Error('Postcode lookup timed out')));
  });

  if (response.statusCode !== 200) {
    response.resume();
    if (response.statusCode === 404) throw new Error('Postcode not found');
    throw new Error('Postcode lookup unavailable');
  }

  let body = '';
  response.setEncoding('utf8');
  for await (const chunk of response) {
    body += chunk;
    if (body.length > 65536) throw new Error('Unexpected postcode response');
  }

  let result;
  try {
    result = JSON.parse(body).result;
  } catch {
    throw new Error('Unexpected postcode response');
  }
  if (
    !result ||
    typeof result.postcode !== 'string' ||
    !Number.isFinite(result.latitude) ||
    !Number.isFinite(result.longitude) ||
    Math.abs(result.latitude) > 90 ||
    Math.abs(result.longitude) > 180
  ) {
    throw new Error('Coordinates unavailable for this postcode');
  }
  return { postcode: result.postcode, lat: result.latitude, lon: result.longitude };
}

module.exports = { lookup };
