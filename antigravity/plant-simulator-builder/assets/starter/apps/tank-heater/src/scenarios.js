/* scenarios.js: eight teaching cases and one challenge.
 *
 * Every number in these texts was measured by checks/measure.mjs on the named
 * case at the default seed. Change the model, the controller or an event and
 * the numbers move: run the script again and correct the text.
 *
 * info    the briefing read before Run: what / why / how / pro. It must not
 *         answer the Learn card's predict question.
 * learn   predict (asked before the run) and explain (worth reading after).
 * completion  what earns credit: never selecting the case, always doing what
 *         the briefing asks. `done` reads the engine; `walk` is the scripted
 *         learner the test suite plays.
 */
import { challengeResult, CH } from './challenge.js';

const near = (a, b, tol) => Math.abs(a - b) <= tol;

export const scenarios = [
  {
    id: 'step',
    name: '1 · Step the steam valve by hand',
    mode: 'manual',
    events: [{ t: 60, control: 'v_manual', value: 0.671, label: 'valve +10 %' }],
    info: {
      what: '<p>The loop is open. At one minute the steam valve opens ten points and stays there.</p>',
      why: '<p>A step test is how a loop is identified on a real unit before anyone tunes it: one move, then patience.</p>',
      how: ['Leave the mode on <strong>Manual</strong> and press Run.',
        'Watch the measured temperature. Note when it first moves and when it has covered about two thirds of its rise.',
        'Read the gain, the time constant and the dead time off the trend.'],
      pro: '<p>The 28 % and 63 % points arrive 160 s and 420 s after the step, which gives a 390 s time constant and 30 s of apparent dead time by the two-point method.</p>',
    },
    learn: {
      predict: 'The valve opens ten points. How far will the temperature rise, and how long before the sensor shows anything at all?',
      explain: 'The tank settles 7.0 °C higher (60.0 to 67.0 °C), a gain of 0.70 °C per percent of valve. Nothing shows at the sensor at first because the water must travel the pipe (20 s at this flow) and warm the thermowell (8 s) after the valve itself has moved (5 s).',
    },
    completion: {
      kind: 'experiment',
      outcome: 'Read a gain, a time constant and a dead time from an open-loop step test.',
      require: 'Run in Manual for 10 minutes, through the valve step.',
      done: (e) => e.mode === 'manual' && e.t >= 600,
      walk: (e) => { e.runFor(600); },
    },
  },
  {
    id: 'half-flow',
    name: '2 · The feed halves and nobody touches the valve',
    mode: 'manual',
    events: [{ t: 60, disturbance: 'feedFlow', value: 2.5, label: 'feed flow halves' }],
    info: {
      what: '<p>The feed flow drops to half at one minute. The steam valve stays where it was.</p>',
      why: '<p>The same steam now heats half the water. Throughput changes are the most common disturbance a heater sees.</p>',
      how: ['Press Run in <strong>Manual</strong> and watch the temperature and the <em>Valve needed</em> badge.',
        'Before the temperature reaches the trip, lower <strong>Steam valve</strong> until the tank will settle near 60 °C.',
        'Reload the scenario (↻) and let it run untouched to see the trip.'],
      pro: '<p>Halving the flow nearly doubles the process gain and the time constant, and doubles the pipe delay to 40 s. A controller tuned at full flow meets a different plant.</p>',
    },
    learn: {
      predict: 'With half the feed and the same steam, where is the temperature heading, and does it get there?',
      explain: 'The valve position that held 60 °C at 5 kg/s would hold 98.2 °C at 2.5 kg/s. The tank never arrives: it passes 79.4 °C at 600 s and the 90 °C trip closes the steam valve at 1233 s, 19.6 min after the flow change.',
    },
    completion: {
      kind: 'demonstration',
      outcome: 'Rebalance a heater by hand after a throughput change, before its high-temperature trip.',
      require: 'After the feed halves, lower the Steam valve so the tank will settle within 5 °C of 60 °C, and reach 15 minutes without a trip.',
      done: (e) => e.mode === 'manual' && e.t >= 900 && !e.flags.trip && near(e.out.holdTemp, 60, 5),
      walk: (e) => { e.runFor(120); e.setControl('v_manual', 0.29); e.runFor(800); },
    },
  },
  {
    id: 'p-only',
    name: '3 · Proportional only: the offset',
    mode: 'auto',
    controls: { Kc: 6, tauI: 0 },
    events: [{ t: 60, control: 'T_sp', value: 65, label: 'setpoint 65' }],
    info: {
      what: '<p>The controller is in Auto with proportional action only. At one minute the setpoint rises 5 °C.</p>',
      why: '<p>A proportional controller needs an error to hold its output away from its bias, so it stops short.</p>',
      how: ['Press Run and let the step settle.', 'Compare where the temperature stops with the setpoint.',
        'Raise <strong>Controller gain</strong>, press Reset and run again.'],
      pro: '<p>For this self-regulating process the offset is the setpoint change divided by 1 + Kc·Kp. More gain shrinks it and costs stability margin against the 30 s dead time.</p>',
    },
    learn: {
      predict: 'The setpoint goes to 65 °C. Where will the temperature settle with a gain of 6 %/°C and no integral action?',
      explain: 'It settles at 64.04 °C, 0.96 °C short, with the valve at 62.8 %. The valve needs to sit about 7 points above its starting position to hold 65 °C, and only a standing error can supply those points.',
    },
    completion: {
      kind: 'experiment',
      outcome: 'Explain why proportional-only control leaves an offset and what sets its size.',
      require: 'Run in Auto for 15 minutes, through the setpoint step.',
      done: (e) => e.mode === 'auto' && e.t >= 900,
      walk: (e) => { e.runFor(900); },
    },
  },
  {
    id: 'pi',
    name: '4 · Add integral action',
    mode: 'auto',
    controls: { Kc: 6, tauI: 300 },
    events: [{ t: 60, control: 'T_sp', value: 65, label: 'setpoint 65' },
      { t: 900, disturbance: 'feedTemp', value: 10, label: 'feed 10 °C colder' }],
    info: {
      what: '<p>The same setpoint step with integral action, then the feed turns 10 °C colder at fifteen minutes.</p>',
      why: '<p>Integral action keeps moving the valve until the error is gone, for a setpoint change and for a disturbance alike.</p>',
      how: ['Press Run. Watch the valve keep creeping after the temperature is nearly there.',
        'At fifteen minutes the feed cools. Watch the dip and the recovery.',
        'Shorten <strong>Integral time</strong>, press Reset and compare.'],
      pro: '<p>The integral time of 300 s is close to the 390 s process time constant, the usual starting point for a lag-dominant loop.</p>',
    },
    learn: {
      predict: 'With integral action on, where does the temperature settle after the step, and what happens to the valve when the feed turns colder?',
      explain: 'The temperature is inside ±1.5 °C of the new setpoint 72 s after the step and reads 65.03 °C at 890 s with the valve at 64.1 %. The colder feed pulls it 1.82 °C low 127 s after the change, and the valve climbs to 78.2 % by 1800 s to make up the duty.',
    },
    completion: {
      kind: 'experiment',
      outcome: 'Show that integral action removes the offset for a setpoint change and for a load change.',
      require: 'Run in Auto for 25 minutes, through the setpoint step and the colder feed.',
      done: (e) => e.mode === 'auto' && e.t >= 1500,
      walk: (e) => { e.runFor(1500); },
    },
  },
  {
    id: 'noise',
    name: '5 · A noisy sensor and a filter',
    mode: 'auto',
    controls: { Kc: 6, tauI: 300, tauF: 0 },
    params: { noise: 0.2 },
    events: [{ t: 300, disturbance: 'feedFlow', value: 6, label: 'feed flow +20 %' }],
    info: {
      what: '<p>The temperature sensor is four times noisier than usual and the controller reads it unfiltered.</p>',
      why: '<p>A controller multiplies noise by its gain and sends it to the valve. Filtering protects the valve and slows the loop.</p>',
      how: ['Press Run and watch the valve trace for five minutes.',
        'Open <strong>Advanced</strong>, set <strong>Measurement filter</strong> to 10 s, press Reset and run again.',
        'Try 40 s and watch what the feed-flow step at five minutes does.'],
      pro: '<p>Valve travel is the number to watch: it wears packing and positioners, and no temperature tile shows it.</p>',
    },
    learn: {
      predict: 'The filter smooths the valve. What does it cost when the feed flow steps?',
      explain: 'Over the first 300 s the valve travels 401 % unfiltered, 27 % with a 10 s filter and 7 % with 40 s. The price shows at the flow step: the peak deviation grows from 1.32 °C to 1.42 °C and then 1.70 °C, because the filter is lag inside the loop.',
    },
    completion: {
      kind: 'experiment',
      outcome: 'Trade valve travel against disturbance rejection with a measurement filter.',
      require: 'Set the Measurement filter to 5 s or more and run for 10 minutes, through the feed-flow step.',
      done: (e) => e.controls.tauF >= 5 && e.t >= 600,
      walk: (e) => { e.setControl('tauF', 10); e.runFor(600); },
    },
  },
  {
    id: 'low-flow',
    name: '6 · Calm at full flow, hunting at low flow',
    mode: 'auto',
    controls: { Kc: 12, tauI: 300 },
    events: [{ t: 60, disturbance: 'feedFlow', value: 2, label: 'feed flow to 2 kg/s' }],
    info: {
      what: '<p>The loop is tuned tightly for full flow. At one minute the plant turns down to 2 kg/s.</p>',
      why: '<p>Turndown is when heaters misbehave: the process gain and the dead time both grow as the flow falls.</p>',
      how: ['Press Run and watch the first minute: the loop is calm.',
        'After the turndown, watch the valve and the temperature.',
        'Lower <strong>Controller gain</strong>, press Reset and run again until the hunting stops.'],
      pro: '<p>The pipe delay goes from 20 s to 50 s and the process gain rises about 2.4 times. A gain scheduled on flow, or a tuning chosen at minimum flow, is the standard remedy.</p>',
    },
    learn: {
      predict: 'The gain of 12 %/°C holds the temperature well at 5 kg/s. What happens at 2 kg/s?',
      explain: 'The loop hunts: between 2400 s and 3000 s the temperature swings 4.66 °C and the valve swings 50.4 points, and it does not die out. With a gain of 6 the swing is 0.02 °C. Nothing failed. The plant the controller was tuned for is no longer the plant it is connected to.',
    },
    completion: {
      kind: 'demonstration',
      outcome: 'Recognize a loop made unstable by turndown and retune it for the low-flow plant.',
      require: 'Lower the Controller gain to 8 %/°C or less and hold within 1.5 °C of the setpoint at 25 minutes.',
      done: (e) => e.controls.Kc <= 8 && e.t >= 1500 && near(e.out.T, e.controls.T_sp, 1.5),
      walk: (e) => { e.setControl('Kc', 6); e.runFor(1500); },
    },
  },
  {
    id: 'out-of-reach',
    name: '7 · A setpoint the heater cannot reach',
    mode: 'auto',
    controls: { Kc: 6, tauI: 300 },
    disturbances: { feedTemp: 5 },
    events: [{ t: 60, control: 'T_sp', value: 85, label: 'setpoint 85' },
      { t: 900, control: 'T_sp', value: 60, label: 'setpoint 60' }],
    info: {
      what: '<p>The feed is cold (5 °C) and the setpoint is raised to 85 °C, then put back at fifteen minutes.</p>',
      why: '<p>No tuning fixes a heater that is out of duty. An operator has to recognize the limit, and the controller has to come off it cleanly.</p>',
      how: ['Press Run. Watch the valve and the <em>Valve needed</em> badge.',
        'Read the status line while the valve is at its limit.',
        'When the setpoint returns at fifteen minutes, watch how soon the valve leaves 100 %.'],
      pro: '<p>The scorecard reports the share of time saturated. It is read from the controller demand, so it stays honest when a failed actuator delivers less than it is asked for.</p>',
    },
    learn: {
      predict: 'The valve will go to 100 %. Does the temperature reach 85 °C? When the setpoint comes back down, how long does the valve stay pinned?',
      explain: 'This case is infeasible on purpose. The valve reaches 100 % one second after the step and the tank is still at 73.6 °C at 900 s: full steam cannot lift 5 kg/s of 5 °C water to 85 °C. Because the integral is held by anti-windup, the valve leaves its limit 1 s after the setpoint returns and the temperature is back inside ±1.5 °C in 103 s.',
    },
    completion: {
      kind: 'demonstration',
      outcome: 'Tell an infeasible setpoint from a tuning problem and explain what anti-windup does when the setpoint returns.',
      require: 'Run in Auto for 20 minutes, through both setpoint changes.',
      done: (e) => e.mode === 'auto' && e.t >= 1200,
      walk: (e) => { e.runFor(1200); },
    },
  },
  {
    id: 'feedforward',
    name: '8 · Feedforward from the feed flow',
    mode: 'auto',
    controls: { Kc: 6, tauI: 300 },
    events: [{ t: 60, disturbance: 'feedFlow', value: 6.5, label: 'feed flow +30 %' },
      { t: 600, disturbance: 'feedFlow', value: 5, label: 'feed flow back' }],
    info: {
      what: '<p>The feed flow rises 30 % at one minute and returns at ten. The feed flow is measured.</p>',
      why: '<p>Feedback waits for the temperature to move. A measured disturbance can be answered before it does.</p>',
      how: ['Press Run with the feedforward off and note the peak deviation.',
        'Open <strong>Advanced</strong>, turn <strong>Feed-flow feedforward</strong> on, press Reset and run again.'],
      pro: '<p>The feedforward is a static energy balance on nominal constants. It does not know the heat loss or the live feed temperature, so the feedback still trims.</p>',
    },
    learn: {
      predict: 'How much of the upset can a static energy balance on the measured flow remove?',
      explain: 'With feedback alone the temperature deviates 2.03 °C when the flow rises and 1.82 °C when it returns. With the feedforward on the peaks are 0.14 °C and 0.15 °C. What remains comes from the valve lag and from the terms the balance leaves out.',
    },
    completion: {
      kind: 'experiment',
      outcome: 'Add feedforward from a measured disturbance and measure what it removes.',
      require: 'Turn the Feed-flow feedforward on and run for 15 minutes, through both flow changes.',
      done: (e) => e.controls.ff === 'on' && e.t >= 900,
      walk: (e) => { e.setControl('ff', 'on'); e.runFor(900); },
    },
  },
  {
    id: 'challenge',
    name: '9 · Challenge: a shift of throughput changes',
    challenge: true,
    mode: 'auto',
    controls: { Kc: 3, tauI: 600 },              // shipped: deliberately weak
    suggested: { Kc: 8, tauI: 250, ff: 'on' },   // hidden until revealed; the suite proves it passes
    events: [{ t: 120, disturbance: 'feedFlow', value: 3, label: 'feed flow to 3 kg/s' },
      { t: 600, disturbance: 'feedTemp', value: 10, label: 'feed 10 °C colder' },
      { t: 1020, disturbance: 'feedFlow', value: 6.5, label: 'feed flow to 6.5 kg/s' }],
    challengeTarget: `Keep the true tank temperature within <strong>±${CH.band} °C</strong> of 60 °C for at least <strong>${100 * CH.minInBand} %</strong> of the time from ${CH.start} s to ${CH.end} s, with no trip and no more than <strong>${CH.maxTravel} %</strong> of valve travel.`,
    info: {
      what: '<p>Twenty-five minutes with a turndown, a colder feed and a rate increase. The controller as shipped is sluggish.</p>',
      why: '<p>A shift is a sequence of disturbances, and the tuning has to survive all of them without wearing out the valve.</p>',
      how: ['Read the target on the Learn card.', 'Choose a tuning and a structure, then press Run.',
        'Press Reset to try again with your settings kept.'],
      pro: '<p>The verdict is judged on the true temperature over a stated window. A hard failure, a trip, cannot be averaged away.</p>',
    },
    learn: {
      predict: 'Which matters more for this shift: a better tuning or a better structure?',
      explain: 'As shipped the loop is in band 26.3 % of the time with a worst error of 8.65 °C. The suggested settings hold 100 % in band, worst error 1.24 °C, with 125 % of valve travel. Neither half is enough alone: the best feedback-only tuning tried reaches 79.0 %, and the feedforward with the shipped tuning 45.7 %.',
    },
    completion: {
      kind: 'challenge',
      outcome: 'Hold a heater through a shift of throughput and feed changes within a stated band and valve-travel budget.',
      require: 'Meet the challenge target over the whole window.',
      done: (e) => challengeResult(e).pass,
      walk: (e) => { e.applySuggested(); e.runFor(CH.end); },
    },
  },
];
