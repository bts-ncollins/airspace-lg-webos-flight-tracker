'use strict';

// All artwork uses local vector paths. One side profile runs from nose x=0 to tail x=2000.
// Hull depth and fin rise (above the crown) are in the same units. These are
// illustrative proportions, not scale drawings or verified individual paint schemes.
window.Fleet = (() => {
  const types = new Map();
  function family(shape, category, entries) {
    for (const [code, label, d, t, seats, fan] of entries)
      types.set(code, { typeName: label, shape, category, d, t, seats, fan });
  }
  family('airbus', 'airliner', [
    ['A318', 'Airbus A318', 245, 389, 28, 165],
    ['A319', 'Airbus A319', 232, 357, 31, 149],
    ['A320', 'Airbus A320', 211, 330, 36, 136],
    ['A20N', 'Airbus A320neo', 211, 330, 36, 151],
    ['A19N', 'Airbus A319neo', 232, 357, 31, 165],
    ['A321', 'Airbus A321', 178, 276, 43, 115],
    ['A21N', 'Airbus A321neo', 178, 276, 43, 127],
    ['A332', 'Airbus A330-200', 193, 286, 56, 121],
    ['A333', 'Airbus A330-300', 178, 249, 63, 112],
    ['A338', 'Airbus A330-800', 193, 286, 56, 127],
    ['A339', 'Airbus A330-900', 178, 249, 63, 118],
    ['A359', 'Airbus A350-900', 179, 252, 66, 126],
    ['A35K', 'Airbus A350-1000', 161, 211, 75, 116],
    ['BCS1', 'Airbus A220-100', 202, 314, 31, 139],
    ['BCS3', 'Airbus A220-300', 185, 296, 36, 131],
  ]);
  family('super', 'airliner', [['A388', 'Airbus A380-800', 239, 318, 71, 111]]);
  family('boeing', 'airliner', [
    ['B733', 'Boeing 737-300', 222, 319, 31, 126],
    ['B734', 'Boeing 737-400', 205, 297, 36, 121],
    ['B735', 'Boeing 737-500', 242, 349, 29, 140],
    ['B736', 'Boeing 737-600', 235, 351, 29, 135],
    ['B737', 'Boeing 737-700', 220, 334, 32, 131],
    ['B738', 'Boeing 737-800', 192, 298, 38, 116],
    ['B739', 'Boeing 737-900', 178, 273, 41, 106],
    ['B37M', 'Boeing 737 MAX 7', 213, 331, 34, 132],
    ['B38M', 'Boeing 737 MAX 8', 192, 298, 38, 122],
    ['B39M', 'Boeing 737 MAX 9', 178, 273, 41, 114],
    ['B3XM', 'Boeing 737 MAX 10', 171, 262, 43, 108],
    ['B752', 'Boeing 757-200', 166, 326, 49, 117],
    ['B753', 'Boeing 757-300', 139, 269, 56, 104],
    ['B762', 'Boeing 767-200', 200, 311, 48, 119],
    ['B763', 'Boeing 767-300', 184, 277, 54, 112],
    ['B764', 'Boeing 767-400', 170, 247, 62, 104],
    ['B772', 'Boeing 777-200', 194, 277, 61, 132],
    ['B77L', 'Boeing 777-200LR', 194, 277, 61, 136],
    ['B773', 'Boeing 777-300', 168, 234, 75, 110],
    ['B77W', 'Boeing 777-300ER', 168, 234, 75, 117],
    ['B77X', 'Boeing 777-9', 165, 224, 78, 121],
    ['B788', 'Boeing 787-8', 196, 266, 51, 136],
    ['B789', 'Boeing 787-9', 180, 241, 59, 124],
    ['B78X', 'Boeing 787-10', 168, 223, 65, 113],
  ]);
  family('jumbo', 'airliner', [
    ['B742', 'Boeing 747-200', 187, 287, 70, 101],
    ['B744', 'Boeing 747-400', 187, 287, 70, 104],
    ['B748', 'Boeing 747-8', 173, 271, 76, 100],
  ]);
  family('embraer', 'regional', [
    ['E170', 'Embraer 170', 207, 293, 24, 115],
    ['E75L', 'Embraer 175', 194, 282, 27, 111],
    ['E190', 'Embraer 190', 175, 270, 31, 112],
    ['E195', 'Embraer 195', 164, 252, 34, 105],
    ['E290', 'Embraer E190-E2', 175, 270, 31, 132],
    ['E295', 'Embraer E195-E2', 153, 235, 36, 121],
  ]);
  family('atr', 'regional', [
    ['AT43', 'ATR 42', 235, 318, 19, 91],
    ['AT72', 'ATR 72', 203, 278, 25, 82],
  ]);
  family('light', 'light', [
    ['C172', 'Cessna 172', 257, 259],
    ['C182', 'Cessna 182', 257, 259],
    ['P28A', 'Piper PA-28', 272, 244],
    ['P28R', 'Piper Arrow', 272, 244],
  ]);
  family('heli', 'helicopter', [
    ['EC35', 'Airbus H135', 318, 127],
    ['EC45', 'Airbus H145', 328, 135],
  ]);
  const aliases = {
    A380: 'A388',
    A350: 'A359',
    A330: 'A333',
    A320NEO: 'A20N',
    A321NEO: 'A21N',
    A220: 'BCS3',
    B747: 'B744',
    B757: 'B752',
    B767: 'B763',
    B777: 'B772',
    B787: 'B789',
    AT75: 'AT72',
    AT76: 'AT72',
    AT45: 'AT43',
    AT46: 'AT43',
    E75S: 'E75L',
    E175: 'E75L',
    H135: 'EC35',
    H145: 'EC45',
    PA28: 'P28A',
  };
  // Family identifications select a representative profile without claiming a subtype.
  const familyNames = {
    A350: 'Airbus A350',
    A330: 'Airbus A330',
    A220: 'Airbus A220',
    B747: 'Boeing 747',
    B757: 'Boeing 757',
    B767: 'Boeing 767',
    B777: 'Boeing 777',
    B787: 'Boeing 787',
  };
  // Airline, fuselage lettering, fin, accent, engine paint and title colour.
  const paint = new Map(
    Object.entries({
      BAW: ['British Airways', 'BRITISH AIRWAYS', '#fbfbfb', '#d8062c', '#102d61', '#122952'],
      UAE: ['Emirates', 'Emirates', '#ffffff', '#d90f24', '#f4f4f1', '#b1822b'],
      EZY: ['easyJet', 'easyJet', '#ff6100', '#ff6100', '#fc6000', '#ff6100'],
      RYR: ['Ryanair', 'RYANAIR', '#10204a', '#f6c844', '#ebedf0', '#101d41'],
      EXS: ['Jet2', 'Jet2.com', '#d50b29', '#dc0d2e', '#da1030', '#c30b21'],
      VIR: ['Virgin Atlantic', 'virgin atlantic', '#c90031', '#e80131', '#cf002f', '#392340'],
      EIN: ['Aer Lingus', 'Aer Lingus', '#007c75', '#85c83a', '#087970', '#08695e'],
      TOM: ['TUI', 'TUI', '#73cff5', '#ec1132', '#68cafa', '#e90028'],
      DLH: ['Lufthansa', 'Lufthansa', '#09234d', '#08214a', '#f9f9f9', '#08214a'],
      KLM: ['KLM', 'KLM', '#f8f8fa', '#00a7df', '#fcfcfc', '#ffffff'],
      AFR: ['Air France', 'AIRFRANCE', '#ffffff', '#dc1225', '#f9fafa', '#111e49'],
      WZZ: ['Wizz Air', 'WIZZ', '#bd0064', '#713897', '#ab135a', '#fff'],
      SWR: ['SWISS', 'SWISS', '#ed0b22', '#f90018', '#fafafa', '#ec0522'],
      IBE: ['Iberia', 'IBERIA', '#ee1926', '#ffb000', '#fcfaf9', '#d91226'],
      FIN: ['Finnair', 'FINNAIR', '#fbfbfd', '#142550', '#fbfbfd', '#111e4d'],
      QTR: ['Qatar Airways', 'QATAR', '#c7c8cb', '#7a0f3d', '#d5d7da', '#681035'],
      SIA: ['Singapore Airlines', 'SINGAPORE AIRLINES', '#092351', '#edaf3e', '#f5f7f8', '#092351'],
      THY: ['Turkish Airlines', 'TURKISH AIRLINES', '#d61126', '#dd0f22', '#fff', '#102041'],
      ETD: ['Etihad', 'ETIHAD', '#eccb86', '#af7a35', '#f3e8d2', '#ae7a31'],
      CPA: ['Cathay Pacific', 'CATHAY PACIFIC', '#005858', '#007673', '#c9dadc', '#065453'],
      AAL: ['American Airlines', 'American', '#e3e5e8', '#c6223c', '#d1d6df', '#253c56'],
      '': ['', '', '#607487', '#8ca7ba', '#a8bbcf', '#314662'],
    }),
  );
  const similar = {
    EJU: 'EZY',
    EZS: 'EZY',
    RUK: 'RYR',
    MAY: 'RYR',
    SHT: 'BAW',
    CFE: 'BAW',
    WUK: 'WZZ',
    WMT: 'WZZ',
    TFL: 'TOM',
    TUI: 'TOM',
    KLC: 'KLM',
  };
  const examples = [
    { name: 'British Airways', type: 'A35K', operator: 'BAW', registration: 'G-XWBG' },
    { name: 'Emirates', type: 'A388', operator: 'UAE', registration: 'A6-EEA' },
    { name: 'easyJet', type: 'A20N', operator: 'EZY', registration: 'G-UZHA' },
    { name: 'Ryanair', type: 'B738', operator: 'RYR' },
    { name: 'Virgin Atlantic', type: 'B789', operator: 'VIR' },
    { name: 'KLM', type: 'E190', operator: 'KLM' },
    { name: 'Cargo', type: 'B748', operator: '' },
    { name: 'Regional', type: 'AT72', operator: '' },
    { name: 'Light aircraft', type: 'C172', operator: '' },
    { name: 'Helicopter', type: 'EC35', operator: '' },
  ];
  const knownRegistrations = new Map(
    examples.filter((a) => a.registration).map((a) => [a.registration.replace('-', ''), a]),
  );
  const code = (v) =>
    String(v || '')
      .trim()
      .toUpperCase();
  function describe(flight = {}) {
    const registration = code(flight.registration);
    const match = knownRegistrations.get(registration.replace('-', ''));
    const raw = code(match?.type || flight.type);
    const type = types.has(raw) ? raw : aliases[raw] || raw;
    const frame = types.get(type);
    const explicit = code(match?.operator || flight.operator);
    const prefix = /^([A-Z]{3})(?=\d)/.exec(code(flight.callsign))?.[1];
    const requested = explicit || prefix || '';
    const operator = paint.has(requested) ? requested : similar[requested] || '';
    const branded = paint.has(operator) ? operator : '';
    const scheme = paint.get(branded);
    const group = flight.group ?? { 2: 1, 3: 0, 4: 0, 5: 0, 6: 0, 8: 2 }[flight.category];
    const category = frame?.category || ['airliner', 'light', 'helicopter'][group] || 'unknown';
    const genericType = { airliner: 'Airliner', light: 'Light aircraft', helicopter: 'Helicopter' }[category];
    return {
      type,
      typeName: familyNames[raw] || frame?.typeName || raw || genericType || '',
      registration,
      operator: branded,
      inferred: !!branded && !explicit,
      airline: scheme[0],
      colour: scheme[3],
      category,
    };
  }
  function draw(canvas, flight, { view = 0, caption = false, transparent = true, mirrorLabels = false } = {}) {
    const info = describe(flight);
    const { type, registration } = info;
    const op = types.has(type) && ['airliner', 'regional'].includes(info.category) ? info.operator : '';
    if (type === 'A35K' && op === 'BAW') return drawA350(canvas, view, caption, registration, transparent);
    const frame =
      types.get(type) ||
      {
        light: types.get('C172'),
        helicopter: types.get('EC35'),
        airliner: types.get(flight?.category === 6 ? 'B772' : 'A320'),
      }[info.category];
    const { d = 185, t = 252, seats = 40, fan = 120, shape = 'generic' } = frame || {};
    const [, title, fin, accent, engine, ink] = paint.get(op);
    const jumbo = shape === 'jumbo',
      superjet = shape === 'super',
      quad = jumbo || superjet;
    const turbo = shape === 'atr',
      rotor = shape === 'heli',
      light = shape === 'light';
    const W = canvas.width,
      H = canvas.height,
      g = canvas.getContext('2d');
    function fill(path, c) {
      g.fillStyle = c;
      g.fill(new Path2D(path));
    }
    function stroke(path, c = '#26374880', w = 1) {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke(new Path2D(path));
    }
    function ellipse(x, y, a, b, c) {
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
      g.fillStyle = c;
      g.fill();
    }
    function text(s, x, y, size, c, font = 'Arial', max = 500, weight = 700) {
      g.fillStyle = c;
      g.font = weight + ' ' + size + 'px ' + font;
      g.textAlign = 'center';
      g.save();
      g.translate(x, y);
      if (mirrorLabels) g.scale(-1, 1);
      g.fillText(s, 0, 0, max);
      g.restore();
    }
    function gradient(y, end, ...colours) {
      const grad = g.createLinearGradient(0, y, 0, end);
      colours.forEach((c, i) => grad.addColorStop(i / (colours.length - 1), c));
      return grad;
    }
    function metal(y, end) {
      return gradient(y, end, '#7e93a5', '#f7fafd', '#c2ccd4', '#8596a8', '#2e435e', '#6c8196');
    }
    function local(x, y, sx = 1, sy = sx) {
      g.save();
      g.translate(x, y);
      g.scale(sx, sy);
    }
    function clip(path) {
      g.save();
      g.clip(new Path2D(path));
    }
    const end = () => g.restore();
    const white = '#fff',
      navy = '#102855',
      dark = '#122131',
      glass = gradient(45, 86, '#55758c', '#1a3046', '#0a151f');
    const finX = 1965 - 1.51 * t;
    function tail() {
      local(finX, -t, (1965 - finX) / 480, t / 320);
      const finPath = turbo
        ? 'M14 335L232 12L413 8L447 395L326 411Z'
        : 'M0 325Q51 308 85 250L247 7Q251 1 261 1L395 1Q401 1 402 14L423 345L457 402L372 404L0 361Z';
      fill(finPath, fin);
      clip(finPath);
      switch (op) {
        case 'UAE':
          fill('M114 13Q409 32 495 311L103 281Z', '#028a56');
          fill('M94 52Q399 96 490 323L101 315Z', white);
          fill('M67 80Q391 159 489 334L12 321Z', '#181c20');
          fill('M104 144Q302 201 499 351L498 420H-28L-28 354Z', accent);
          stroke('M125 163Q380 273 423 361', white, 6);
          break;
        case 'BAW':
          fill('M182 -18Q482 102 450 293Q323 128 116 89Z M48 167Q196 206 337 357H4Z', navy);
          fill(
            'M95 87Q340 132 535 374L407 352Q251 163 101 133Z M263 -21L387 -12L453 188Q407 57 263 -21',
            accent,
          );
          break;
        case 'EZY':
        case 'VIR':
        case 'EXS':
          local(274, 191);
          g.rotate(-0.63);
          text(
            op === 'VIR' ? 'Virgin' : title,
            0,
            24,
            op === 'EZY' ? 71 : 60,
            white,
            op === 'VIR' ? 'Georgia' : 'Arial',
            265,
          );
          end();
          break;
        case 'EIN':
          for (let a = 0; a < 3; a++) {
            local(289, 177);
            g.rotate((a * 2 * Math.PI) / 3);
            fill('M0 3C-95 -65 -21 -100 0 -64C31 -112 93 -48 0 3', '#95d53b');
            end();
          }
          stroke('M289 175Q307 215 272 252', '#95d53b', 9);
          break;
        case 'KLM':
          text('KLM', 288, 218, 61, accent);
          for (let n = 0; n < 4; n++) ellipse(243 + n * 30, 151, 12, 12, accent);
          stroke('M233 174H345 M288 99V133 M271 116H305', accent, 8);
          break;
        case 'SWR':
          fill('M265 96H314V143H361V192H314V239H265V192H218V143H265Z', white);
          break;
        case 'AFR':
        case 'AAL':
          if (op === 'AAL') {
            for (let i = 0; i < 11; i++) fill('M0 ' + i * 31 + 'h480v22H0Z', i < 4 ? '#164779' : accent);
            fill('M0 0H408L88 186Z', '#15508b');
          } else {
            fill('M43 319L284 0H334L135 320ZM151 319L353 0H402L236 320Z', navy);
            fill('M259 320L420 0H493L341 320Z', accent);
          }
          break;
        case 'DLH':
        case 'THY':
          ellipse(293, 169, 95, 95, white);
          if (op === 'DLH') {
            ellipse(293, 169, 88, 88, fin);
            fill('M199 125L251 136L303 169L280 124L367 137L312 147L356 185L289 191L245 144Z', white);
          } else fill('M215 218Q283 210 257 157L217 109Q334 127 315 189L376 174Z', fin);
          break;
        case 'TOM':
          stroke('M236 122H303Q262 251 354 175', accent, 18);
          ellipse(351, 116, 14, 14, accent);
          break;
        case 'RYR':
          fill('M203 105Q281 140 376 79L345 137Q299 167 292 252L248 229Q197 170 203 105', accent);
          fill('M232 139L315 149L275 225Z', fin);
          for (let i = 0; i < 5; i++) stroke('M' + (240 + i * 15) + ' 140L271 225', accent, 3);
          break;
        case 'SIA':
          stroke(
            'M228 65L345 198L315 243H228L267 223L202 150 M264 54L366 176 M207 94L300 200L290 214',
            accent,
            13,
          );
          break;
        case 'WZZ':
          text('W!', 290, 209, 100, white);
          fill('M50 196L488 309V340H0Z', accent);
          break;
        case 'CPA':
          fill('M152 185Q222 207 411 104L264 220L165 211L260 236Z', white);
          break;
        case 'IBE':
          fill('M23 283Q324 233 405 4L502 321H5Z', accent);
          fill('M23 339Q366 268 443 87L476 334Z', '#ff7534');
          break;
        case 'ETD':
          fill('M26 340L181 144L236 254L402 36L456 188L228 333Z', '#bd8e4e');
          fill('M134 88L304 186L320 1L421 143L191 332Z', '#f8dfb7');
          fill('M236 254L350 220L456 329L282 329Z', '#84522e');
          break;
        case 'FIN':
          fill('M120 296L213 100L416 58L365 110L268 133L249 169L360 144L319 192L227 214L187 293Z', accent);
          break;
        case 'QTR':
          fill(
            'M172 224L260 160Q306 138 389 209Q331 202 315 240L350 284Q259 264 237 205Z M251 159Q354 97 398 35Q348 132 251 159 M236 164L361 44Q335 113 236 164',
            accent,
          );
          break;
        default:
          fill('M7 307L428 92L477 147L0 334Z M149 131L375 17L383 38L146 163Z', '#ffffff52');
      }
      fill(finPath, gradient(0, 340, '#ffffff24', '#0000', '#00000008', '#0a192858'));
      fill('M349 0H425L440 345H373Z', gradient(0, 345, '#ffffff49', '#263e5a0f', '#080e2036'));
      stroke('M349 4L370 244L380 249L385 329 M170 118L294 142L356 128 M112 240L368 246', '#15233756', 1.3);
      stroke(
        'M238 44L273 4 M149 185L248 34 M225 49L349 42 M299 145L279 246 M351 74L404 73 M358 185L417 181 M371 285L421 277',
        '#15233744',
        1,
      );
      stroke('M86 252L248 8L397 3 M353 4L372 238', '#fff7', 2);
      text(
        registration.slice(-3),
        316,
        22,
        13,
        ['UAE', 'BAW', 'FIN', 'AFR', 'KLM'].includes(op) ? navy : white,
      );
      end();
      if (turbo) {
        fill('M119 2L369 -9L495 9L255 21Z', metal(-9, 22));
      }
      end();
    }
    function hull() {
      local(0, 0, 1, d / 200);
      const outline =
        (jumbo
          ? 'M0 119Q8 79 59 60Q103 -48 225 -52H471Q556 -48 610 -19Q654 0 746 0'
          : 'M0 119Q2 96 58 79Q112 1 239 0') +
        'H1530Q1639 0 1742 20L1979 60Q2006 65 1998 77L1974 84Q1851 96 1716 145Q1585 200 1400 200H294Q26 198 0 119Z';
      const base =
        op === 'QTR'
          ? '#d1d3da'
          : ['AAL', 'EXS', 'VIR'].includes(op)
            ? '#dcdee3'
            : op === 'ETD'
              ? '#f1e9dd'
              : '#f7f8f9';
      fill(outline, base);
      clip(outline);
      if (op === 'KLM' || op === 'TOM')
        fill('M-10 -80H2050V-4Q1794 84 1411 119H-10Z', op === 'KLM' ? '#009fd6' : '#8adaff');
      if (op === 'BAW' || op === 'RYR') {
        fill('M-5 141Q240 147 985 140T1844 110L1612 227H30Z', navy);
        if (op === 'RYR') stroke('M-5 141Q240 147 985 140T1844 110', '#fcce46', 8);
      }
      if (op === 'EZY') {
        fill('M0 147Q345 223 1061 151Q1364 121 1616 -3H2000V220H0Z', accent);
        stroke('M324 182Q1318 193 1697 -31', '#ffffffe0', 4);
      }
      if (op === 'UAE') fill('M1543 -16Q1702 55 1964 63L1955 22L1780 -12Z', accent);
      if (op === 'EIN' || op === 'DLH' || op === 'CPA' || op === 'VIR' || op === 'EXS' || op === 'WZZ') {
        fill('M1420 -11Q1595 74 1648 198L2030 139V-9Z', fin);
        if (op === 'WZZ') fill('M-12 -14H1045L1375 210H-10Z', '#c8086b');
      }
      if (op === 'SIA') {
        stroke('M-5 91H1576Q1856 76 1887 3', accent, 42);
        stroke('M-5 91H1576Q1856 76 1887 3', fin, 33);
        stroke('M-5 91H1576Q1856 76 1887 3', white, 22);
      }
      if (op === 'QTR') fill('M-8 148Q902 134 1850 144L1551 208H0Z', white);
      if (op === 'TOM') fill('M1332 -2L1647 191L1834 136L1589 -18Z', '#1265ae');
      if (!op) stroke('M0 119H1400Q1714 117 1829 4', fin, 7);
      fill(
        outline,
        gradient(
          0,
          201,
          '#0a244429',
          '#fff4',
          '#fff1',
          '#0000',
          '#22355025',
          '#192e4c58',
          '#2d3c50a6',
          '#172333b5',
          '#99afc1a2',
        ),
      );
      stroke('M85 47Q137 3 272 2H1512Q1660 0 1882 46', '#ffffffa1', 4);
      for (let x = 151; x < 1820; x += 53) stroke('M' + x + ' -55q-16 115 5 258', '#122d4612', 0.8);
      const deck = superjet ? [49, 111] : [91];
      if (jumbo) deck.push(8);
      const exitXs =
        seats > 60
          ? [190, 556, 1009, 1364, 1621]
          : seats > 42
            ? [196, 670, 1221, 1614]
            : turbo
              ? [267, 1542]
              : [234, 910, 971, 1580];
      for (const y of deck) {
        const narrow = seats < 43;
        const radius = narrow ? 6.5 : 4.2;
        for (let x = turbo ? 308 : 258; x < (y === 8 ? 515 : 1640); x += 1400 / seats) {
          if (exitXs.some((xd) => Math.abs(xd - x) < (narrow ? 28 : 21))) continue;
          ellipse(x, y + 1, radius + 1.5, radius * 1.61, '#fff9');
          ellipse(x, y, radius, radius * 1.51, dark);
          ellipse(x, y - 2, radius * 0.69, radius * 0.63, '#648499');
        }
        for (const x of exitXs) {
          if (y === 8 && x > 500) continue;
          const half = narrow ? 19 : 12,
            height = superjet ? 48 : narrow ? 94 : 77;
          local(x, y, half, height);
          const panel = 'M-1 -.26Q-1 -.41 -.49 -.41H.49Q1 -.41 1 -.26V.54Q1 .69 .5 .69H-.5Q-1 .69 -1 .54Z';
          fill(panel, '#ebeff558');
          stroke(panel, '#1e3240aa', 0.034);
          end();
          ellipse(x, y, radius, radius * 1.35, dark);
          stroke('M' + (x - half * 0.61) + ' ' + (y + radius * 2.5) + 'h' + half * 0.82, '#4d5967', 2);
          stroke('M' + (x - half * 0.72) + ' ' + (y + height * 0.55) + 'h' + half * 1.44, '#ffffffb5', 1.6);
          fill('M' + (x + half * 0.53) + ' ' + (y + radius * 2) + 'h3v5h-3Z', '#5065809e');
          fill('M' + (x - 4) + ' ' + (y - height * 0.43) + 'h8v3h-8Z', '#c94733');
        }
      }
      if (title) {
        if (superjet) {
          text(title, 372, 93, 52, ink, 'Georgia', 306);
          if (op === 'UAE') text('الإمارات', 645, 85, 30, ink, 'serif', 117);
        } else {
          const size = op === 'EZY' ? 77 : op === 'VIR' ? 51 : 45;
          text(
            title,
            jumbo ? 885 : seats > 55 ? 370 : 477,
            jumbo ? 62 : op === 'EZY' ? 71 : 61,
            size,
            ink,
            ['RYR', 'BAW', 'UAE', 'SIA', 'CPA', 'QTR'].includes(op) ? 'Georgia' : 'Arial',
            jumbo ? 359 : seats > 55 ? 305 : 385,
          );
          if (op === 'BAW') {
            local(seats > 55 ? 0 : 139, 0);
            fill('M543 37Q611 24 633 42L579 62L605 43Q568 32 543 37', '#cf122b');
            end();
          }
          if (op === 'AFR') fill('M673 59L691 29L703 29L686 59Z', '#eb112b');
        }
      }
      text(
        registration,
        1490,
        superjet ? 139 : 120,
        14,
        op === 'EZY' || op === 'WZZ' ? white : dark,
        'Arial',
        107,
      );
      stroke(
        'M53 79Q38 113 65 170M102 120L140 121M113 126L124 126 M233 161H438V190H233Z M1240 158H1444V185H1240Z',
        '#14223750',
        1,
      );
      local(jumbo ? 38 : 0, jumbo ? -46 : superjet ? 14 : 0);
      if (type.startsWith('A35') || type.startsWith('B78'))
        fill('M47 80L75 48Q121 40 156 55Q173 67 143 79Z', dark);
      const windscreen =
        shape === 'boeing' || jumbo
          ? 'M53 76L71 51L96 49L88 72Z M95 71L101 49L126 49L128 69Z M133 67L131 50L147 54L149 63Z'
          : 'M53 75L71 51L93 49L85 74Z M91 73L99 49L126 49L129 70Z M135 69L131 50L148 52L157 66Z';
      fill(windscreen, glass);
      stroke(windscreen, '#0e2033', 2);
      stroke('M72 54L91 52 M103 52H125', '#9fb9c8', 1.5);
      end();
      fill('M1955 57L2009 61L2001 91L1958 90Z', metal(56, 89));
      end();
      ellipse(639, -2, 5, 3, '#e6170a');
      fill('M825 0L830 -10L970 -10L993 1Z M1364 0L1372 -18L1375 0Z M430 199L449 212L447 199Z', metal(-12, 8));
      if (!turbo) {
        fill('M1708 74L1945 45L2014 47L1859 74L1779 85Z', metal(45, 85));
        stroke('M1717 74L1946 46H2011', '#fff9', 2);
      }
      end();
    }
    function nacelle(x, y, size, far = false) {
      local(x, y, size / 100);
      fill('M20 11L86 -28L141 -26L113 13Z', metal(-29, 12));
      fill(
        'M105 35L171 40Q189 48 172 56L112 65Z',
        gradient(34, 65, '#32373f', '#788696', '#181b22', '#292e3a'),
      );
      fill('M91 9L151 21L155 74L115 89Z', metal(11, 86));
      for (let i = 0; i < 6; i++) stroke('M' + (119 + i * 5) + ' 19l4 61', '#1d303877', 1);
      const serrated = /^B(78|748|3.M)/.test(type);
      const shell =
        'M5 4Q57 -7 114 9L' +
        (serrated
          ? '126 14L117 19L128 25L118 31L129 37L119 43L130 49L120 55L130 61L121 67L131 73L122 79L128 84'
          : '126 84') +
        'Q80 103 13 97Q-3 84 5 4Z';
      fill(shell, engine);
      clip(shell);
      fill(
        shell,
        gradient(
          0,
          100,
          '#00143267',
          '#ffffff56',
          '#fff1',
          '#0000',
          '#0c19322b',
          '#10213987',
          '#0e1632db',
          '#d7e6ebaa',
        ),
      );
      stroke('M48 0Q39 54 56 105 M93 0Q89 57 101 99 M13 64H126 M51 73H97', '#1b2d4549', 0.8);
      if (op === 'EZY') text('easyJet', 64, 49, 19, white, 'Arial', 81);
      if (op === 'UAE') text('الإمارات', 66, 51, 23, ink, 'serif', 65);
      if (op === 'SIA') text('SINGAPORE', 63, 44, 8, navy);
      if (op === 'BAW' || op === 'VIR') ellipse(67, 43, 8, 8, '#ffffff83');
      stroke('M15 11Q60 7 105 15', '#ffffff60', 1.2);
      end();
      fill('M5 4L18 2Q10 47 26 98L13 97Q-3 75 5 4', metal(2, 98));
      fill('M5 4Q-11 41 13 97Q2 50 5 4', dark);
      stroke('M5 4Q-11 41 13 97', '#b6c1c8', 1.4);
      if (far) fill(shell, '#0b1e3857');
      end();
    }
    function wing() {
      local(0, 0, 1, d / 200);
      fill('M591 193Q644 134 873 129L1289 161L1379 202L848 217Q657 219 591 193Z', metal(132, 226));
      fill('M758 167L1471 78L1287 135L1385 152L1101 168L965 190Z', '#0c183265');
      const swept = type.startsWith('B78') || type.startsWith('B77');
      const aerofoil = turbo
        ? 'M605 14L950 -17L1228 -9L1258 18L887 36L623 30Z'
        : swept
          ? 'M670 152Q1140 108 1571 -22Q1555 8 1390 85L1230 168L843 195Z'
          : 'M658 153L1394 21L1435 26L1316 84L1284 118L1194 123L1252 151L904 187Z';
      fill(
        aerofoil,
        gradient(
          turbo ? -20 : 13,
          turbo ? 35 : 193,
          '#e6eff2',
          '#a6b9cb',
          '#dde2ea',
          '#aab9c8',
          '#768ea2',
          '#c0c8d0',
          '#677b92',
        ),
      );
      if (!turbo) {
        clip(aerofoil);
        stroke(
          'M699 157L1432 32M855 181L1334 97M968 113L1037 182M1111 85L1182 145M1250 49L1311 104M1108 144L1210 129',
          '#2a415969',
          1.4,
        );
        end();
        fill('M1089 164L1211 154L1312 174L1253 178Z M1149 112L1288 98L1375 109L1324 120Z', metal(94, 179));
        if (!swept) {
          const tip = /^B3.M/.test(type)
            ? 'M1369 27L1459 -104L1480 -104L1427 23L1477 89L1457 87L1396 38Z'
            : 'M1345 31Q1393 24 1454 -79H1474L1421 32L1369 48Z';
          fill(tip, op === 'UAE' ? accent : fin);
          stroke(tip, '#637b8d', 1);
          ellipse(1465, -78, 5, 3, '#f43227');
        }
      }
      end();
    }
    function prop(x, y, r) {
      local(x, y, r / 100);
      ellipse(0, 0, 15, 103, '#a9c9ed29');
      ellipse(0, 0, 5, 100, '#a3b1c159');
      fill('M-4 -98L3 -98L6 0L-4 101L-10 100L-6 0Z', '#182737');
      stroke('M-1 -97V-81M-7 99V83', '#f8d679', 6);
      fill('M-32 0Q-26 -14 7 -11L8 11Q-23 12 -32 0Z', metal(-12, 11));
      end();
    }
    function jet() {
      tail();
      if (quad) {
        nacelle(628, d * 0.91, fan * 0.91, true);
        nacelle(894, d * 0.82, fan * 0.87, true);
      }
      hull();
      wing();
      if (turbo) {
        fill('M564 4Q592 -19 703 -13L980 21L886 61L585 61Z', metal(-14, 65));
        prop(558, 32, 158);
      } else {
        nacelle(quad ? 745 : 680, d * 0.81, fan);
        if (quad) nacelle(1020, d * 0.63, fan * 0.96);
      }
    }
    function generalAviation() {
      const low = type.startsWith('P');
      const cabin =
        'M51 151Q53 78 145 69L355 56L521 -72Q574 -100 928 -71L1257 26L1884 72L2000 117L1620 153L885 242L303 256Q64 247 51 151';
      if (!low || type === 'P28A') {
        stroke('M213 203L233 365M719 195L633 353M763 197L877 360', '#93a1b0', 14);
        for (const x of [233, 633, 877]) {
          ellipse(x, 368, 52, 47, dark);
          ellipse(x, 368, 22, 23, '#a4b5c2');
          ellipse(x, 368, 12, 12, '#506784');
          fill('M' + (x - 68) + ' 371q9 -97 167 -11l-61 -4Z', metal(309, 382));
        }
      }
      fill('M1388 52L1546 4L1761 -246L1872 -244L1928 89Z', metal(-260, 90));
      fill('M1635 -100L1748 -228L1877 -211L1885 -165Z', navy);
      fill(cabin, metal(-95, 271));
      clip(cabin);
      fill('M30 129L2064 62Q1272 139 967 156L97 156Z', navy);
      stroke('M55 165Q1101 182 1928 79', '#9b341d', 10);
      end();
      fill(
        'M373 56L542 -64L607 -65L573 58ZM611 57L630 -64L797 -57L822 56ZM839 54L814 -55L920 -50L1077 46Z',
        gradient(-61, 59, '#6b899a', '#1e334c', '#132739'),
      );
      stroke('M577 60L604 -70L830 -67L868 55L835 205H518L536 57M230 70L224 222M794 78H821', dark, 3);
      text(registration, 1254, 75, 56, navy, 'Arial', 302);
      fill('M1523 86L1787 68L1978 105L1642 122Z', metal(61, 121));
      if (low) fill('M389 209L951 160L1236 184L891 231L419 235Z', metal(161, 237));
      else {
        stroke('M810 214L542 -108', '#a2b4c4', 14);
        fill('M316 -96Q355 -145 651 -132L1182 -94L972 -67L325 -71Z', metal(-141, -68));
        stroke('M369 -91H724', '#1b3c5b', 11);
      }
      prop(56, 143, 264);
    }
    function helicopter() {
      stroke('M557 296L503 389M951 293L1024 389M332 364Q359 404 421 401H1114', '#8495a2', 18);
      fill('M726 19L801 -161H840L862 46Z', metal(-148, 14));
      fill('M-5 -156L673 -196H949L1843 -151L1812 -144L940 -168L638 -172L27 -144Z', '#90a0b1');
      ellipse(814, -186, 86, 18, metal(-208, -157));
      const cabin =
        'M176 200Q209 69 426 6Q542 -97 851 -85Q1003 -78 1117 39L1714 49L1808 -142H1928L1900 28Q2038 101 1965 204L1945 281L1824 279L1782 179L1215 150Q1053 332 840 340H405Q156 330 176 200Z';
      fill(cabin, metal(-107, 352));
      clip(cabin);
      fill('M113 228Q558 382 1104 107L1992 86L2005 302L1700 189L1241 169Q975 406 233 341Z', navy);
      stroke('M100 188Q506 377 1094 83L2008 64', '#af562b', 13);
      end();
      fill(
        'M194 173Q266 55 439 12L400 177ZM427 173L469 14L611 5L625 153ZM654 147L641 3L802 4L825 122ZM856 118L833 10Q1000 8 1016 93Z',
        gradient(8, 191, '#49657f', '#152840', '#061426'),
      );
      stroke(
        'M624 1L663 285L880 260L821 1ZM458 1L390 222L545 269L637 269L608 4M865 164L951 134M516 199H541',
        dark,
        4,
      );
      ellipse(987, -15, 61, 27, dark);
      ellipse(1867, 108, 92, 92, dark);
      for (let i = 0; i < 10; i++) {
        local(1867, 108);
        g.rotate((Math.PI * i) / 5);
        fill('M-7 0L1 -85L18 -84L8 0', '#8395ae');
        end();
      }
      ellipse(1867, 108, 19, 19, '#e7eff9');
      text(registration, 1431, 86, 38, navy, 'Arial', 253);
    }
    function silhouette() {
      fill(
        'M0 103Q33 68 84 60Q160 0 339 0H1439L1628 5L1827 -237H1936L1957 46L2000 64Q1688 116 1475 166L947 187H227Q18 174 0 103Z',
        '#8194a8',
      );
      fill('M608 119L1444 -59H1501L1062 132L944 159Z M1650 67L1940 15L2000 33L1803 88Z', '#b7c4ce');
      fill('M659 148L823 130L884 187L833 230L657 229Q638 194 659 148Z', '#99abbb');
    }

    const bounds = rotor
      ? [-210, 424]
      : light
        ? [-264, 433]
        : [-t, frame ? Math.max(d * 1.1, d * 0.81 + fan) : 240];
    const [top, bottom] = bounds;
    const fullHeight = bottom - top;
    const [cx, cy, span] = [
      [1000, (top + bottom) / 2, 2240],
      [
        rotor ? 561 : light ? 415 : 322,
        rotor ? 112 : light ? 92 : d * 0.51,
        rotor ? 1000 : light ? 954 : 736,
      ],
      [
        rotor ? 787 : light ? 679 : turbo ? 730 : quad ? 953 : 906,
        rotor ? 91 : light ? 140 : turbo ? 42 : d * 0.8,
        rotor || light ? 1124 : 894,
      ],
      [1739, (top + d * 0.88) / 2, 1.9 * (d * 0.94 - top)],
    ][view];
    if (transparent) g.clearRect(0, 0, W, H);
    else {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
    }
    const h = caption ? H * 0.77 : H;
    const scale =
      view === 3
        ? Math.min(W / span, h / (d - top + 16))
        : view
          ? W / span
          : Math.min(W / span, h / (fullHeight * 1.1));
    local(W / 2, h / 2, scale);
    g.translate(-cx, -cy);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (rotor) helicopter();
    else if (light) generalAviation();
    else if (frame) jet();
    else silhouette();
    end();
    if (caption) {
      local(W / 2, H * 0.82, W / 1920);
      text(info.airline || info.typeName, 0, 0, 49, '#f3f0ea', 'Georgia', 1660, 400);
      text(
        [info.airline && info.typeName, registration].filter(Boolean).join('    /    '),
        0,
        51,
        28,
        '#c1c7cf',
        'Arial',
        1660,
        400,
      );
      end();
    }
  }
  return { draw, describe, examples };
})();
