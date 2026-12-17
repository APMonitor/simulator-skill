/* content.js: the Learn card defaults, the Show Model dialog, the background
 * guides and the instructions page. Text only. */
export const learn = {
  tryIt: 'Change one thing at a time. Press Reset to run the case again with your settings kept, or reload (↻) for the case as shipped.',
  hint1: 'Compare the valve trace with the temperature trace: which one moves first, and by how long?',
  hint2: 'The pipe delay badge changes with the feed flow.',
  whyItMatters: 'Heaters, coolers, blenders and dryers all share this shape: a lag, a transport delay that depends on throughput, and an actuator with limits.',
  assumptions: 'A synthetic educational model. See Show Model for what it leaves out.',
};

export const model = {
  equations: [
    { title: 'Energy balance on the tank',
      tex: 'M c_p \\frac{dT}{dt} = F c_p (T_{in} - T) + Q_{max} v - UA (T - T_{amb})',
      note: 'Well mixed, constant contents. Feed flow multiplies the temperature difference, which is why the gain and the time constant both change with throughput.' },
    { title: 'Steam valve', tex: '\\tau_v \\frac{dv}{dt} = v_{cmd} - v', note: 'A first-order actuator. Duty is proportional to position.' },
    { title: 'Measurement', tex: '\\tau_s \\frac{dT_w}{dt} = T(t - \\theta) - T_w, \\qquad \\theta = m_{pipe} / F',
      note: 'The sensor sits downstream: plug flow through the pipe holdup, then a thermowell lag, then noise.' },
    { title: 'Controller', tex: 'u = u_{ff} + K_c e + \\frac{K_c}{\\tau_I} \\int e \\, dt - K_c \\tau_D \\frac{dT_f}{dt}, \\quad e = T_{SP} - T_f',
      note: 'Implemented in velocity form on the filtered measurement, with back-calculation anti-windup acting on the integral term only.' },
  ],
  variables: [
    { sym: 'T', key: 'T', name: 'Tank temperature (true)', unit: '°C' },
    { sym: 'T_m', key: 'Tmeas', name: 'Measured temperature', unit: '°C' },
    { sym: 'v', key: 'v', name: 'Valve position', unit: '0..1' },
    { sym: 'Q', key: 'duty', name: 'Steam duty', unit: 'kW' },
    { sym: '\\theta', key: 'delay', name: 'Pipe delay', unit: 's' },
  ],
  liveValues: (engine) => ({ ...engine.out }),
  assumptions: [
    'Perfect mixing and constant contents: no level dynamics, no stratification. Not valid for a tank whose level moves with throughput.',
    'Steam duty proportional to valve position: no steam-side pressure dynamics, no condensate flooding at low duty.',
    'Plug flow in the pipe with no heat loss and no axial mixing, so the delay is a pure dead time.',
    'Constant heat capacity and no boiling: the model stops being meaningful near 100 °C. The 90 °C trip is a teaching value, not a recommendation for any equipment.',
    'Every parameter is a synthetic teaching value. Nothing is taken from a plant.',
  ],
};

export const guides = [
  { id: 'plant', title: 'The plant', short: 'What is being heated and where it is measured',
    body: '<p>Cold feed enters a stirred tank and is heated by steam condensing in a coil. The product leaves through a pipe, and the temperature transmitter sits some distance down that pipe. The controller moves the steam valve.</p>' },
  { id: 'deadtime', title: 'Dead time', short: 'Why the sensor answers late',
    body: '<p>Water takes time to travel from the tank to the sensor. That time is the pipe holdup divided by the flow, so it grows as the plant turns down. Dead time is the part of a process no controller gain can remove.</p>' },
];

/* The instructions page: every number measured, with its case named. */
export const instructions = {
  lesson: 'Dead time and gain that change with throughput, the offset of proportional control, filtering, saturation and feedforward',
  lede: '<p>Open the steam valve ten points and the tank ends 7.0 °C warmer, but the sensor shows nothing for half a minute. Halve the feed and the same valve position is heading for 98 °C.</p>',
  overview: '<p>A stirred tank of 2000 kg is heated by up to 1500 kW of steam while 5 kg/s of feed passes through. The temperature is measured downstream of 100 kg of pipe.</p>',
  operate: '<p>Physics steps every 0.5 s, the controller scans every 1 s and a row is logged every 1 s. Speeds from 1× to 200×.</p>',
  limitations: ['No level, steam-pressure or condensate dynamics.', 'A pure dead time for the pipe.', 'Synthetic teaching values throughout.'],
  exercises: [
    { title: '1 · Identify the loop', body: '<p>In case 1, read the gain, time constant and dead time, then compute a PI tuning by a rule of your choice and test it in case 4.</p>' },
    { title: '2 · Schedule the gain', body: '<p>In case 6, find the largest gain that is stable at 2 kg/s and at 5 kg/s. How do they compare with the ratio of the process gains?</p>' },
  ],
  references: [],
};
