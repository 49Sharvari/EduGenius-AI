
export function calculateCircuit(voltage, resistance, isClosed) {
  const safeVoltage = Math.max(0, Number(voltage) || 0);
  const safeResistance = Math.max(0.1, Number(resistance) || 1);

  const current = isClosed ? safeVoltage / safeResistance : 0;
  const power = isClosed ? safeVoltage * current : 0;

  // A square-root response makes small power differences visible,
  // while keeping brightness between 0 and 1.
  const brightness = isClosed
    ? Math.min(1, Math.sqrt(power / 36))
    : 0;

  return {
    voltage: safeVoltage,
    resistance: safeResistance,
    current,
    power,
    brightness
  };
}

export function getCircuitExplanation(voltage, resistance, isClosed) {
  if (!isClosed) {
    return "The switch is open. The circuit is incomplete, so no current flows through the bulb.";
  }

  const current = voltage / resistance;

  if (current > 3) {
    return `A high current of ${current.toFixed(2)} A is flowing. More electrical power is delivered to the bulb, making it glow brightly.`;
  }

  if (current > 1) {
    return `A current of ${current.toFixed(2)} A is flowing. The bulb glows because the circuit is complete.`;
  }

  return `A current of ${current.toFixed(2)} A is flowing. The bulb receives less power and glows more dimly.`;
}
