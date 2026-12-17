/* scene.js: the drawing. It reads the engine and changes nothing.
 * Colors come from theme tokens, never a literal, so light and dark both work.
 * Animation follows model quantities: the flame bar is the duty, the fill
 * color is the temperature, the arrow width is the flow. */
import { C, text, roundRect, arrow, barMeter } from '../../../framework/ui/draw.js';

function draw(g, w, h, engine) {
  const { out, disturbances: d, controls: c, ctl, params: p } = engine;
  const lean = h < 220;
  g.clearRect(0, 0, w, h);

  const tw = Math.max(96, Math.min(w * 0.26, 220)), th = Math.min(h * 0.62, 240);
  const tx = w * (w < 360 ? 0.5 : w < 520 ? 0.42 : 0.36) - tw / 2, ty = h * 0.5 - th / 2;

  // feed
  arrow(g, tx - w * 0.2, ty + th * 0.2, tx, ty + th * 0.2, { color: C.stream, width: 1 + d.feedFlow * 0.6 });
  // a narrow drawing gets the short label, right-aligned so it can never run into the tank
  const narrow = w < 520;
  text(g, `${narrow ? '' : 'feed '}${d.feedFlow.toFixed(1)} kg/s · ${d.feedTemp.toFixed(0)} °C`, tx - 6, ty + th * 0.2 - 8, { size: w < 360 ? 10 : narrow ? 11 : 12, align: 'right', color: C.dim });

  // tank, shaded by temperature between 20 and 90 °C
  const f = Math.max(0, Math.min(1, (out.T - 20) / 70));
  roundRect(g, tx, ty, tw, th, 6, { stroke: C.line, fill: C.mix(C.cool, C.warm, f) });
  text(g, `${out.T.toFixed(1)} °C`, tx + tw / 2, ty + th / 2, { size: 18, align: 'center', color: C.ink, weight: 600 });
  if (!lean && th > 90) text(g, 'TANK', tx + tw / 2, ty + 16, { size: 11, align: 'center', color: C.dim });

  // steam coil duty
  barMeter(g, tx + 10, ty + th - 22, tw - 20, 10, out.duty / p.Qmax, { color: C.mv, back: C.track });
  text(g, `steam ${out.duty.toFixed(0)} kW · valve ${(out.v * 100).toFixed(1)} %`, tx + tw / 2, ty + th + 16, { size: 12, align: 'center', color: C.dim });

  // outlet pipe with the delayed measurement point
  const px = tx + tw, py = ty + th * 0.75, ex = Math.min(w - 12, px + w * 0.34);
  arrow(g, px, py, ex, py, { color: C.stream, width: 1 + d.feedFlow * 0.6 });
  const sx = px + (ex - px) * 0.62;
  g.beginPath(); g.arc(sx, py - 22, 13, 0, Math.PI * 2); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke();
  text(g, 'TT', sx, py - 18, { size: 11, align: 'center', color: C.ink });
  g.beginPath(); g.moveTo(sx, py - 9); g.lineTo(sx, py); g.stroke();
  text(g, `${out.Tmeas.toFixed(1)} °C`, sx, py - 42, { size: 13, align: 'center', color: C.pv, weight: 600 });
  if (!lean) text(g, `pipe delay ${out.delay.toFixed(0)} s`, (px + sx) / 2, py + 18, { size: 11, align: 'center', color: C.dim });

  // setpoint tick
  text(g, `SP ${c.T_sp.toFixed(1)} °C`, tx + tw / 2, ty - 8, { size: 12, align: 'center', color: C.sp });
  if (ctl.tripped) text(g, 'STEAM VALVE HELD CLOSED', tx + tw / 2, ty + th / 2 + 22, { size: 11, align: 'center', color: C.alarm });
}

function badges(engine) {
  const { out, controls: c, ctl } = engine;
  const err = Math.abs(c.T_sp - out.T);
  return [
    { label: 'Temperature', value: `${out.Tmeas.toFixed(1)} °C`, state: err > 3 ? 'warn' : err < 1.5 ? 'good' : '' },
    { label: 'Valve', value: `${ctl.vCmdPct.toFixed(1)} %`, state: ctl.pid.saturated && engine.mode === 'auto' ? 'warn' : '' },
    { label: 'Pipe delay', value: `${out.delay.toFixed(0)} s`, state: '' },
    { label: 'Valve needed', value: `${out.vNeeded.toFixed(0)} %`, state: out.vNeeded > 100 ? 'alarm' : '' },
  ];
}

function status(engine) {
  if (engine.flags.trip) return { text: 'HIGH TEMPERATURE TRIP', state: 'alarm' };
  if (engine.out.vNeeded > 100 && engine.mode === 'auto') return { text: 'SETPOINT OUT OF REACH AT THIS FEED', state: 'warn' };
  return null;
}

export const scene = { draw, badges, status };
